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
      width: 1600,
      height: 1200,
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
      width: 1600,
      height: 1218,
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
      width: 1600,
      height: 1130,
    },
  },
];

export function blendBySlug(slug: string): DailyBlend | undefined {
  return DAILY_BLENDS.find((blend) => blend.id === slug);
}

const SUN_ARC = `<path d="M6 30h52" fill="none" stroke="currentColor" stroke-width="1.15" stroke-linecap="round"/><path d="M12 30a20 20 0 0 1 40 0" fill="none" stroke="currentColor" stroke-width="1.25"/>`;

/** Halbkreis: Mittelpunkt (32, 30), Radius 20. 0° rechts, 90° Scheitel, 180° links. */
function arcPoint(degrees: number): { x: string; y: string } {
  const radians = (degrees * Math.PI) / 180;
  return {
    x: (32 + 20 * Math.cos(radians)).toFixed(2),
    y: (30 - 20 * Math.sin(radians)).toFixed(2),
  };
}

export function dayMarkSvg(mark: DayMark): string {
  if (mark === 'morgen') {
    const point = arcPoint(155);
    return `<svg class="daily-sun" viewBox="0 0 64 36" aria-hidden="true" focusable="false">${SUN_ARC}<circle cx="${point.x}" cy="${point.y}" r="3.4" fill="none" stroke="currentColor" stroke-width="1.25"/></svg>`;
  }
  if (mark === 'mittag') {
    const point = arcPoint(90);
    return `<svg class="daily-sun" viewBox="0 0 64 36" aria-hidden="true" focusable="false">${SUN_ARC}<circle cx="${point.x}" cy="${point.y}" r="3.4" fill="none" stroke="currentColor" stroke-width="1.25"/></svg>`;
  }
  const point = arcPoint(25);
  return `<svg class="daily-sun" viewBox="0 0 64 36" aria-hidden="true" focusable="false">${SUN_ARC}<path d="${crescentPath(Number(point.x), Number(point.y))}" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round"/></svg>`;
}

/** Mondsichel, deren äußerer Kreis auf dem Bogenpunkt zentriert ist und nach links öffnet. */
function crescentPath(cx: number, cy: number): string {
  const outer = 3.4;
  const inner = 2.65;
  const offset = 1.35;
  const along = (outer * outer - inner * inner + offset * offset) / (2 * offset);
  const rise = Math.sqrt(outer * outer - along * along);
  const x = (cx + along).toFixed(2);
  const top = (cy - rise).toFixed(2);
  const bottom = (cy + rise).toFixed(2);
  return `M${x} ${bottom}A${outer} ${outer} 0 1 1 ${x} ${top}A${inner} ${inner} 0 0 0 ${x} ${bottom}Z`;
}

export function dailyLockup(mark: DayMark): string {
  return `<p class="daily-lockup"><span>Daily</span>${dayMarkSvg(mark)}</p>`;
}

function picture(blend: DailyBlend, eager: boolean): string {
  const loading = eager ? 'eager' : 'lazy';
  const priority = eager ? ' fetchpriority="high"' : '';
  return `<picture>
              <source type="image/avif" srcset="${blend.image.base}-640.avif 800w, ${blend.image.base}-1280.avif 1600w" sizes="(min-width: 960px) 42vw, 92vw">
              <source type="image/webp" srcset="${blend.image.base}-640.webp 800w, ${blend.image.base}-1280.webp 1600w" sizes="(min-width: 960px) 42vw, 92vw">
              <img src="${blend.image.base}-1280.webp" alt="${blend.image.alt}" width="${blend.image.width}" height="${blend.image.height}" loading="${loading}" decoding="async"${priority}>
            </picture>`;
}

export function blendCardHtml(blend: DailyBlend): string {
  return `<a class="daily-card daily-card-${blend.tone}" href="${blend.path}">
          <div class="daily-card-media">
            ${picture(blend, false)}
          </div>
          <div class="daily-card-copy">
            ${dailyLockup(blend.mark)}
            <span class="daily-card-title">${blend.name}</span>
            <span class="daily-price">${PRICE_LABEL}</span>
          </div>
        </a>`;
}

export function homeDailyHtml(): string {
  const cards = DAILY_BLENDS.map((blend) => blendCardHtml(blend)).join('\n        ');
  return `<section class="hero daily-hero" aria-labelledby="hero-title">
      <div class="wrap daily-hero-inner">
        ${dailyLockup('mittag')}
        <h1 id="hero-title" class="daily-hero-title">First Light, Midday Pause &amp; Slow Down</h1>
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

    <section class="daily-section daily-routine" aria-labelledby="daily-routine-titel">
      <div class="wrap">
        <h2 id="daily-routine-titel" class="daily-section-title">So funktioniert die Routine</h2>
        <ol class="daily-routine-list">
          <li>
            ${dailyLockup('morgen')}
            <h3>Morgens</h3>
            <p>Klarer Start in den Tag – mit sanftem Grüntee-Koffein statt der nächsten Tasse Kaffee.</p>
          </li>
          <li>
            ${dailyLockup('mittag')}
            <h3>Mittags</h3>
            <p>Leichte, minzige Pause nach dem Essen – klar, frisch und koffeinfrei für den Nachmittag.</p>
          </li>
          <li>
            ${dailyLockup('abend')}
            <h3>Abends</h3>
            <p>Ruhiges Ausklingen am Abend – sanft, blumig mit Lavendel und koffeinfrei für dein Abendritual.</p>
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
      <div class="wrap daily-page-hero">
        <figure class="daily-page-figure">
          ${picture(blend, true)}
        </figure>
        <div class="daily-page-copy">
          ${dailyLockup(blend.mark)}
          <h1>${blend.name}</h1>
          <p class="daily-brew">${blend.brew}</p>
          <p class="daily-caffeine">${blend.caffeineNote}</p>
          <p class="daily-price">${PRICE_LABEL}</p>
          <p class="daily-preview-note">Vorschau: Der Preis folgt. Im Vorschaumodus wird nichts berechnet.</p>
          <button type="button" class="daily-cart-btn" data-add-cart="${blend.id}">In den Warenkorb</button>
        </div>
      </div>
      <div class="wrap daily-page-inner">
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
      </div>
    </article>`;
}
