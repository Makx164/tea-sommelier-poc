import { PRICE_LABEL, type ProductId } from './shop-config';

export type DayMark = 'morgen' | 'mittag' | 'abend';

export type DailyBlend = {
  id: Extract<ProductId, 'first-light' | 'midday-pause' | 'slow-down'>;
  name: string;
  path: string;
  tone: 'gelb' | 'gruen' | 'lila';
  mark: DayMark;
  brew: string;
  caffeine: string;
  caffeineNote: string;
  idea: string;
  portrait: string;
  ingredients: readonly { grams: string; name: string }[];
  image: {
    base: string;
    alt: string;
    width: number;
    height: number;
  };
};

export const DAILY_BLENDS: readonly DailyBlend[] = [
  {
    id: 'first-light',
    name: 'First Light',
    path: '/tee/first-light',
    tone: 'gelb',
    mark: 'morgen',
    brew: '2,5 g / 250 ml · 75–80 °C · 2–3 Min.',
    caffeine: 'Enthält Koffein',
    caffeineNote: 'First Light enthält Sencha und damit Koffein aus Grüntee.',
    idea: 'Ein frischer, grüner Start mit Zitrus und leichter Würze.',
    portrait:
      'Sencha bringt einen klaren, grünen Geschmack. Zitronengras und Zitronenschale legen Zitrus darüber, Orangenschale eine süßliche Schale. Thymian, Ingwer und Kardamom geben eine leichte Würze. Die Mischung ist für den Morgen gedacht.',
    ingredients: [
      { grams: '55 g', name: 'Sencha' },
      { grams: '25 g', name: 'Zitronengras' },
      { grams: '6 g', name: 'Thymian' },
      { grams: '5 g', name: 'Ingwer' },
      { grams: '4 g', name: 'Orangenschale' },
      { grams: '3 g', name: 'Kardamom (ohne Schale)' },
      { grams: '2 g', name: 'Zitronenschale' },
    ],
    image: {
      base: '/bilder/daily-line/first-light',
      alt: 'Sencha-Nadeln, Zitronengras, Ingwer, Zitrusschalen, Kardamom und Thymian auf gelbem Grund.',
      width: 1280,
      height: 960,
    },
  },
  {
    id: 'midday-pause',
    name: 'Midday Pause',
    path: '/tee/midday-pause',
    tone: 'gruen',
    mark: 'mittag',
    brew: '4 g / 250 ml · 100 °C · 8–10 Min. · abgedeckt',
    caffeine: 'Koffeinfrei',
    caffeineNote: 'Midday Pause ist ohne Koffein.',
    idea: 'Eine kühle, frische Pause nach dem Essen.',
    portrait:
      'Pfefferminze sorgt für ein frisches Mundgefühl. Kamille und Zitronenmelisse schmecken weich und kräuterig, Apfelstücke bringen eine milde Frucht. Die Mischung ist koffeinfrei und für die Pause nach dem Essen gedacht.',
    ingredients: [
      { grams: '40 g', name: 'Pfefferminze' },
      { grams: '25 g', name: 'Kamille' },
      { grams: '23 g', name: 'Zitronenmelisse' },
      { grams: '12 g', name: 'Apfelstücke' },
    ],
    image: {
      base: '/bilder/daily-line/midday-pause',
      alt: 'Pfefferminzblätter, Kamillenblüten, Zitronenmelisse und ein Apfelstück auf grünem Grund.',
      width: 1280,
      height: 975,
    },
  },
  {
    id: 'slow-down',
    name: 'Slow Down',
    path: '/tee/slow-down',
    tone: 'lila',
    mark: 'abend',
    brew: '4 g / 250 ml · 100 °C · 8–10 Min. · abgedeckt',
    caffeine: 'Koffeinfrei',
    caffeineNote: 'Slow Down ist ohne Koffein.',
    idea: 'Ein blumiges, weiches Abendritual.',
    portrait:
      'Kamille wird traditionell gern abends getrunken. Zitronenmelisse bleibt mild im Geschmack, Lavendel und Rosenblüten geben ein blumiges Aroma. Die Mischung ist koffeinfrei und als Abendritual gedacht.',
    ingredients: [
      { grams: '48 g', name: 'Kamille' },
      { grams: '38 g', name: 'Zitronenmelisse' },
      { grams: '9 g', name: 'Lavendel' },
      { grams: '5 g', name: 'Rosenblüten' },
    ],
    image: {
      base: '/bilder/daily-line/slow-down',
      alt: 'Lavendelzweige, Kamillenblüten, Zitronenmelisse und Rosenblütenblätter auf lila Grund.',
      width: 1280,
      height: 902,
    },
  },
];

export function blendBySlug(slug: string): DailyBlend | undefined {
  return DAILY_BLENDS.find((blend) => blend.id === slug);
}

export function dayMarkSvg(mark: DayMark): string {
  if (mark === 'morgen') {
    return `<svg class="daily-sun" viewBox="0 0 64 36" aria-hidden="true" focusable="false"><path d="M6 30h52" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M18 30a14 14 0 0 1 28 0" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M32 10v4M20 16l2.4 2.4M44 16l-2.4 2.4" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`;
  }
  if (mark === 'mittag') {
    return `<svg class="daily-sun" viewBox="0 0 64 36" aria-hidden="true" focusable="false"><path d="M6 30h52" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M14 30a18 18 0 0 1 36 0" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M32 6v5M16 14l3 3M48 14l-3 3M10 24h5M49 24h5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>`;
  }
  return `<svg class="daily-sun" viewBox="0 0 64 36" aria-hidden="true" focusable="false"><path d="M6 30h52" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/><path d="M20 30a12 12 0 0 1 22.5-5.2 9 9 0 1 0 1.2 10.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`;
}

export function dailyLockup(mark: DayMark): string {
  return `<p class="daily-lockup"><span>Daily</span>${dayMarkSvg(mark)}</p>`;
}

function picture(blend: DailyBlend, eager: boolean): string {
  const loading = eager ? 'eager' : 'lazy';
  const priority = eager ? ' fetchpriority="high"' : '';
  return `<picture>
              <source type="image/avif" srcset="${blend.image.base}-640.avif 640w, ${blend.image.base}-1280.avif 1280w" sizes="(min-width: 900px) 30vw, 92vw">
              <source type="image/webp" srcset="${blend.image.base}-640.webp 640w, ${blend.image.base}-1280.webp 1280w" sizes="(min-width: 900px) 30vw, 92vw">
              <img src="${blend.image.base}-1280.webp" alt="${blend.image.alt}" width="${blend.image.width}" height="${blend.image.height}" loading="${loading}" decoding="async"${priority}>
            </picture>`;
}

export function blendCardHtml(blend: DailyBlend): string {
  return `<article class="daily-card daily-card-${blend.tone}">
          <a class="daily-card-media" href="${blend.path}">
            ${picture(blend, false)}
          </a>
          <div class="daily-card-copy">
            ${dailyLockup(blend.mark)}
            <h3><a href="${blend.path}">${blend.name}</a></h3>
            <p class="daily-brew">${blend.brew}</p>
            <p>${blend.idea}</p>
            <p class="daily-price">${PRICE_LABEL}</p>
            <div class="daily-card-actions">
              <a class="daily-link" href="${blend.path}">Zur Sorte</a>
              <button type="button" class="daily-cart-btn" data-add-cart="${blend.id}">In den Warenkorb</button>
            </div>
          </div>
        </article>`;
}

export function homeDailyHtml(): string {
  const cards = DAILY_BLENDS.map((blend) => blendCardHtml(blend)).join('\n        ');
  return `<section class="hero daily-hero" aria-labelledby="hero-title">
      <div class="wrap daily-hero-inner">
        ${dailyLockup('mittag')}
        <h1 id="hero-title" class="daily-hero-title">Daily Line</h1>
        <p class="daily-hero-lead">Drei Tees für den Tag: First Light am Morgen, Midday Pause am Mittag, Slow Down am Abend.</p>
        <div class="daily-hero-actions">
          <a class="daily-cart-btn" href="#daily-sorten">Zu den Sorten</a>
          <a class="daily-link" href="#daily-set">Zum 3er-Set</a>
        </div>
      </div>
    </section>

    <section id="daily-sorten" class="daily-section" aria-labelledby="daily-sorten-titel">
      <div class="wrap">
        <h2 id="daily-sorten-titel" class="daily-section-title">Die drei Sorten</h2>
        <div class="daily-grid">
        ${cards}
        </div>
      </div>
    </section>

    <section id="daily-set" class="daily-section daily-set" aria-labelledby="daily-set-titel">
      <div class="wrap daily-set-inner">
        <div>
          <p class="daily-kicker">Daily Line</p>
          <h2 id="daily-set-titel" class="daily-section-title">Das 3er-Set</h2>
          <p>First Light, Midday Pause und Slow Down zusammen. Auf Wunsch mit Teesieb.</p>
          <p class="daily-price">${PRICE_LABEL}</p>
        </div>
        <div class="daily-set-actions">
          <button type="button" class="daily-cart-btn" data-add-cart="daily-line-set">3er-Set in den Warenkorb</button>
          <button type="button" class="daily-cart-btn daily-cart-btn-ghost" data-add-cart="daily-line-set-sieb">3er-Set mit Teesieb in den Warenkorb</button>
        </div>
      </div>
    </section>

    <section class="daily-section daily-routine" aria-labelledby="daily-routine-titel">
      <div class="wrap">
        <h2 id="daily-routine-titel" class="daily-section-title">So funktioniert die Routine</h2>
        <ol class="daily-routine-list">
          <li>
            ${dailyLockup('morgen')}
            <h3>Morgen</h3>
            <p>First Light: 2,5 g auf 250 ml, 75–80 °C, 2–3 Minuten. Sencha, Zitrus und leichte Würze.</p>
          </li>
          <li>
            ${dailyLockup('mittag')}
            <h3>Mittag</h3>
            <p>Midday Pause: 4 g auf 250 ml, kochendes Wasser, 8–10 Minuten abgedeckt. Minze, Kamille, Melisse und Apfel.</p>
          </li>
          <li>
            ${dailyLockup('abend')}
            <h3>Abend</h3>
            <p>Slow Down: 4 g auf 250 ml, kochendes Wasser, 8–10 Minuten abgedeckt. Kamille, Melisse, Lavendel und Rosenblüten.</p>
          </li>
        </ol>
      </div>
    </section>`;
}

export function blendPageMain(blend: DailyBlend): string {
  const rows = blend.ingredients
    .map((item) => `<li><span>${item.grams}</span> ${item.name}</li>`)
    .join('\n            ');
  return `<article class="daily-page daily-page-${blend.tone}">
      <div class="wrap daily-page-inner">
        ${dailyLockup(blend.mark)}
        <h1>${blend.name}</h1>
        <p class="daily-brew">${blend.brew}</p>
        <figure class="daily-page-figure">
          ${picture(blend, true)}
        </figure>
        <p class="daily-caffeine">${blend.caffeineNote}</p>
        <section aria-labelledby="zubereitung-titel">
          <h2 id="zubereitung-titel">Zubereitung</h2>
          <p>${blend.brew.replaceAll(' · ', ', ').replace(/\.$/, '')}.</p>
        </section>
        <section aria-labelledby="zutaten-titel">
          <h2 id="zutaten-titel">Zutaten je 100 g</h2>
          <ul class="daily-ingredients">
            ${rows}
          </ul>
        </section>
        <section aria-labelledby="idee-titel">
          <h2 id="idee-titel">Gedanke hinter der Mischung</h2>
          <p>${blend.idea}</p>
        </section>
        <section aria-labelledby="portraet-titel">
          <h2 id="portraet-titel">Kräuter- und Aromaporträt</h2>
          <p>${blend.portrait}</p>
        </section>
        <p class="daily-price">${PRICE_LABEL}</p>
        <p class="daily-preview-note">Vorschau: Der Preis folgt. Im Vorschaumodus wird nichts berechnet.</p>
        <button type="button" class="daily-cart-btn" data-add-cart="${blend.id}">In den Warenkorb</button>
      </div>
    </article>`;
}
