import { formatPriceCents, productById, type ProductId } from './shop-config';
import type { Occasion, Preferences } from './types';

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

/** Ordnet einer Finder-Auswahl die passende Daily-Line-Sorte zu; bei Koffeinfrei niemals First Light. */
export function dailyBlendForPreferences(prefs: Preferences): DailyBlend {
  const has = (occasion: Occasion): boolean => prefs.occasions.includes(occasion);
  let id: DailyBlend['id'];
  if (has('fokus') && prefs.caffeine !== 'nein') {
    id = 'first-light';
  } else if (has('nach_essen') || has('erfrischen')) {
    id = 'midday-pause';
  } else if (has('abend') || has('aufwaermen') || has('suesses')) {
    id = 'slow-down';
  } else {
    id = 'midday-pause';
  }
  return blendBySlug(id) ?? DAILY_BLENDS[1]!;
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
  const degrees = mark === 'morgen' ? 155 : mark === 'mittag' ? 90 : 25;
  const point = arcPoint(degrees);
  return `<svg class="daily-sun" viewBox="0 0 64 36" aria-hidden="true" focusable="false">${SUN_ARC}<circle cx="${point.x}" cy="${point.y}" r="3.4" fill="none" stroke="currentColor" stroke-width="1.25"/></svg>`;
}

export function dailyLockup(mark: DayMark): string {
  return `<p class="daily-lockup"><span>Daily</span>${dayMarkSvg(mark)}</p>`;
}

function picture(blend: DailyBlend, options: { eager: boolean; priority?: boolean; sizes: string }): string {
  const loading = options.eager ? 'eager' : 'lazy';
  const priority = options.priority ? ' fetchpriority="high"' : '';
  return `<picture>
              <source type="image/avif" srcset="${blend.image.base}-640.avif 800w, ${blend.image.base}-1280.avif 1600w" sizes="${options.sizes}">
              <source type="image/webp" srcset="${blend.image.base}-640.webp 800w, ${blend.image.base}-1280.webp 1600w" sizes="${options.sizes}">
              <img src="${blend.image.base}-1280.webp" alt="${blend.image.alt}" width="${blend.image.width}" height="${blend.image.height}" loading="${loading}" decoding="async"${priority}>
            </picture>`;
}

export function blendCardHtml(blend: DailyBlend, options: { eager?: boolean; priority?: boolean } = {}): string {
  return `<a class="daily-card daily-card-${blend.tone}" href="${blend.path}">
          <div class="daily-card-media">
            ${picture(blend, { eager: options.eager ?? true, priority: options.priority ?? false, sizes: '(min-width: 861px) 31vw, 92vw' })}
          </div>
          <div class="daily-card-copy">
            ${dailyLockup(blend.mark)}
            <span class="daily-card-title">${blend.name}</span>
          </div>
        </a>`;
}

function heroFrameSvg(compact = false): string {
  const left = compact ? 'M48 438 A352 352 0 0 1 304 118' : 'M48 438 A352 352 0 0 1 348 72';
  const dome = compact ? 'M304 118 A96 96 0 0 1 496 118' : 'M348 72 A52 52 0 0 1 452 72';
  const right = compact ? 'M496 118 A352 352 0 0 1 752 438' : 'M452 72 A352 352 0 0 1 752 438';
  const cls = compact ? 'daily-hero-arc daily-hero-arc-compact' : 'daily-hero-arc';
  return `<svg class="${cls}" viewBox="0 0 800 440" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
          <path d="${left}" fill="none" stroke="rgba(31, 60, 45, 0.16)" stroke-width="1"/>
          <path d="${dome}" fill="none" stroke="rgba(31, 60, 45, 0.16)" stroke-width="1"/>
          <path d="${right}" fill="none" stroke="rgba(31, 60, 45, 0.16)" stroke-width="1"/>
        </svg>`;
}

function heroMedallionHtml(): string {
  return `<div class="daily-hero-medallion" aria-hidden="true">
          <svg class="daily-sunrise" viewBox="0 0 36 18" focusable="false">
            <g fill="none" stroke="#4A5A4E" stroke-width="1.1" stroke-linecap="round">
              <path d="M4 14.2h28"/>
              <path d="M12 14.2a6 6 0 0 1 12 0"/>
              <path d="M18 6.6V4.8M13.6 7.6 12.6 6.3M22.4 7.6 23.4 6.3M9.6 10.4 8.2 9.6M26.4 10.4 27.8 9.6"/>
            </g>
          </svg>
          <span>DAILY</span>
        </div>`;
}

function routineBotanicalsSvg(): string {
  return `<svg class="routine-botanicals" viewBox="0 0 240 200" aria-hidden="true" focusable="false">
          <path d="M38 186c8-30 18-62 36-96 10-18 22-34 38-50" fill="none" stroke="#4F6F58" stroke-width="1.15" stroke-linecap="round"/>
          <path d="M70 108c-4-16-16-26-30-28 2 14 12 24 30 28Z" fill="#4F6F58" fill-opacity="0.8"/>
          <path d="M78 92c14-8 28-6 36 6-12 6-24 6-36-6Z" fill="#B65A3A" fill-opacity="0.74"/>
          <path d="M58 136c-14-8-28-6-36 6 12 4 24 4 36-6Z" fill="#4F6F58" fill-opacity="0.72"/>
          <path d="M96 62c6-16 18-26 32-28-2 14-12 24-32 28Z" fill="#4F6F58" fill-opacity="0.84"/>
          <path d="M86 78c-16-4-28 2-34 14 12 2 24-2 34-14Z" fill="#B65A3A" fill-opacity="0.68"/>
          <path d="M104 184c12-36 30-70 58-104 12-14 26-28 42-40" fill="none" stroke="#B65A3A" stroke-width="1.1" stroke-linecap="round"/>
          <path d="M154 92c16-10 32-10 42 0-12 8-28 10-42 0Z" fill="#B65A3A" fill-opacity="0.76"/>
          <path d="M140 118c-16-8-32-4-40 8 14 4 28 2 40-8Z" fill="#4F6F58" fill-opacity="0.78"/>
          <path d="M168 70c8-14 20-24 34-26-2 14-12 24-34 26Z" fill="#4F6F58" fill-opacity="0.8"/>
          <path d="M176 108c16-4 30 2 36 14-14 2-26-2-36-14Z" fill="#B65A3A" fill-opacity="0.7"/>
          <path d="M196 48c4-12 14-22 26-26 0 12-8 22-26 26Z" fill="#B65A3A" fill-opacity="0.72"/>
          <path d="M126 188c14-24 34-44 64-60" fill="none" stroke="#4F6F58" stroke-width="1.05" stroke-linecap="round"/>
          <path d="M176 136c14-8 28-6 36 4-12 6-24 8-36-4Z" fill="#4F6F58" fill-opacity="0.76"/>
          <path d="M158 154c-14-4-26 2-30 12 12 2 22-2 30-12Z" fill="#B65A3A" fill-opacity="0.66"/>
          <path d="M188 126c8-12 20-18 32-16-4 12-14 18-32 16Z" fill="#4F6F58" fill-opacity="0.82"/>
        </svg>`;
}

function routineMindmapSvg(): string {
  return `<svg class="routine-mindmap-web" viewBox="0 0 560 220" aria-hidden="true" focusable="false">
              <g fill="none" stroke="rgba(31, 60, 45, 0.2)" stroke-width="1.15" stroke-linecap="round">
                <path d="M260 95 C238 66 216 44 190 38"/>
                <path d="M300 95 C322 68 346 48 370 42"/>
                <path d="M240 110 L132 110"/>
                <path d="M320 110 L404 110"/>
                <path d="M262 125 C250 154 240 174 224 182"/>
                <path d="M298 125 C318 154 338 172 362 180"/>
              </g>
              <g>
                <circle cx="190" cy="38" r="6" fill="#E6EDE4" stroke="rgba(31, 60, 45, 0.16)" stroke-width="1"/>
                <circle cx="190" cy="38" r="3.2" fill="#E3C766"/>
                <circle cx="370" cy="42" r="5.5" fill="#E6EDE4" stroke="rgba(31, 60, 45, 0.16)" stroke-width="1"/>
                <circle cx="370" cy="42" r="2.9" fill="#B65A3A"/>
                <circle cx="132" cy="110" r="5.5" fill="#E6EDE4" stroke="rgba(31, 60, 45, 0.16)" stroke-width="1"/>
                <circle cx="132" cy="110" r="2.9" fill="#B65A3A"/>
                <circle cx="404" cy="110" r="6" fill="#E6EDE4" stroke="rgba(31, 60, 45, 0.16)" stroke-width="1"/>
                <circle cx="404" cy="110" r="3.2" fill="#86B37E"/>
                <circle cx="224" cy="182" r="6" fill="#E6EDE4" stroke="rgba(31, 60, 45, 0.16)" stroke-width="1"/>
                <circle cx="224" cy="182" r="3.2" fill="#AE8EC4"/>
                <circle cx="362" cy="180" r="5.5" fill="#E6EDE4" stroke="rgba(31, 60, 45, 0.16)" stroke-width="1"/>
                <circle cx="362" cy="180" r="2.9" fill="#4F6F58"/>
              </g>
            </svg>`;
}

export function homeDailyHtml(): string {
  const cards = DAILY_BLENDS.map((blend, index) => blendCardHtml(blend, { eager: true, priority: index === 0 })).join(
    '\n        ',
  );
  return `<section class="hero daily-hero" aria-labelledby="hero-title">
      <div class="daily-hero-stage">
        ${heroFrameSvg()}
        ${heroFrameSvg(true)}
        ${heroMedallionHtml()}
        <h1 id="hero-title" class="daily-hero-title">Dein Tee für morgens,<br>mittags und abends</h1>
        <p class="daily-hero-slogan">deine Routine leicht gemacht</p>
      </div>
    </section>

    <section id="daily-sorten" class="daily-section" aria-label="Die drei Sorten">
      <div class="wrap">
        <div class="daily-grid">
        ${cards}
        </div>
      </div>
    </section>

    <section class="daily-section daily-routine" aria-labelledby="daily-routine-titel">
      <div class="wrap">
        <div class="routine-stage">
          <div class="routine-lead">
            <h2 id="daily-routine-titel" class="routine-display">Routine</h2>
            ${routineBotanicalsSvg()}
          </div>
          <div class="routine-mindmap">
            ${routineMindmapSvg()}
            <ul class="routine-mindmap-list" aria-label="Merkmale der Routine">
              <li class="rm-node rm-sorten"><span>3 Sorten</span></li>
              <li class="rm-node rm-taeglich"><span>täglich</span></li>
              <li class="rm-node rm-mixen"><span>kein Mixen</span></li>
              <li class="rm-node rm-hub"><span>feste Routine</span></li>
              <li class="rm-node rm-aufwand"><span>kleiner Aufwand</span></li>
              <li class="rm-node rm-softdrink"><span>Softdrink-Alternative</span></li>
              <li class="rm-node rm-ungesuesst"><span>ungesüßt</span></li>
            </ul>
          </div>
        </div>
        <ol class="daily-routine-list">
          <li>
            <h3>Morgens</h3>
            <p>Mit sanftem Grüntee-Koffein statt der nächsten Tasse Kaffee.</p>
          </li>
          <li>
            <h3>Mittags</h3>
            <p>Minzige Pause nach dem Essen – klar und frisch für den Nachmittag.</p>
          </li>
          <li>
            <h3>Abends</h3>
            <p>Sanft blumig mit Lavendel – koffeinfrei in dein ruhiges Abendritual.</p>
          </li>
        </ol>
      </div>
    </section>`;
}

export function sunriseSvg(): string {
  return `<svg class="daily-sunrise" viewBox="0 0 36 18" aria-hidden="true" focusable="false">
            <g fill="none" stroke="#4A5A4E" stroke-width="1.1" stroke-linecap="round">
              <path d="M4 14.2h28"/>
              <path d="M12 14.2a6 6 0 0 1 12 0"/>
              <path d="M18 6.6V4.8M13.6 7.6 12.6 6.3M22.4 7.6 23.4 6.3M9.6 10.4 8.2 9.6M26.4 10.4 27.8 9.6"/>
            </g>
          </svg>`;
}

export function blendPageMain(blend: DailyBlend): string {
  const rows = blend.ingredients
    .map((item) => `<li><span>${item.grams}</span> ${item.name}</li>`)
    .join('\n              ');
  const others = DAILY_BLENDS.filter((item) => item.id !== blend.id)
    .map((item) => blendCardHtml(item, { eager: false }))
    .join('\n          ');
  const product = productById(blend.id);
  const price = formatPriceCents(product?.priceCents ?? null);
  const priceMarkup = price ? `\n          <p class="daily-price">${price}</p>` : '';
  return `<article class="daily-page daily-page-${blend.tone}">
      <div class="wrap">
        <a class="daily-back" href="/">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span>Zurück</span>
        </a>
      </div>
      <div class="wrap daily-page-hero">
        <figure class="daily-page-figure">
          ${picture(blend, { eager: true, priority: true, sizes: '(min-width: 960px) 48vw, 92vw' })}
        </figure>
        <div class="daily-page-copy">
          ${dailyLockup(blend.mark)}
          <h1>${blend.name}</h1>
          <p class="daily-brew">${blend.brew}</p>
          <p class="daily-caffeine">${blend.caffeineNote}</p>${priceMarkup}
          <div class="daily-cart-actions">
            <button type="button" class="daily-cart-btn" data-add-cart="${blend.id}">In den Warenkorb</button>
            <a class="daily-go-cart" href="/warenkorb" data-go-cart hidden>Zum Warenkorb</a>
            <p class="visually-hidden" role="status" aria-live="polite" data-cart-status></p>
          </div>
        </div>
      </div>
      <div class="wrap daily-page-details">
        <section class="daily-detail-card" aria-labelledby="zutaten-titel">
          <h2 id="zutaten-titel">Zutaten je 100 g</h2>
          <ul class="daily-ingredients">
              ${rows}
          </ul>
        </section>
        <div class="daily-detail-stack">
          <section class="daily-detail-card" aria-labelledby="idee-titel">
            <h2 id="idee-titel">Gedanke hinter der Mischung</h2>
            <p>${blend.idea}</p>
          </section>
          <section class="daily-detail-card" aria-labelledby="portraet-titel">
            <h2 id="portraet-titel">Kräuter- und Aromaporträt</h2>
            <p>${blend.portrait}</p>
          </section>
        </div>
      </div>
      <section class="wrap daily-more" aria-labelledby="weitere-sorten-titel">
        <h2 id="weitere-sorten-titel" class="daily-more-title">Weitere Sorten der Daily Line</h2>
        <div class="daily-more-grid">
          ${others}
        </div>
      </section>
    </article>`;
}
