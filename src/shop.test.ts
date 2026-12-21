import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { handleCheckout, handleStripeWebhook } from './checkout-handler';
import { FORBIDDEN_COPY, visibleTextFromHtml } from './copy-guard';
import { AFFILIATE_NOTE } from './types';
import { DAILY_BLENDS } from './daily-line';
import { PRICE_LABEL, SHOP_PRODUCTS, shopMode } from './shop-config';
import { renderBlendDocument, renderCartDocument, renderThanksDocument } from './shop-html';

const indexHtml = readFileSync('index.html', 'utf8');

describe('Daily Line Shop', () => {
  it('steht im Vorschaumodus mit Platzhalterpreisen', () => {
    expect(shopMode).toBe('preview');
    expect(PRICE_LABEL).toBe('Preis folgt');
    expect(SHOP_PRODUCTS.map((product) => product.id)).toEqual([
      'first-light',
      'midday-pause',
      'slow-down',
      'daily-line-set',
      'daily-line-set-sieb',
    ]);
    expect(readFileSync('src/shop-config.ts', 'utf8')).toContain('shopMode: ShopMode = \'preview\'');
  });

  it('zeigt die drei QR-Zielseiten mit Zutaten, Zubereitung und ohne Zahlungsfelder', () => {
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
      expect(html, blend.id).toContain(blend.name);
      expect(html, blend.id).toContain('Zutaten je 100 g');
      expect(html, blend.id).toContain(blend.caffeineNote);
      expect(html, blend.id).toContain('In den Warenkorb');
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

  it('leitet die Vorschau-Kasse auf die Demo-Danke-Seite und lässt den Webhook aus', async () => {
    const checkout = await handleCheckout(new Request('http://127.0.0.1/api/checkout', { method: 'POST' }));
    expect(checkout.status).toBe(303);
    expect(checkout.headers.get('Location')).toBe('http://127.0.0.1/danke?demo=1');
    const webhook = handleStripeWebhook(new Request('http://127.0.0.1/api/stripe-webhook', { method: 'POST' }));
    expect(webhook.status).toBe(503);
    expect(await webhook.text()).toContain('Vorschaumodus');
  });
});
