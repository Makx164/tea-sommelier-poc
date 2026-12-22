import { accessoryPhotoMarkup } from './accessory-photos';
import accessoryData from './accessories.json';
export type Accessory = {
  slug: string;
  name: string;
  line: string;
  shopLink?: boolean;
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const ICON_ARROW =
  '<svg class="card-icon card-arrow" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8h9"/><path d="M8.75 4.25 12.5 8l-3.75 3.75"/></svg>';

const ICON_EXTERNAL =
  '<svg class="card-icon card-arrow-ext" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11 11 5"/><path d="M6.25 5H11v4.75"/></svg>';

/** Ratgeber, wo einer zur Karte existiert. Ohne Kauf-Link steht ein kompakter Hinweis. */
const GUIDE: Record<string, string> = {
  teesieb: '/blog/teesieb-oder-teekanne',
  teekanne: '/blog/welche-teekanne-kaufen',
  wasserkocher: '/blog/wasserkocher-fuer-tee',
  waage: '/blog/tee-richtig-aufgiessen',
  portionierungsloeffel: '/blog/loser-tee-vorteile',
};

export const ACCESSORIES: readonly Accessory[] = accessoryData;

export const ACCESSORY_SLUGS: readonly string[] = ACCESSORIES.map((item) => item.slug);

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/** Große Bildkarten mit ruhiger Editorial-Aktionsleiste für Ratgeber und Shop. */
export function accessoryCardsHtml(): string {
  const cards = ACCESSORIES.map((item) => {
    if (!SLUG.test(item.slug)) throw new Error(`Ungültiger Zubehör-Slug: ${item.slug}`);
    const photo = accessoryPhotoMarkup(item.slug, '(max-width: 700px) 92vw, (max-width: 1100px) 46vw, 30vw');
    const name = escapeHtml(item.name);
    const guide = GUIDE[item.slug];
    const title = guide
      ? `<a class="gear-name" href="${escapeHtml(guide)}">${name}</a>`
      : `<span class="gear-name">${name}</span>`;
    const guideAction = guide
      ? `<a class="card-action-guide" href="${escapeHtml(guide)}"><span>Ratgeber</span>${ICON_ARROW}</a>`
      : '';
    const shopAction =
      item.shopLink === false
        ? '<span class="card-action-note">Edelstahl oder Holz · 2–3 g</span>'
        : `<a class="card-action-shop" href="/go/${escapeHtml(item.slug)}" target="_blank" rel="sponsored noopener" aria-describedby="affiliate-hinweis" aria-label="Zum Shop: ${name}"><span>Zum Shop</span>${ICON_EXTERNAL}</a>`;
    return `          <article class="gear-card">${photo}<div class="gear-body">${title}<span class="gear-line">${escapeHtml(item.line)}</span><div class="card-actions">${guideAction}${shopAction}</div></div></article>`;
  });
  return `<div class="gear-grid">\n${cards.join('\n')}\n        </div>`;
}
