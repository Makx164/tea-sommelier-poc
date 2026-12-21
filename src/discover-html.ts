import { DISCOVER_LISTS, teasForList } from './collections';
import { MOMENT_LINE } from './tea-copy';
import { teaPhotoMarkup } from './tea-photos';
import { caffeineFact, preparationFact } from './types';

/** Ohne JavaScript sichtbar. Mit JavaScript klappt der Rest zu. */
const VISIBLE_COUNT = 3;

const ICON_CHEVRON =
  '<svg class="card-icon card-chevron" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.25 6.25 8 10l3.75-3.75"/></svg>';

const ICON_EXTERNAL =
  '<svg class="card-icon card-arrow-ext" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11 11 5"/><path d="M6.25 5H11v4.75"/></svg>';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/** Zutatenzeile nur bei echtem Eintrag. Leere Felder bleiben unsichtbar. */
export function ingredientFactHtml(ingredients: string | undefined): string {
  const value = ingredients?.trim();
  if (!value) return '';
  return `<div><dt>Zutaten</dt><dd>${escapeHtml(value)}</dd></div>`;
}

function teaCardHtml(
  teaId: string,
  name: string,
  type: string,
  line: string,
  preparation: string,
  caffeine: string,
  ingredients: string | undefined,
  noteId: string,
  anchor: boolean,
): string {
  const ingredient = ingredientFactHtml(ingredients);
  const ingredientBlock = ingredient ? `\n                <div class="tea-ingredients">${ingredient}</div>` : '';
  const moreId = `mehr-${noteId}-${teaId}`;
  const idAttr = anchor ? ` id="tee-${escapeHtml(teaId)}"` : '';
  return `<article class="tea-card"${idAttr} data-tea="${escapeHtml(teaId)}" data-type="${escapeHtml(type)}">
            ${teaPhotoMarkup({ id: teaId })}
            <div class="tea-body">
              <div class="tea-copy">
                <p class="tea-kind">${escapeHtml(type)}</p>
                <h3 class="tea-heading"><span class="tea-name">${escapeHtml(name)}</span></h3>
                <p class="tea-line">${escapeHtml(line)}</p>
              </div>
              <div class="tea-more" id="${escapeHtml(moreId)}">
                <div class="tea-more-inner">
                  <p class="tea-prep"><span>Zubereitung</span> ${escapeHtml(preparation)}</p>
                  <p class="tea-caffeine">${escapeHtml(caffeine)}</p>${ingredientBlock}
                </div>
              </div>
              <div class="card-actions">
                <button type="button" class="tea-toggle" aria-expanded="false" aria-controls="${escapeHtml(moreId)}"><span>Zubereitung</span>${ICON_CHEVRON}</button>
                <a class="card-action-shop" href="/go/${escapeHtml(teaId)}" target="_blank" rel="sponsored noopener" aria-describedby="affiliate-hinweis" aria-label="Zum Shop: ${escapeHtml(name)}"><span>Zum Shop</span>${ICON_EXTERNAL}</a>
              </div>
            </div>
          </article>`;
}

/** Karten stehen im HTML, damit sie ohne JavaScript sichtbar sind. */
export function discoverListsHtml(): string {
  const anchored = new Set<string>();
  return DISCOVER_LISTS.map((list) => {
    const noteId = `werbung-${list.id}`;
    const cards = teasForList(list).map(({ tea }) => {
      const line = MOMENT_LINE[tea.id];
      if (!line) throw new Error(`Satz fehlt: ${tea.id}`);
      const anchor = !anchored.has(tea.id);
      anchored.add(tea.id);
      return teaCardHtml(
        tea.id,
        tea.name,
        tea.type,
        line,
        preparationFact(tea),
        caffeineFact(tea.caffeine),
        tea.ingredients,
        noteId,
        anchor,
      );
    });
    const visible = cards.slice(0, VISIBLE_COUNT).join('\n');
    const extra = cards.slice(VISIBLE_COUNT);
    const restId = `rest-${list.id}`;
    const rest =
      extra.length === 0
        ? ''
        : `<div class="discover-rest" id="${restId}">
          <div class="discover-grid">
            ${extra.join('\n')}
          </div>
        </div>
        <button type="button" class="discover-toggle" aria-expanded="true" aria-controls="${restId}" hidden>Mehr anzeigen · ${extra.length}</button>`;
    return `<section class="discover-list" aria-labelledby="liste-${list.id}" data-list="${list.id}">
          <h3 id="liste-${list.id}">${escapeHtml(list.title)}</h3>
          <div class="discover-grid">
            ${visible}
          </div>
          ${rest}
        </section>`;
  }).join('\n');
}
