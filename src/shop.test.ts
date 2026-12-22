import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { addToCart, cartCount, clearCart, namedCart, readCart, setCartQty } from './cart';
import { handleCheckout, handleStripeWebhook } from './checkout-handler';
import { FORBIDDEN_COPY, visibleTextFromHtml } from './copy-guard';
import { AFFILIATE_NOTE } from './types';
import { DAILY_BLENDS, dailyBlendForPreferences, homeDailyHtml } from './daily-line';
import { CART_STORAGE_KEY, PRICE_LABEL, SHOP_PRODUCTS, shopMode } from './shop-config';
import { renderBlendDocument, renderCartDocument, renderThanksDocument } from './shop-html';

const indexHtml = readFileSync('index.html', 'utf8');

function withMemoryStorage(): Map<string, string> {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => {
        store.clear();
      },
    },
  });
  return store;
}

afterEach(() => {
  delete (globalThis as Record<string, unknown>).localStorage;
});

describe('Daily Line Shop', () => {
  it('hält index.html synchron mit homeDailyHtml()', () => {
    expect(indexHtml).toContain(homeDailyHtml());
  });

  it('steht im Vorschaumodus ohne gesetzte Cent-Preise', () => {
    expect(shopMode).toBe('preview');
    expect(PRICE_LABEL).toBe('Preis folgt');
    expect(SHOP_PRODUCTS.map((product) => product.id)).toEqual([
      'first-light',
      'midday-pause',
      'slow-down',
      'daily-line-set',
      'daily-line-set-sieb',
    ]);
    expect(SHOP_PRODUCTS.every((product) => product.priceCents === null)).toBe(true);
  });

  it('zeigt die drei QR-Zielseiten mit Zutaten, Zubereitung, eigenen Share-Bildern und Querverweisen', () => {
    const first = DAILY_BLENDS[0]!;
    expect(first.ingredients.map((item) => `${item.grams} ${item.name}`)).toEqual([
      '55 g Sencha',
      '25 g Zitronengras',
      '6 g Thymian',
      '5 g Ingwer',
      '4 g Orangenschale',
      '3 g Kardamom (ohne Schale)',
      '2 g Zitronenschale',
    ]);
    for (const blend of DAILY_BLENDS) {
      const html = renderBlendDocument({
        sourceHtml: indexHtml,
        slug: blend.id,
        styleHref: '/src/style.css',
        scriptHref: '/src/main.ts',
      });
      expect(html, blend.id).toBeTruthy();
      expect(html, blend.id).toContain(`<link rel="canonical" href="https://teelotse.de${blend.path}">`);
      expect(html, blend.id).toContain(`property="og:image" content="https://teelotse.de${blend.image.base}-1280.webp"`);
      expect(html, blend.id).toContain('BreadcrumbList');
      expect(html, blend.id).toContain(blend.name);
      expect(html, blend.id).toContain('Zutaten je 100 g');
      expect(html, blend.id).toContain(blend.caffeineNote);
      expect(html, blend.id).toContain('In den Warenkorb');
      expect(html, blend.id).toContain('aria-live="polite"');
      expect(html, blend.id).toContain('Weitere Sorten der Daily Line');
      for (const sibling of DAILY_BLENDS) {
        if (sibling.id !== blend.id) {
          expect(html, `${blend.id} -> ${sibling.id}`).toContain(`href="${sibling.path}"`);
        }
      }
      expect(html, blend.id).not.toContain('Preis folgt');
      expect(html, blend.id).not.toContain('Vorschau');
      expect(html, blend.id).toContain('class="daily-back"');
      expect(html, blend.id).toContain('href="/"');
      expect(html, blend.id).toContain('daily-sun');
      expect(html, blend.id).not.toContain('type="card"');
      expect(html, blend.id).not.toContain('Kreditkarte');
      expect(html, blend.id).not.toContain('TEELOTSE.DE');
      const visible = visibleTextFromHtml(html!).replaceAll(AFFILIATE_NOTE, '');
      for (const rule of FORBIDDEN_COPY) {
        expect(visible, `${blend.id} ${rule.id}`).not.toMatch(rule.pattern);
      }
    }
    const firstHtml = renderBlendDocument({
      sourceHtml: indexHtml,
      slug: 'first-light',
      styleHref: '/src/style.css',
      scriptHref: '/src/main.ts',
    })!;
    expect(firstHtml).toContain('Koffein aus Grüntee');
  });

  it('hält Warenkorb und Danke ohne Zahlungsfelder und mit Demo-Hinweis', () => {
    const cart = renderCartDocument({
      sourceHtml: indexHtml,
      styleHref: '/src/style.css',
      scriptHref: '/src/main.ts',
    });
    const thanks = renderThanksDocument({
      sourceHtml: indexHtml,
      styleHref: '/src/style.css',
      scriptHref: '/src/main.ts',
    });
    expect(cart).toContain('action="/api/checkout"');
    expect(cart).toContain('href="/warenkorb" aria-current="page"');
    expect(cart).toContain('Weiter stöbern');
    expect(cart).not.toContain('Vorschaumodus');
    expect(cart).not.toContain('Preis folgt');
    expect(cart).toContain('Zu den Sorten');
    expect(cart).not.toContain('autocomplete="cc-');
    expect(cart).not.toContain('Kartennummer');
    expect(thanks).toContain('Deine Auswahl ist angekommen.');
    expect(thanks).not.toContain('Demo-Bestätigung');
    expect(thanks).not.toContain('Preis folgt');
    expect(thanks).toContain('data-demo-thanks');
    expect(indexHtml).toContain('data-cart-count');
    expect(readFileSync('impressum.html', 'utf8')).toContain('data-cart-count');
  });

  it('bereinigt, begrenzt und leert den Warenkorb zuverlässig', () => {
    const store = withMemoryStorage();
    store.set(
      CART_STORAGE_KEY,
      JSON.stringify([
        { id: 'first-light', qty: 2 },
        { id: 'first-light', qty: 3 },
        { id: 'ungueltig', qty: 4 },
        { id: 'slow-down', qty: 150 },
        { id: 'midday-pause', qty: -2 },
      ]),
    );
    expect(readCart()).toEqual([
      { id: 'first-light', qty: 5 },
      { id: 'slow-down', qty: 99 },
    ]);
    expect(cartCount()).toBe(104);

    addToCart('first-light', 200);
    expect(readCart().find((line) => line.id === 'first-light')?.qty).toBe(99);

    setCartQty('slow-down', 200);
    expect(readCart().find((line) => line.id === 'slow-down')?.qty).toBe(99);

    setCartQty('slow-down', 0);
    expect(readCart()).toEqual([{ id: 'first-light', qty: 99 }]);
    expect(namedCart()[0]?.path).toBe('/tee/first-light');

    clearCart();
    expect(readCart()).toEqual([]);
  });

  it('leitet die Vorschau-Kasse sauber auf die Demo-Danke-Seite und lässt unkonfigurierte Webhooks aus', async () => {
    const checkout = await handleCheckout(
      new Request('http://127.0.0.1/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ items: [{ id: 'first-light', qty: 1 }] }),
      }),
      { env: {} },
    );
    expect(checkout.status).toBe(200);
    expect(await checkout.json()).toEqual({ mode: 'preview', url: '/danke?demo=1' });

    const webhook = await handleStripeWebhook(
      new Request('http://127.0.0.1/api/webhook', { method: 'POST' }),
      { env: {} },
    );
    expect(webhook.status).toBe(503);
    expect(await webhook.json()).toEqual({ error: 'Stripe-Webhook ist noch nicht konfiguriert.' });
  });

  it('ordnet den Finder-Ergebnissen die passende Daily-Line-Sorte zu und empfiehlt bei Koffeinfrei niemals First Light', () => {
    expect(dailyBlendForPreferences({ occasions: ['fokus'], tastes: [], caffeine: 'egal' }).id).toBe('first-light');
    expect(dailyBlendForPreferences({ occasions: ['fokus'], tastes: [], caffeine: 'ja' }).id).toBe('first-light');
    expect(dailyBlendForPreferences({ occasions: ['fokus'], tastes: [], caffeine: 'nein' }).id).toBe('midday-pause');
    expect(dailyBlendForPreferences({ occasions: ['nach_essen'], tastes: [], caffeine: 'egal' }).id).toBe('midday-pause');
    expect(dailyBlendForPreferences({ occasions: ['erfrischen'], tastes: [], caffeine: 'egal' }).id).toBe('midday-pause');
    expect(dailyBlendForPreferences({ occasions: ['abend'], tastes: [], caffeine: 'egal' }).id).toBe('slow-down');
    expect(dailyBlendForPreferences({ occasions: ['aufwaermen'], tastes: [], caffeine: 'egal' }).id).toBe('slow-down');
    expect(dailyBlendForPreferences({ occasions: ['suesses'], tastes: [], caffeine: 'egal' }).id).toBe('slow-down');
    expect(dailyBlendForPreferences({ occasions: ['fokus', 'abend'], tastes: [], caffeine: 'nein' }).id).toBe('slow-down');
    expect(indexHtml).toContain('id="ergebnis-daily"');
    expect(readFileSync('src/main.ts', 'utf8')).toContain("submitButton.setAttribute('aria-disabled'");
  });
});
