import Stripe from 'stripe';
import {
  SHOP_CURRENCY,
  SHOP_PRODUCTS,
  SHOP_SHIPPING,
  calculateShippingCents,
  isValidPriceCents,
  productById,
  type ProductId,
  type ShippingConfig,
  type ShopProduct,
} from './shop-config';

const PREVIEW_TARGET = '/danke?demo=1';
const MAX_QTY = 99;
const SESSION_ID_PATTERN = /^cs_(?:test|live)_[A-Za-z0-9]+$/;

export type ValidatedCheckoutItem = {
  id: ProductId;
  qty: number;
};

export type OrderLineItem = {
  name: string;
  quantity: number;
  amountTotalCents: number;
  currency: string;
};

export type HandledWebhookEventType =
  | 'checkout.session.completed'
  | 'checkout.session.async_payment_succeeded'
  | 'checkout.session.async_payment_failed';

export type OrderRecord = {
  eventId: string;
  eventType: HandledWebhookEventType;
  sessionId: string;
  orderRef: string;
  paymentStatus: string;
  customerEmail: string | null;
  customerName: string | null;
  shippingName: string | null;
  shippingAddress: {
    line1: string | null;
    line2: string | null;
    postalCode: string | null;
    city: string | null;
    country: string | null;
  } | null;
  items: OrderLineItem[];
  amountSubtotalCents: number;
  amountShippingCents: number;
  amountTotalCents: number;
  currency: string;
  createdAt: string;
};

export type PublicOrderStatus = {
  status: 'paid' | 'pending' | 'unpaid';
  orderRef: string;
  firstName: string | null;
  items: { name: string; quantity: number; amountTotalCents: number }[];
  amountShippingCents: number;
  amountTotalCents: number;
  currency: string;
};

export type OrderRecorder = (order: OrderRecord) => Promise<void> | void;

export type StripeLike = {
  checkout: {
    sessions: {
      create: (
        params: Stripe.Checkout.SessionCreateParams,
      ) => Promise<{ id: string; url: string | null }>;
      retrieve: (
        id: string,
        params?: Stripe.Checkout.SessionRetrieveParams,
      ) => Promise<Stripe.Checkout.Session>;
      listLineItems: (
        id: string,
        params?: Stripe.Checkout.SessionListLineItemsParams,
      ) => Promise<{ data: Stripe.LineItem[] }>;
    };
  };
  webhooks: {
    constructEvent: (payload: string, header: string, secret: string) => Stripe.Event;
  };
};

export type BackendDeps = {
  env?: Record<string, string | undefined>;
  products?: readonly ShopProduct[];
  shipping?: ShippingConfig;
  createStripe?: (secretKey: string) => StripeLike;
  recordOrder?: OrderRecorder;
};

function defaultCreateStripe(secretKey: string): StripeLike {
  return new Stripe(secretKey);
}

/**
 * Standard-Adapter für eingegangene Bestellungen.
 * Schreibt ein strukturiertes JSON-Log (in Vercel Runtime Logs durchsuchbar) und
 * kann später ohne Änderung am Webhook-Handler um Supabase oder E-Mail erweitert werden.
 */
export async function recordOrder(order: OrderRecord): Promise<void> {
  console.info('[teelotse:order]', JSON.stringify(order));
}

function jsonResponse(body: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function resolveOrigin(request: Request, env: Record<string, string | undefined>): string {
  const configured = env.SITE_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      console.error('[teelotse:checkout] Ungültige SITE_URL ignoriert:', configured);
    }
  }
  return new URL(request.url).origin;
}

export function formatOrderRef(sessionId: string): string {
  const clean = sessionId.replace(/[^A-Za-z0-9]/g, '');
  const tail = clean.slice(-8).toUpperCase();
  return `TL-${tail || 'ORDER'}`;
}

export function extractFirstName(fullName: string | null | undefined): string | null {
  if (!fullName) return null;
  const trimmed = fullName.trim();
  if (!trimmed) return null;
  const token = trimmed.split(/\s+/)[0] ?? '';
  return token.length > 0 ? token.slice(0, 40) : null;
}

export function validateCheckoutItems(
  rawItems: unknown,
  products: readonly ShopProduct[] = SHOP_PRODUCTS,
): { ok: true; items: ValidatedCheckoutItem[] } | { ok: false; error: string } {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { ok: false, error: 'Dein Warenkorb ist leer.' };
  }
  if (rawItems.length > 50) {
    return { ok: false, error: 'Zu viele Positionen im Warenkorb.' };
  }

  const merged = new Map<ProductId, number>();
  for (const entry of rawItems) {
    if (!entry || typeof entry !== 'object') {
      return { ok: false, error: 'Ungültiger Artikel im Warenkorb.' };
    }
    const record = entry as Record<string, unknown>;
    const id = typeof record.id === 'string' ? record.id.trim() : '';
    const product = productById(id, products);
    if (!product) {
      return { ok: false, error: `Unbekannter Artikel: ${id || 'leer'}.` };
    }
    const qty = record.qty;
    if (typeof qty !== 'number' || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
      return { ok: false, error: `Ungültige Menge für ${product.name} (1–${MAX_QTY}).` };
    }
    const combined = (merged.get(product.id) ?? 0) + qty;
    if (combined > MAX_QTY) {
      return { ok: false, error: `Maximale Menge für ${product.name} ist ${MAX_QTY}.` };
    }
    merged.set(product.id, combined);
  }

  return {
    ok: true,
    items: [...merged.entries()].map(([id, qty]) => ({ id, qty })),
  };
}

async function parseCheckoutPayload(
  request: Request,
): Promise<{ ok: true; items: unknown; isFormPost: boolean } | { ok: false; error: string }> {
  const contentType = (request.headers.get('content-type') ?? '').toLowerCase();
  const isFormPost = contentType.includes('application/x-www-form-urlencoded');
  let rawText = '';
  try {
    rawText = await request.text();
  } catch {
    return { ok: false, error: 'Anfrage konnte nicht gelesen werden.' };
  }

  if (isFormPost) {
    const params = new URLSearchParams(rawText);
    const itemsField = params.get('items');
    if (!itemsField) return { ok: false, error: 'Warenkorbdaten fehlen.' };
    try {
      return { ok: true, items: JSON.parse(itemsField) as unknown, isFormPost: true };
    } catch {
      return { ok: false, error: 'Warenkorbdaten sind ungültig.' };
    }
  }

  if (!rawText.trim()) {
    return { ok: false, error: 'Warenkorbdaten fehlen.' };
  }

  try {
    const parsed = JSON.parse(rawText) as unknown;
    if (!parsed || typeof parsed !== 'object' || !('items' in parsed)) {
      return { ok: false, error: 'Feld "items" fehlt in der Anfrage.' };
    }
    return { ok: true, items: (parsed as { items: unknown }).items, isFormPost: false };
  } catch {
    return { ok: false, error: 'Ungültiges JSON in der Anfrage.' };
  }
}

function wantsHtmlRedirect(request: Request, isFormPost: boolean): boolean {
  if (!isFormPost) return false;
  const accept = (request.headers.get('accept') ?? '').toLowerCase();
  return accept.includes('text/html') && !accept.includes('application/json');
}

export async function handleCheckout(
  request: Request,
  deps: BackendDeps = {},
): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Methode nicht erlaubt.' }, 405, { Allow: 'POST' });
  }

  const env = deps.env ?? process.env;
  const products = deps.products ?? SHOP_PRODUCTS;
  const shipping = deps.shipping ?? SHOP_SHIPPING;
  const createStripe = deps.createStripe ?? defaultCreateStripe;

  const parsed = await parseCheckoutPayload(request);
  if (!parsed.ok) {
    return jsonResponse({ error: parsed.error }, 400);
  }

  const validated = validateCheckoutItems(parsed.items, products);
  if (!validated.ok) {
    return jsonResponse({ error: validated.error }, 400);
  }

  const secretKey = env.STRIPE_SECRET_KEY?.trim();
  const resolvedLines = validated.items.map((item) => {
    const product = productById(item.id, products)!;
    return { product, qty: item.qty };
  });
  const allPriced = resolvedLines.every((line) => isValidPriceCents(line.product.priceCents));

  if (!secretKey || !allPriced) {
    if (wantsHtmlRedirect(request, parsed.isFormPost)) {
      return Response.redirect(new URL(PREVIEW_TARGET, request.url), 303);
    }
    return jsonResponse({ mode: 'preview', url: PREVIEW_TARGET }, 200);
  }

  const origin = resolveOrigin(request, env);
  const useImages = origin.startsWith('https://');

  const subtotalCents = resolvedLines.reduce(
    (sum, line) => sum + (line.product.priceCents as number) * line.qty,
    0,
  );
  const shippingCents = calculateShippingCents(subtotalCents, shipping);
  const isFreeShipping = shippingCents === 0;

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = resolvedLines.map((line) => ({
    quantity: line.qty,
    price_data: {
      currency: SHOP_CURRENCY,
      unit_amount: line.product.priceCents as number,
      product_data: {
        name: line.product.name,
        description: line.product.subtitle,
        ...(useImages ? { images: [`${origin}${line.product.image}`] } : {}),
        metadata: { product_id: line.product.id },
      },
    },
  }));

  const shippingOptions: Stripe.Checkout.SessionCreateParams.ShippingOption[] = [
    {
      shipping_rate_data: {
        type: 'fixed_amount',
        fixed_amount: {
          amount: shippingCents,
          currency: SHOP_CURRENCY,
        },
        display_name: isFreeShipping ? shipping.freeLabel : shipping.standardLabel,
        delivery_estimate: {
          minimum: { unit: 'business_day', value: shipping.deliveryMinBusinessDays },
          maximum: { unit: 'business_day', value: shipping.deliveryMaxBusinessDays },
        },
      },
    },
  ];

  const stripe = createStripe(secretKey);

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      locale: 'de',
      line_items: lineItems,
      shipping_address_collection: {
        allowed_countries: [...shipping.allowedCountries],
      },
      shipping_options: shippingOptions,
      invoice_creation: { enabled: true },
      phone_number_collection: { enabled: false },
      success_url: `${origin}/danke?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/warenkorb`,
      metadata: {
        source: 'teelotse-web',
        items: JSON.stringify(validated.items),
      },
    });

    if (!session.url) {
      console.error('[teelotse:checkout] Stripe Session ohne Weiterleitungs-URL:', session.id);
      return jsonResponse(
        { error: 'Die Kasse konnte gerade nicht geöffnet werden. Bitte versuche es gleich noch einmal.' },
        502,
      );
    }

    if (wantsHtmlRedirect(request, parsed.isFormPost)) {
      return Response.redirect(session.url, 303);
    }
    return jsonResponse({ mode: 'live', url: session.url }, 200);
  } catch (error) {
    console.error('[teelotse:checkout] Stripe-Fehler beim Erstellen der Session:', error);
    return jsonResponse(
      { error: 'Die Kasse konnte gerade nicht geöffnet werden. Bitte versuche es gleich noch einmal.' },
      502,
    );
  }
}

const HANDLED_WEBHOOK_EVENTS = new Set<HandledWebhookEventType>([
  'checkout.session.completed',
  'checkout.session.async_payment_succeeded',
  'checkout.session.async_payment_failed',
]);

function isHandledWebhookEvent(type: string): type is HandledWebhookEventType {
  return HANDLED_WEBHOOK_EVENTS.has(type as HandledWebhookEventType);
}

function extractShipping(session: Stripe.Checkout.Session): {
  shippingName: string | null;
  shippingAddress: OrderRecord['shippingAddress'];
} {
  const collected = session.collected_information?.shipping_details;
  const legacy = (
    session as Stripe.Checkout.Session & {
      shipping_details?: { name?: string | null; address?: Stripe.Address | null } | null;
    }
  ).shipping_details;
  const source = collected ?? legacy ?? null;
  const addr = source?.address ?? session.customer_details?.address ?? null;
  return {
    shippingName: source?.name ?? session.customer_details?.name ?? null,
    shippingAddress: addr
      ? {
          line1: addr.line1 ?? null,
          line2: addr.line2 ?? null,
          postalCode: addr.postal_code ?? null,
          city: addr.city ?? null,
          country: addr.country ?? null,
        }
      : null,
  };
}

function mapLineItems(items: readonly Stripe.LineItem[], fallbackCurrency: string): OrderLineItem[] {
  return items.map((item) => ({
    name: item.description || 'Daily Line',
    quantity: item.quantity ?? 1,
    amountTotalCents: item.amount_total ?? 0,
    currency: item.currency ?? fallbackCurrency,
  }));
}

export async function handleWebhook(
  request: Request,
  deps: BackendDeps = {},
): Promise<Response> {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Methode nicht erlaubt.' }, 405, { Allow: 'POST' });
  }

  const env = deps.env ?? process.env;
  const secretKey = env.STRIPE_SECRET_KEY?.trim();
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secretKey || !webhookSecret) {
    return jsonResponse({ error: 'Stripe-Webhook ist noch nicht konfiguriert.' }, 503);
  }

  const signature = request.headers.get('stripe-signature');
  if (!signature) {
    return jsonResponse({ error: 'Stripe-Signatur fehlt.' }, 400);
  }

  const rawBody = await request.text();
  const stripe = (deps.createStripe ?? defaultCreateStripe)(secretKey);

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error) {
    console.error('[teelotse:webhook] Signaturprüfung fehlgeschlagen:', error);
    return jsonResponse({ error: 'Ungültige Stripe-Signatur.' }, 400);
  }

  if (!isHandledWebhookEvent(event.type)) {
    return jsonResponse({ received: true, ignored: true, type: event.type }, 200);
  }

  const session = event.data.object as Stripe.Checkout.Session;
  let lineItems: OrderLineItem[] = [];
  try {
    const listed = await stripe.checkout.sessions.listLineItems(session.id, { limit: 100 });
    lineItems = mapLineItems(listed.data, session.currency ?? SHOP_CURRENCY);
  } catch (error) {
    console.error('[teelotse:webhook] Positionen konnten nicht nachgeladen werden:', error);
  }

  const { shippingName, shippingAddress } = extractShipping(session);
  const order: OrderRecord = {
    eventId: event.id,
    eventType: event.type,
    sessionId: session.id,
    orderRef: formatOrderRef(session.id),
    paymentStatus: session.payment_status ?? 'unpaid',
    customerEmail: session.customer_details?.email ?? session.customer_email ?? null,
    customerName: session.customer_details?.name ?? null,
    shippingName,
    shippingAddress,
    items: lineItems,
    amountSubtotalCents: session.amount_subtotal ?? 0,
    amountShippingCents: session.shipping_cost?.amount_total ?? 0,
    amountTotalCents: session.amount_total ?? 0,
    currency: session.currency ?? SHOP_CURRENCY,
    createdAt: new Date((event.created ?? Math.floor(Date.now() / 1000)) * 1000).toISOString(),
  };

  try {
    await (deps.recordOrder ?? recordOrder)(order);
  } catch (error) {
    console.error('[teelotse:webhook] Fehler beim Speichern der Bestellung:', error);
    return jsonResponse({ error: 'Bestellung konnte nicht verarbeitet werden.' }, 500);
  }

  return jsonResponse({ received: true, orderRef: order.orderRef, eventType: order.eventType }, 200);
}

export async function handleOrderStatus(
  request: Request,
  deps: BackendDeps = {},
): Promise<Response> {
  if (request.method !== 'GET') {
    return jsonResponse({ error: 'Methode nicht erlaubt.' }, 405, { Allow: 'GET' });
  }

  const sessionId = new URL(request.url).searchParams.get('session_id')?.trim() ?? '';
  if (!SESSION_ID_PATTERN.test(sessionId)) {
    return jsonResponse({ error: 'Ungültige Bestell-ID.' }, 400);
  }

  const env = deps.env ?? process.env;
  const secretKey = env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    return jsonResponse({ error: 'Bestellstatus ist noch nicht aktiviert.' }, 503);
  }

  const stripe = (deps.createStripe ?? defaultCreateStripe)(secretKey);
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['line_items'],
    });
    const rawItems = session.line_items?.data ?? [];
    const status: PublicOrderStatus['status'] =
      session.payment_status === 'paid' || session.payment_status === 'no_payment_required'
        ? 'paid'
        : session.status === 'complete'
          ? 'pending'
          : 'unpaid';

    const payload: PublicOrderStatus = {
      status,
      orderRef: formatOrderRef(session.id),
      firstName: extractFirstName(session.customer_details?.name),
      items: rawItems.map((item) => ({
        name: item.description || 'Daily Line',
        quantity: item.quantity ?? 1,
        amountTotalCents: item.amount_total ?? 0,
      })),
      amountShippingCents: session.shipping_cost?.amount_total ?? 0,
      amountTotalCents: session.amount_total ?? 0,
      currency: session.currency ?? SHOP_CURRENCY,
    };

    return jsonResponse(payload, 200);
  } catch (error) {
    console.error('[teelotse:order-status] Stripe-Abruf fehlgeschlagen:', error);
    return jsonResponse({ error: 'Bestellstatus konnte nicht geladen werden.' }, 404);
  }
}
