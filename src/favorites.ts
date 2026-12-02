const KEY = 'teelotse-merkliste';

const HEART = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 19.2s-6.2-3.9-6.2-8.1A3.4 3.4 0 0 1 12 8.2a3.4 3.4 0 0 1 6.2 2.9c0 4.2-6.2 8.1-6.2 8.1z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

export function favButtonHtml(id: string, name: string): string {
  return `<button type="button" class="fav-toggle" hidden data-tea="${escapeAttr(id)}" aria-pressed="false" aria-label="${escapeAttr(name)} merken">${HEART}</button>`;
}

export function initFavorites(): void {
  document.documentElement.classList.add('js');
  ensureMerklisteLink();
  bindFavorites(document);
  renderMerkliste();
  window.addEventListener('hashchange', renderMerkliste);
}

function escapeAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;');
}

function readIds(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.length > 0);
  } catch {
    return [];
  }
}

function writeIds(ids: string[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    /* Privater Modus kann den Speicher sperren. Die Seite bleibt nutzbar. */
  }
}

function toggle(id: string): void {
  const ids = readIds();
  const next = ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
  writeIds(next);
  syncButtons();
  renderMerkliste();
}

export function bindFavorites(root: ParentNode): void {
  for (const button of root.querySelectorAll<HTMLButtonElement>('.fav-toggle')) {
    button.hidden = false;
  }
  syncButtons();
  if (root !== document) return;
  if (document.documentElement.dataset.favBound === '1') return;
  document.documentElement.dataset.favBound = '1';
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLButtonElement>('.fav-toggle, .merkliste-remove');
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    const id = button.dataset.tea;
    if (id) toggle(id);
  });
}

function syncButtons(): void {
  const saved = new Set(readIds());
  for (const button of document.querySelectorAll<HTMLButtonElement>('.fav-toggle')) {
    const id = button.dataset.tea ?? '';
    const on = saved.has(id);
    const name = teaName(id);
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
    button.setAttribute('aria-label', on ? `${name} aus der Merkliste nehmen` : `${name} merken`);
  }
}

function teaName(id: string): string {
  const node = document.querySelector(`.tea-card[data-tea="${CSS.escape(id)}"] .tea-name`);
  return node?.textContent?.trim() || id;
}

function ensureMerklisteLink(): void {
  const group = document.querySelector('.nav-panel .nav-group:last-of-type');
  if (!group || group.querySelector('.merkliste-link')) return;
  const link = document.createElement('a');
  link.className = 'merkliste-link';
  link.href = '/entdecken#merkliste';
  link.textContent = 'Merkliste';
  group.append(link);
}

function renderMerkliste(): void {
  const panel = document.querySelector<HTMLElement>('#merkliste');
  if (!panel) return;
  const empty = panel.querySelector<HTMLElement>('.merkliste-empty');
  const list = panel.querySelector<HTMLElement>('.merkliste-list');
  if (!list) return;
  const ids = readIds();
  const open = ids.length > 0 || location.hash === '#merkliste';
  panel.hidden = !open;
  list.replaceChildren();
  if (empty) empty.hidden = ids.length > 0;
  for (const id of ids) {
    const card = document.createElement('article');
    card.className = 'merkliste-card';
    const link = document.createElement('a');
    link.href = `/entdecken#tee-${id}`;
    link.textContent = teaName(id);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'merkliste-remove';
    remove.dataset.tea = id;
    remove.textContent = 'Entfernen';
    card.append(link, remove);
    list.append(card);
  }
}
