import Stripe from 'stripe';
import { describe, expect, it, vi } from 'vitest';
import {
  SHOP_CURRENCY,
  SHOP_PRODUCTS,
  SHOP_SHIPPING,
  calculateCartTotals,
  calculateShippingCents,
  formatPriceCents,
  hasActivePrices,
  shopMode,
  type ShopProduct,
} from './shop-config';
import {
  extractFirstName,
  formatOrderRef,
  handleCheckout,
  handleOrderStatus,
  handleWebhook,
  validateCheckoutItems,
  type OrderRecord,
  type StripeLike,
} from './stripe-backend';
import { POST as apiCheckoutPost } from '../api/checkout';
import { POST as apiWebhookPost } from '../api/webhook';
import { GET as apiOrderStatusGet } from '../api/order-status';

const PRICED_PRODUCTS: readonly ShopProduct[] = SHOP_PRODUCTS.map((product) => {
  const prices: Record<ShopProduct['id'], number> = {
    'first-light': 1490,
    'midday-pause': 1390,
    'slow-down': 1390,
    'daily-line-set': 3990,
    'daily-line-set-sieb': 4990,
  };
  return { ...product, priceCents: prices[product.id] };
});

function createMockStripe(overrides?: {
  createSession?: StripeLike['checkout']['sessions']['create'];
  retrieveSession?: StripeLike['checkout']['sessions']['retrieve'];
  listLineItems?: StripeLike['checkout']['sessions']['listLineItems'];
  constructEvent?: StripeLike['webhooks']['constructEvent'];
}): StripeLike {
  const realStripe = new Stripe('sk_test_mock_key_for_webhook_verification');
  return {
    checkout: {
      sessions: {
        create:
          overrides?.createSession ??
          (async () => ({ id: 'cs_test_a1b2c3d4', url: 'https://checkout.stripe.com/c/pay/cs_test_a1b2c3d4' })),
        retrieve:
          overrides?.retrieveSession ??
          (async () => {
            throw new Error('not mocked');
          }),
        listLineItems: overrides?.listLineItems ?? (async () => ({ data: [] })),
      },
    },
    webhooks: {
      constructEvent:
        overrides?.constructEvent ??
        ((payload, header, secret) => realStripe.webhooks.constructEvent(payload, header, secret)),
    },
  };
}

describe('Shop- & Preis-Konfiguration', () => {
  it('startet im Vorschaumodus ohne gesetzte Cent-Preise', () => {
    expect(SHOP_CURRENCY).toBe('eur');
    expect(shopMode).toBe('preview');
    expect(hasActivePrices(SHOP_PRODUCTS)).toBe(false);
    expect(hasActivePrices(PRICED_PRODUCTS)).toBe(true);
    expect(SHOP_SHIPPING.allowedCountries).toEqual(['DE']);
  });

  it('formatiert Cent-Beträge deutsch in EUR und gibt bei null null zurück', () => {
    expect(formatPriceCents(null)).toBeNull();
    expect(formatPriceCents(undefined)).toBeNull();
    expect(formatPriceCents(-10)).toBeNull();
    expect(formatPriceCents(1490)).toMatch(/^14,90\s€$/);
    expect(formatPriceCents(0)).toMatch(/^0,00\s€$/);
  });

  it('berechnet Versandkosten und Schwellenwert für kostenlosen Versand korrekt', () => {
    expect(calculateShippingCents(0)).toBe(0);
    expect(calculateShippingCents(1490)).toBe(SHOP_SHIPPING.standardCents);
    expect(calculateShippingCents(4499)).toBe(SHOP_SHIPPING.standardCents);
    expect(calculateShippingCents(4500)).toBe(0);
    expect(calculateShippingCents(6000)).toBe(0);

    expect(calculateCartTotals([{ id: 'first-light', qty: 1 }], SHOP_PRODUCTS)).toEqual({
      priced: false,
      subtotalCents: null,
      shippingCents: null,
      totalCents: null,
      freeShippingRemainingCents: null,
    });

    expect(calculateCartTotals([{ id: 'first-light', qty: 2 }], PRICED_PRODUCTS)).toEqual({
      priced: true,
      subtotalCents: 2980,
      shippingCents: 490,
      totalCents: 3470,
      freeShippingRemainingCents: 1520,
    });

    expect(calculateCartTotals([{ id: 'first-light', qty: 4 }], PRICED_PRODUCTS)).toEqual({
      priced: true,
      subtotalCents: 5960,
      shippingCents: 0,
      totalCents: 5960,
      freeShippingRemainingCents: 0,
    });
  });
});

describe('POST /api/checkout', () => {
  it('validiert Artikel-IDs und Mengen streng serverseitig', async () => {
    expect(validateCheckoutItems([])).toMatchObject({ ok: false });
    expect(validateCheckoutItems([{ id: 'unbekannt', qty: 1 }])).toMatchObject({ ok: false });
    expect(validateCheckoutItems([{ id: 'first-light', qty: 0 }])).toMatchObject({ ok: false });
    expect(validateCheckoutItems([{ id: 'first-light', qty: 100 }])).toMatchObject({ ok: false });
    expect(validateCheckoutItems([{ id: 'first-light', qty: 1.5 }])).toMatchObject({ ok: false });
    expect(
      validateCheckoutItems([
        { id: 'first-light', qty: 60 },
        { id: 'first-light', qty: 40 },
      ]),
    ).toMatchObject({ ok: false });
    expect(
      validateCheckoutItems([
        { id: 'first-light', qty: 2 },
        { id: 'first-light', qty: 1 },
        { id: 'slow-down', qty: 1 },
      ]),
    ).toEqual({
      ok: true,
      items: [
        { id: 'first-light', qty: 3 },
        { id: 'slow-down', qty: 1 },
      ],
    });

    const wrongMethod = await handleCheckout(new Request('https://teelotse.de/api/checkout', { method: 'GET' }));
    expect(wrongMethod.status).toBe(405);

    const badJson = await handleCheckout(
      new Request('https://teelotse.de/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{kaputt',
      }),
    );
    expect(badJson.status).toBe(400);

    const unknownItem = await handleCheckout(
      new Request('https://teelotse.de/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [{ id: 'fake-tea', qty: 1 }] }),
      }),
    );
    expect(unknownItem.status).toBe(400);
  });

  it('fällt ohne STRIPE_SECRET_KEY oder bei priceCents === null sauber auf Preview zurück', async () => {
    const noKey = await handleCheckout(
      new Request('https://teelotse.de/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [{ id: 'first-light', qty: 1 }] }),
      }),
      { env: {}, products: PRICED_PRODUCTS },
    );
    expect(noKey.status).toBe(200);
    expect(await noKey.json()).toEqual({ mode: 'preview', url: '/danke?demo=1' });

    const nullPrices = await handleCheckout(
      new Request('https://teelotse.de/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [{ id: 'first-light', qty: 1 }] }),
      }),
      { env: { STRIPE_SECRET_KEY: 'sk_test_123' }, products: SHOP_PRODUCTS },
    );
    expect(nullPrices.status).toBe(200);
    expect(await nullPrices.json()).toEqual({ mode: 'preview', url: '/danke?demo=1' });

    const formPost = await handleCheckout(
      new Request('https://teelotse.de/api/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'text/html',
        },
        body: new URLSearchParams({ items: JSON.stringify([{ id: 'slow-down', qty: 1 }]) }),
      }),
      { env: {}, products: SHOP_PRODUCTS },
    );
    expect(formPost.status).toBe(303);
    expect(formPost.headers.get('Location')).toBe('https://teelotse.de/danke?demo=1');
  });

  it('erstellt eine Stripe Checkout Session ausschließlich mit Server-Preisen und ignoriert Client-Preise', async () => {
    const createSpy = vi.fn<StripeLike['checkout']['sessions']['create']>(async () => ({
      id: 'cs_test_live1234',
      url: 'https://checkout.stripe.com/c/pay/cs_test_live1234',
    }));

    const response = await handleCheckout(
      new Request('https://preview.teelotse.de/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [
            { id: 'first-light', qty: 2, priceCents: 1, unit_amount: 1, price: 0.01 },
            { id: 'midday-pause', qty: 1, priceCents: 0 },
          ],
          total: 2,
          shippingCents: 0,
        }),
      }),
      {
        env: { STRIPE_SECRET_KEY: 'sk_test_123', SITE_URL: 'https://teelotse.de/' },
        products: PRICED_PRODUCTS,
        createStripe: () => createMockStripe({ createSession: createSpy }),
      },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      mode: 'live',
      url: 'https://checkout.stripe.com/c/pay/cs_test_live1234',
    });
    expect(createSpy).toHaveBeenCalledTimes(1);

    const params = createSpy.mock.calls[0]![0];
    expect(params.mode).toBe('payment');
    expect(params.locale).toBe('de');
    expect('payment_method_types' in params).toBe(false);
    expect(params.shipping_address_collection).toEqual({ allowed_countries: ['DE'] });
    expect(params.invoice_creation).toEqual({ enabled: true });
    expect(params.phone_number_collection).toEqual({ enabled: false });
    expect(params.success_url).toBe('https://teelotse.de/danke?session_id={CHECKOUT_SESSION_ID}');
    expect(params.cancel_url).toBe('https://teelotse.de/warenkorb');

    expect(params.line_items).toEqual([
      {
        quantity: 2,
        price_data: {
          currency: 'eur',
          unit_amount: 1490,
          product_data: {
            name: 'First Light',
            description: '100 g · Morgens · Grüntee-Kräuter-Mischung',
            images: ['https://teelotse.de/bilder/daily-line/first-light-1280.webp'],
            metadata: { product_id: 'first-light' },
          },
        },
      },
      {
        quantity: 1,
        price_data: {
          currency: 'eur',
          unit_amount: 1390,
          product_data: {
            name: 'Midday Pause',
            description: '100 g · Mittags · Koffeinfreie Kräutermischung',
            images: ['https://teelotse.de/bilder/daily-line/midday-pause-1280.webp'],
            metadata: { product_id: 'midday-pause' },
          },
        },
      },
    ]);
    // 2 * 1490 + 1390 = 4370 < 4500 => Standardversand 490 Cent
    expect(params.shipping_options?.[0]?.shipping_rate_data?.fixed_amount).toEqual({
      amount: 490,
      currency: 'eur',
    });
  });

  it('schaltet ab dem Schwellenwert automatisch auf kostenlosen Versand um und meldet Stripe-Fehler mit 502', async () => {
    const createSpy = vi.fn<StripeLike['checkout']['sessions']['create']>(async () => ({
      id: 'cs_test_free5678',
      url: 'https://checkout.stripe.com/c/pay/cs_test_free5678',
    }));

    const freeRes = await handleCheckout(
      new Request('https://teelotse.de/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [{ id: 'first-light', qty: 4 }] }),
      }),
      {
        env: { STRIPE_SECRET_KEY: 'sk_test_123' },
        products: PRICED_PRODUCTS,
        createStripe: () => createMockStripe({ createSession: createSpy }),
      },
    );
    expect(freeRes.status).toBe(200);
    expect(createSpy.mock.calls[0]![0].shipping_options?.[0]?.shipping_rate_data).toMatchObject({
      fixed_amount: { amount: 0, currency: 'eur' },
      display_name: SHOP_SHIPPING.freeLabel,
    });

    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failedRes = await handleCheckout(
      new Request('https://teelotse.de/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [{ id: 'first-light', qty: 1 }] }),
      }),
      {
        env: { STRIPE_SECRET_KEY: 'sk_test_123' },
        products: PRICED_PRODUCTS,
        createStripe: () =>
          createMockStripe({
            createSession: async () => {
              throw new Error('Stripe timeout');
            },
          }),
      },
    );
    errSpy.mockRestore();
    expect(failedRes.status).toBe(502);
    expect(await failedRes.json()).toHaveProperty('error');
  });

  it('exportiert die Vercel-Route-Handler in api/ als Named Exports', async () => {
    const res = await apiCheckoutPost(
      new Request('https://teelotse.de/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [{ id: 'first-light', qty: 1 }] }),
      }),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ mode: 'preview', url: '/danke?demo=1' });
    expect(typeof apiWebhookPost).toBe('function');
    expect(typeof apiOrderStatusGet).toBe('function');
  });
});

describe('POST /api/webhook', () => {
  const webhookSecret = 'whsec_test_secret_1234567890';
  const stripeHelper = new Stripe('sk_test_mock_key_for_webhook_verification');

  function signedWebhookRequest(eventPayload: Record<string, unknown>, secret = webhookSecret): Request {
    const rawBody = JSON.stringify(eventPayload);
    const header = stripeHelper.webhooks.generateTestHeaderString({
      payload: rawBody,
      secret,
    });
    return new Request('https://teelotse.de/api/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'stripe-signature': header,
      },
      body: rawBody,
    });
  }

  it('lehnt ungültige Methoden, fehlende Secrets, fehlende oder falsche Signaturen ab', async () => {
    const wrongMethod = await handleWebhook(new Request('https://teelotse.de/api/webhook', { method: 'GET' }));
    expect(wrongMethod.status).toBe(405);

    const noSecrets = await handleWebhook(
      new Request('https://teelotse.de/api/webhook', { method: 'POST', body: '{}' }),
      { env: {} },
    );
    expect(noSecrets.status).toBe(503);

    const noSig = await handleWebhook(
      new Request('https://teelotse.de/api/webhook', { method: 'POST', body: '{}' }),
      { env: { STRIPE_SECRET_KEY: 'sk_test_1', STRIPE_WEBHOOK_SECRET: webhookSecret } },
    );
    expect(noSig.status).toBe(400);

    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const wrongSig = await handleWebhook(
      signedWebhookRequest({ id: 'evt_bad', type: 'checkout.session.completed', data: { object: {} } }, 'whsec_other'),
      { env: { STRIPE_SECRET_KEY: 'sk_test_1', STRIPE_WEBHOOK_SECRET: webhookSecret } },
    );
    errSpy.mockRestore();
    expect(wrongSig.status).toBe(400);
  });

  it('verifiziert echte Stripe-Signaturen und übergibt strukturierte Bestelldaten an recordOrder', async () => {
    const recorded: OrderRecord[] = [];
    const sessionObject = {
      id: 'cs_test_00001234abcd',
      object: 'checkout.session',
      payment_status: 'paid',
      currency: 'eur',
      amount_subtotal: 2980,
      amount_total: 3470,
      shipping_cost: { amount_total: 490 },
      customer_details: {
        email: 'lena@example.de',
        name: 'Lena Beispiel',
      },
      collected_information: {
        shipping_details: {
          name: 'Lena Beispiel',
          address: {
            line1: 'Teestraße 12',
            line2: null,
            postal_code: '04442',
            city: 'Zwenkau',
            country: 'DE',
          },
        },
      },
    };

    for (const eventType of [
      'checkout.session.completed',
      'checkout.session.async_payment_succeeded',
      'checkout.session.async_payment_failed',
    ] as const) {
      const req = signedWebhookRequest({
        id: `evt_${eventType}`,
        object: 'event',
        created: 1766400000,
        type: eventType,
        data: { object: sessionObject },
      });

      const res = await handleWebhook(req, {
        env: { STRIPE_SECRET_KEY: 'sk_test_1', STRIPE_WEBHOOK_SECRET: webhookSecret },
        createStripe: () =>
          createMockStripe({
            listLineItems: async () => ({
              data: [
                {
                  description: 'First Light',
                  quantity: 2,
                  amount_total: 2980,
                  currency: 'eur',
                } as Stripe.LineItem,
              ],
            }),
          }),
        recordOrder: async (order) => {
          recorded.push(order);
        },
      });

      expect(res.status, eventType).toBe(200);
      expect(await res.json()).toEqual({
        received: true,
        orderRef: 'TL-1234ABCD',
        eventType,
      });
    }

    expect(recorded).toHaveLength(3);
    expect(recorded[0]).toMatchObject({
      eventId: 'evt_checkout.session.completed',
      eventType: 'checkout.session.completed',
      sessionId: 'cs_test_00001234abcd',
      orderRef: 'TL-1234ABCD',
      paymentStatus: 'paid',
      customerEmail: 'lena@example.de',
      shippingName: 'Lena Beispiel',
      shippingAddress: {
        line1: 'Teestraße 12',
        line2: null,
        postalCode: '04442',
        city: 'Zwenkau',
        country: 'DE',
      },
      items: [{ name: 'First Light', quantity: 2, amountTotalCents: 2980, currency: 'eur' }],
      amountSubtotalCents: 2980,
      amountShippingCents: 490,
      amountTotalCents: 3470,
      currency: 'eur',
    });

    const ignoredReq = signedWebhookRequest({
      id: 'evt_ignored',
      object: 'event',
      created: 1766400000,
      type: 'payment_intent.created',
      data: { object: {} },
    });
    const ignoredRes = await handleWebhook(ignoredReq, {
      env: { STRIPE_SECRET_KEY: 'sk_test_1', STRIPE_WEBHOOK_SECRET: webhookSecret },
      recordOrder: async () => {
        throw new Error('should not be called');
      },
    });
    expect(ignoredRes.status).toBe(200);
    expect(await ignoredRes.json()).toEqual({
      received: true,
      ignored: true,
      type: 'payment_intent.created',
    });
  });
});

describe('GET /api/order-status', () => {
  it('prüft Methode, session_id-Format und Konfiguration', async () => {
    expect(formatOrderRef('cs_live_abcdef123456')).toBe('TL-EF123456');
    expect(extractFirstName('  Maximilian Hillert  ')).toBe('Maximilian');
    expect(extractFirstName(null)).toBeNull();

    const wrongMethod = await handleOrderStatus(
      new Request('https://teelotse.de/api/order-status?session_id=cs_test_123', { method: 'POST' }),
    );
    expect(wrongMethod.status).toBe(405);

    const invalidId = await handleOrderStatus(
      new Request('https://teelotse.de/api/order-status?session_id=ungueltig'),
      { env: { STRIPE_SECRET_KEY: 'sk_test_1' } },
    );
    expect(invalidId.status).toBe(400);

    const missingKey = await handleOrderStatus(
      new Request('https://teelotse.de/api/order-status?session_id=cs_test_12345678'),
      { env: {} },
    );
    expect(missingKey.status).toBe(503);
  });

  it('gibt ausschließlich nicht-sensible Bestätigungsdaten zurück (keine E-Mail, keine Adresse)', async () => {
    const response = await handleOrderStatus(
      new Request('https://teelotse.de/api/order-status?session_id=cs_test_99887766'),
      {
        env: { STRIPE_SECRET_KEY: 'sk_test_1' },
        createStripe: () =>
          createMockStripe({
            retrieveSession: async () =>
              ({
                id: 'cs_test_99887766',
                status: 'complete',
                payment_status: 'paid',
                currency: 'eur',
                amount_total: 3470,
                shipping_cost: { amount_total: 490 },
                customer_email: 'privat@example.de',
                customer_details: {
                  email: 'privat@example.de',
                  name: 'Anna Musterfrau',
                  phone: '+49170123456',
                  address: {
                    line1: 'Geheimstraße 99',
                    postal_code: '04442',
                    city: 'Zwenkau',
                    country: 'DE',
                  },
                },
                line_items: {
                  data: [
                    { description: 'First Light', quantity: 2, amount_total: 2980 },
                  ],
                },
              }) as unknown as Stripe.Checkout.Session,
          }),
      },
    );

    expect(response.status).toBe(200);
    const rawText = await response.text();
    expect(rawText).not.toContain('privat@example.de');
    expect(rawText).not.toContain('Geheimstraße');
    expect(rawText).not.toContain('04442');
    expect(rawText).not.toContain('Zwenkau');
    expect(rawText).not.toContain('Musterfrau');
    expect(rawText).not.toContain('+49170');

    expect(JSON.parse(rawText)).toEqual({
      status: 'paid',
      orderRef: 'TL-99887766',
      firstName: 'Anna',
      items: [{ name: 'First Light', quantity: 2, amountTotalCents: 2980 }],
      amountShippingCents: 490,
      amountTotalCents: 3470,
      currency: 'eur',
    });
  });

  it('unterscheidet pending (async Zahlungsart) und unpaid korrekt', async () => {
    const pendingRes = await handleOrderStatus(
      new Request('https://teelotse.de/api/order-status?session_id=cs_test_pending1'),
      {
        env: { STRIPE_SECRET_KEY: 'sk_test_1' },
        createStripe: () =>
          createMockStripe({
            retrieveSession: async () =>
              ({
                id: 'cs_test_pending1',
                status: 'complete',
                payment_status: 'unpaid',
                currency: 'eur',
                amount_total: 1880,
                shipping_cost: { amount_total: 490 },
                customer_details: { name: 'Paul' },
                line_items: { data: [] },
              }) as unknown as Stripe.Checkout.Session,
          }),
      },
    );
    expect(await pendingRes.json()).toMatchObject({ status: 'pending', firstName: 'Paul' });

    const unpaidRes = await handleOrderStatus(
      new Request('https://teelotse.de/api/order-status?session_id=cs_test_open0001'),
      {
        env: { STRIPE_SECRET_KEY: 'sk_test_1' },
        createStripe: () =>
          createMockStripe({
            retrieveSession: async () =>
              ({
                id: 'cs_test_open0001',
                status: 'open',
                payment_status: 'unpaid',
                currency: 'eur',
                amount_total: 1880,
                shipping_cost: { amount_total: 490 },
                customer_details: null,
                line_items: { data: [] },
              }) as unknown as Stripe.Checkout.Session,
          }),
      },
    );
    expect(await unpaidRes.json()).toMatchObject({ status: 'unpaid', firstName: null });
  });
});
