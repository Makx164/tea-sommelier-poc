import { accessoryPhotoMarkup } from './accessory-photos';
import accessoryData from './accessories.json';
export type Accessory = {
  slug: string;
  name: string;
  line: string;
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Ratgeber, wo einer zur Karte existiert. Ohne Eintrag bleibt der Kauf-Link. */
const GUIDE: Record<string, string> = {
  teesieb: '/blog/teesieb-oder-teekanne',
  teekanne: '/blog/welche-teekanne-kaufen',
  thermokanne: '/blog/thermoskanne-fuer-tee',
  wasserkocher: '/blog/wasserkocher-fuer-tee',
  bambusbesen: '/blog/matcha-starterset',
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

/** Große Bildkarten. Mit Ratgeber ist die ganze Karte der Link, sonst der Kauf-Button. */
export function accessoryCardsHtml(): string {
  const cards = ACCESSORIES.map((item) => {
    if (!SLUG.test(item.slug)) throw new Error(`Ungültiger Zubehör-Slug: ${item.slug}`);
    const photo = accessoryPhotoMarkup(item.slug, '(max-width: 700px) 92vw, (max-width: 1100px) 46vw, 30vw');
    const body = `<span class="gear-body"><span class="gear-name">${escapeHtml(item.name)}</span><span class="gear-line">${escapeHtml(item.line)}</span>`;
    const guide = GUIDE[item.slug];
    if (guide) {
      return `          <a class="gear-card" href="${escapeHtml(guide)}">${photo}${body}</span></a>`;
    }
    const buy = `<p class="tea-buy"><a class="tea-shop" href="/go/${escapeHtml(item.slug)}" target="_blank" rel="sponsored noopener" aria-describedby="affiliate-hinweis">Hier kaufen</a></p>`;
    return `          <article class="gear-card">${photo}<div class="gear-body"><span class="gear-name">${escapeHtml(item.name)}</span><span class="gear-line">${escapeHtml(item.line)}</span>${buy}</div></article>`;
  });
  return `<div class="gear-grid">\n${cards.join('\n')}\n        </div>`;
}
