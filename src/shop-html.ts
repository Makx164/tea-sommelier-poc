import { blendBySlug, blendPageMain, DAILY_BLENDS, sunriseSvg } from './daily-line';
import { applyBrandHtml } from './brand-html';
import { pageUrl, renderHead, SITE, sliceMarked, type ShareImage } from './site-html';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function markCartCurrent(header: string): string {
  return header.replace('href="/warenkorb"', 'href="/warenkorb" aria-current="page"');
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
  image?: ShareImage;
  jsonLd?: unknown;
}): string {
  const rawHeader = sliceMarked(options.sourceHtml, 'chrome:header');
  const header = options.path === '/warenkorb' ? markCartCurrent(rawHeader) : rawHeader;
  const footer = sliceMarked(options.sourceHtml, 'chrome:footer');
  const jsonLd = options.jsonLd ?? {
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
  ...(options.image ? { image: options.image } : {}),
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
  const title = `${blend.name} – Daily Line – Teelotse`;
  const description = `${blend.name}: ${blend.idea} ${blend.brew} ${blend.caffeine}.`;
  const image: ShareImage = {
    url: `${SITE}${blend.image.base}-1280.webp`,
    alt: blend.image.alt,
    width: blend.image.width,
    height: blend.image.height,
  };
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        name: title,
        description,
        url: pageUrl(blend.path),
        inLanguage: 'de',
        isPartOf: { '@type': 'WebSite', name: 'Teelotse', url: `${SITE}/` },
        primaryImageOfPage: image.url,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Teelotse', item: pageUrl('/') },
          { '@type': 'ListItem', position: 2, name: blend.name, item: pageUrl(blend.path) },
        ],
      },
    ],
  };
  return shopDocument({
    sourceHtml: options.sourceHtml,
    title,
    description,
    path: blend.path,
    main: blendPageMain(blend),
    styleHref: options.styleHref,
    scriptHref: options.scriptHref,
    bodyClass: `daily-body daily-body-${blend.tone}`,
    image,
    jsonLd,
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
        <div class="cart-footer" data-cart-footer hidden>
          <div class="cart-summary" data-cart-summary>
            <a class="cart-continue" href="/#daily-sorten">Weiter stöbern</a>
            <p data-cart-sum>0 Artikel</p>
          </div>
          <div class="cart-totals" data-cart-totals hidden></div>
          <p class="cart-error" data-cart-error role="alert" hidden></p>
          <form method="post" action="/api/checkout" data-cart-checkout>
            <input type="hidden" name="items" data-cart-items value="[]">
            <button type="submit" class="daily-cart-btn">Zur Kasse</button>
          </form>
        </div>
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
      <div class="wrap thanks-wrap">
        <div class="thanks-mark" aria-hidden="true">${sunriseSvg()}</div>
        <p class="cart-kicker">Daily Line</p>
        <h1 id="thanks-title">Danke</h1>
        <p class="thanks-lead" data-thanks-lead>Deine Auswahl ist angekommen.</p>
        <div class="thanks-order" data-order-summary hidden></div>
        <div class="thanks-actions">
          <a class="daily-cart-btn" href="/#daily-sorten">Zu den Sorten</a>
          <a class="cart-continue" href="/finden">Zum Teefinder</a>
        </div>
        <div data-demo-thanks hidden></div>
        <div data-plain-thanks hidden></div>
      </div>
    </section>`,
  });
}

export function blendPaths(): string[] {
  return DAILY_BLENDS.map((blend) => blend.path);
}
