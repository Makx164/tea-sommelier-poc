import { blendBySlug, blendPageMain, DAILY_BLENDS } from './daily-line';
import { applyBrandHtml } from './brand-html';
import { pageUrl, renderHead, sliceMarked } from './site-html';

export const CART_LINK = `<a class="cart-link" href="/warenkorb" data-cart-link aria-label="Warenkorb, 0 Artikel">Warenkorb <span class="cart-count" data-cart-count>0</span></a>`;

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function shopDocument(options: {
  sourceHtml: string;
  title: string;
  description: string;
  path: string;
  main: string;
  styleHref: string;
  scriptHref: string;
  robots?: string;
  bodyClass?: string;
}): string {
  const header = sliceMarked(options.sourceHtml, 'chrome:header');
  const footer = sliceMarked(options.sourceHtml, 'chrome:footer');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: options.title,
    description: options.description,
    url: pageUrl(options.path),
    inLanguage: 'de',
  };
  return applyBrandHtml(`<!DOCTYPE html>
<html lang="de">
<head>
${renderHead({
  title: options.title,
  description: options.description,
  path: options.path,
  styleHref: options.styleHref,
  jsonLd,
  robots: options.robots,
})}
</head>
<body${options.bodyClass ? ` class="${escapeHtml(options.bodyClass)}"` : ''}>
  <a class="skip" href="#inhalt">Zum Inhalt</a>
  ${header}
  <main id="inhalt" class="page">
    ${options.main}
  </main>
  ${footer}
  <script type="module" src="${escapeHtml(options.scriptHref)}"></script>
</body>
</html>
`);
}

export function renderBlendDocument(options: {
  sourceHtml: string;
  slug: string;
  styleHref: string;
  scriptHref: string;
}): string | null {
  const blend = blendBySlug(options.slug);
  if (!blend) return null;
  return shopDocument({
    sourceHtml: options.sourceHtml,
    title: `${blend.name} – Daily Line – Teelotse`,
    description: `${blend.name}: ${blend.idea} ${blend.brew} ${blend.caffeine}.`,
    path: blend.path,
    main: blendPageMain(blend),
    styleHref: options.styleHref,
    scriptHref: options.scriptHref,
    bodyClass: `daily-body daily-body-${blend.tone}`,
  });
}

export function renderCartDocument(options: {
  sourceHtml: string;
  styleHref: string;
  scriptHref: string;
}): string {
  return shopDocument({
    sourceHtml: options.sourceHtml,
    title: 'Warenkorb – Teelotse',
    description: 'Warenkorb der Daily Line.',
    path: '/warenkorb',
    robots: 'noindex, follow',
    styleHref: options.styleHref,
    scriptHref: options.scriptHref,
    bodyClass: 'shop-body',
    main: `<section class="cart-page" data-cart-page aria-labelledby="cart-title">
      <div class="wrap cart-wrap">
        <p class="cart-kicker">Daily Line</p>
        <h1 id="cart-title">Warenkorb</h1>
        <div class="cart-empty" data-cart-empty>
          <p class="cart-empty-title">Dein Warenkorb ist leer.</p>
          <a class="daily-cart-btn" href="/#daily-sorten">Zu den Sorten</a>
        </div>
        <ul class="cart-list" data-cart-list></ul>
        <div class="cart-summary" data-cart-summary hidden>
          <p data-cart-sum>0 Artikel</p>
        </div>
        <form method="post" action="/api/checkout" data-cart-checkout hidden>
          <input type="hidden" name="items" data-cart-items value="[]">
          <button type="submit" class="daily-cart-btn">Zur Kasse</button>
        </form>
        <noscript>
          <p>Die Sorten stehen auf der Startseite.</p>
        </noscript>
      </div>
    </section>`,
  });
}

export function renderThanksDocument(options: {
  sourceHtml: string;
  styleHref: string;
  scriptHref: string;
}): string {
  return shopDocument({
    sourceHtml: options.sourceHtml,
    title: 'Danke – Teelotse',
    description: 'Bestätigung der Daily Line.',
    path: '/danke',
    robots: 'noindex, follow',
    styleHref: options.styleHref,
    scriptHref: options.scriptHref,
    bodyClass: 'shop-body',
    main: `<section class="thanks-page" aria-labelledby="thanks-title">
      <div class="wrap cart-wrap">
        <p class="cart-kicker">Daily Line</p>
        <h1 id="thanks-title">Danke</h1>
        <p class="thanks-lead">Deine Auswahl ist angekommen.</p>
        <a class="daily-cart-btn" href="/#daily-sorten">Zu den Sorten</a>
        <div data-demo-thanks hidden></div>
        <div data-plain-thanks hidden></div>
      </div>
    </section>`,
  });
}

export function blendPaths(): string[] {
  return DAILY_BLENDS.map((blend) => blend.path);
}
