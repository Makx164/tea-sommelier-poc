import './analytics';
import './header';
import { dailyBlendForPreferences, type DailyBlend } from './daily-line';
import { initMixer } from './mixer-ui';
import { MOMENT_LINE } from './tea-copy';
import { teaPhotoMarkup } from './tea-photos';
import { contradictionHints, recommend } from './recommender';
import {
  CAFFEINE_CHOICES,
  CAFFEINE_CHOICE_LABEL,
  OCCASIONS,
  OCCASION_LABEL,
  TASTES,
  TASTE_LABEL,
  caffeineFact,
  capitalizeDe,
  joinDe,
  preparationFact,
  type CaffeineChoice,
  type Preferences,
  type Recommendation,
  type Tea,
} from './types';

const COUNT_TEXT = ['', 'Ein Tee liegt vorn.', 'Zwei Tees passen gut.', 'Drei Tees zur Auswahl.'];

function required<T extends Element>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`Element fehlt: ${selector}`);
  return node;
}

initTeaCards();
initMixer();

const finderForm = document.querySelector<HTMLFormElement>('#finder');
if (finderForm) mountFinder(finderForm);

function mountFinder(finder: HTMLFormElement): void {
  const occasionField = required<HTMLFieldSetElement>('#anlass');
  const tasteField = required<HTMLFieldSetElement>('#geschmack');
  const caffeineField = required<HTMLFieldSetElement>('#koffein');
  const formError = required<HTMLParagraphElement>('#form-error');
  const auswahl = required<HTMLElement>('#auswahl');
  const ergebnis = required<HTMLElement>('#ergebnis');
  const ergebnisTitel = required<HTMLHeadingElement>('#ergebnis-titel');
  const ergebnisLead = required<HTMLParagraphElement>('#ergebnis-lead');
  const ergebnisHinweis = required<HTMLParagraphElement>('#ergebnis-hinweis');
  const ergebnisListe = required<HTMLElement>('#ergebnis-liste');
  const ergebnisDaily = finder.closest('#finden')?.querySelector<HTMLElement>('#ergebnis-daily') ?? null;
  const submitButton = required<HTMLButtonElement>('#finder button[type="submit"]');
  const progressFill = required<HTMLElement>('#progress-fill');
  const progressText = required<HTMLElement>('#progress-text');

  const stepNodes = {
    moment: required<HTMLElement>('[data-step="moment"]'),
    taste: required<HTMLElement>('[data-step="taste"]'),
    caffeine: required<HTMLElement>('[data-step="caffeine"]'),
  };

  let tasteSkipped = false;
  let caffeineTouched = false;

  finder.addEventListener('submit', (event) => {
    event.preventDefault();
    const prefs = readPreferences();
    if (!prefs) return;
    if (prefs.tastes.length === 0) tasteSkipped = true;
    updateProgress();
    showResults(recommend(prefs), prefs);
  });

  finder.addEventListener('change', (event) => {
    formError.hidden = true;
    occasionField.setAttribute('aria-invalid', 'false');
    if (event.target instanceof HTMLElement && caffeineField.contains(event.target)) {
      caffeineTouched = true;
      if (checkedValues('taste', TASTES).length === 0) tasteSkipped = true;
    }
    updateProgress();
  });

  caffeineField.addEventListener('focusin', () => {
    caffeineTouched = true;
    if (checkedValues('taste', TASTES).length === 0) tasteSkipped = true;
    updateProgress();
  });

  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-action="zurueck"]')) {
    button.addEventListener('click', () => showForm(occasionField));
  }

  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-action="neu"]')) {
    button.addEventListener('click', () => {
      finder.reset();
      tasteSkipped = false;
      caffeineTouched = false;
      for (const field of [occasionField, tasteField, caffeineField]) {
        field.setAttribute('aria-invalid', 'false');
      }
      formError.hidden = true;
      updateProgress();
      showForm(occasionField);
    });
  }

  updateProgress();

  function showForm(focusTarget: HTMLElement): void {
    ergebnis.hidden = true;
    ergebnis.classList.remove('is-in');
    auswahl.hidden = false;
    focusTarget.focus();
    scrollTo(auswahl);
  }

  function checkedValue(group: string): string | undefined {
    return finder.querySelector<HTMLInputElement>(`input[data-group="${group}"]:checked`)?.value;
  }

  function checkedValues<T extends string>(group: string, allowed: readonly T[]): T[] {
    return [...finder.querySelectorAll<HTMLInputElement>(`input[data-group="${group}"]:checked`)]
      .map((input) => input.value)
      .filter((value): value is T => (allowed as readonly string[]).includes(value));
  }

  function readPreferences(): Preferences | null {
    const occasions = checkedValues('occasion', OCCASIONS);
    const tastes = checkedValues('taste', TASTES);
    const caffeineValue = checkedValue('caffeine');
    const caffeine = (CAFFEINE_CHOICES as readonly string[]).includes(caffeineValue ?? '')
      ? (caffeineValue as CaffeineChoice)
      : 'egal';

    occasionField.setAttribute('aria-invalid', occasions.length ? 'false' : 'true');
    tasteField.setAttribute('aria-invalid', 'false');
    caffeineField.setAttribute('aria-invalid', 'false');

    if (!occasions.length) {
      formError.textContent = 'Bitte wähle mindestens einen Moment.';
      formError.hidden = false;
      occasionField.focus();
      return null;
    }

    formError.hidden = true;
    return { occasions, tastes, caffeine };
  }

  function updateProgress(): void {
    const momentCount = checkedValues('occasion', OCCASIONS).length;
    const momentDone = momentCount > 0;
    if (!momentDone) {
      tasteSkipped = false;
      caffeineTouched = false;
    }
    const tasteChosen = checkedValues('taste', TASTES).length > 0;
    const tasteDone = momentDone && (tasteChosen || tasteSkipped);
    const current = !momentDone ? 'moment' : !tasteDone ? 'taste' : 'caffeine';
    const stateOf = (step: 'moment' | 'taste' | 'caffeine'): string => {
      if (step === 'moment') return momentDone ? 'done' : 'current';
      if (step === 'taste') {
        if (!momentDone) return 'idle';
        return tasteDone ? 'done' : 'current';
      }
      if (!momentDone) return 'idle';
      if (caffeineTouched) return 'done';
      return tasteDone ? 'current' : 'ready';
    };
    progressFill.style.width = !momentDone ? '33%' : !tasteDone ? '66%' : '100%';
    for (const key of ['moment', 'taste', 'caffeine'] as const) {
      const node = stepNodes[key];
      node.dataset.state = stateOf(key);
      if (key === current) node.setAttribute('aria-current', 'step');
      else node.removeAttribute('aria-current');
    }
    const labels = { moment: 'Moment', taste: 'Geschmack', caffeine: 'Koffein' };
    const index = current === 'moment' ? 1 : current === 'taste' ? 2 : 3;
    progressText.textContent = `Schritt ${index} von 3: ${labels[current]}`;
    submitButton.setAttribute('aria-disabled', momentDone ? 'false' : 'true');
    setFold(tasteField, momentDone);
    setFold(caffeineField, momentDone);
  }

  function setFold(field: HTMLFieldSetElement, open: boolean): void {
    field.closest('.step-fold')?.classList.toggle('is-open', open);
    field.inert = !open;
    if (open) field.removeAttribute('aria-hidden');
    else field.setAttribute('aria-hidden', 'true');
  }

  function showResults(items: Recommendation[], prefs: Preferences): void {
    const momentText = joinDe(prefs.occasions.map((occasion) => OCCASION_LABEL[occasion]));
    const tasteText = prefs.tastes.length
      ? ` Geschmack: ${joinDe(prefs.tastes.map((taste) => capitalizeDe(TASTE_LABEL[taste])))}.`
      : '';
    const count = items.length ? (COUNT_TEXT[items.length] ?? '') : 'Dazu liegt kein Tee im Satz.';
    ergebnisLead.textContent = `${count} Moment: ${momentText}.${tasteText} ${capitalizeDe(CAFFEINE_CHOICE_LABEL[prefs.caffeine])}.`;
    const hints = contradictionHints(prefs);
    ergebnisHinweis.textContent = hints.join(' ');
    ergebnisHinweis.hidden = hints.length === 0;
    ergebnisListe.dataset.count = String(items.length);
    ergebnisListe.replaceChildren(...items.map((item) => renderCard(item)));
    bindTeaCards(ergebnisListe);
    if (ergebnisDaily) {
      const blend = dailyBlendForPreferences(prefs);
      ergebnisDaily.dataset.tone = blend.tone;
      ergebnisDaily.replaceChildren(renderDailyBridge(blend));
      ergebnisDaily.hidden = false;
    }
    auswahl.hidden = true;
    ergebnis.hidden = false;
    ergebnis.classList.add('is-in');
    ergebnisTitel.focus({ preventScroll: true });
    scrollTo(ergebnis.closest<HTMLElement>('#finden') ?? ergebnis);
  }
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function cardIcon(kind: 'chevron' | 'external' | 'arrow'): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute(
    'class',
    kind === 'chevron' ? 'card-icon card-chevron' : kind === 'arrow' ? 'card-icon card-arrow' : 'card-icon card-arrow-ext',
  );
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', '14');
  svg.setAttribute('height', '14');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const paths =
    kind === 'chevron'
      ? ['M4.25 6.25 8 10l3.75-3.75']
      : kind === 'arrow'
        ? ['M3.5 8h9', 'M8.75 4.25 12.5 8l-3.75 3.75']
        : ['M5 11 11 5', 'M6.25 5H11v4.75'];
  for (const d of paths) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

function renderDailyBridge(blend: DailyBlend): HTMLElement {
  const inner = document.createElement('div');
  inner.className = 'daily-bridge-inner';

  const copy = document.createElement('div');
  copy.className = 'daily-bridge-copy';

  const kicker = document.createElement('p');
  kicker.className = 'daily-bridge-kicker';
  const labelWrap = document.createElement('span');
  labelWrap.className = 'daily-bridge-label';
  const dot = document.createElement('span');
  dot.className = 'daily-bridge-dot';
  dot.setAttribute('aria-hidden', 'true');
  labelWrap.append(dot, document.createTextNode('Passend aus unserer Daily Line'));
  const meta = document.createElement('span');
  meta.className = 'daily-bridge-meta';
  meta.textContent = blend.caffeine;
  kicker.append(labelWrap, meta);

  const title = document.createElement('h3');
  title.className = 'daily-bridge-title';
  title.textContent = blend.name;

  const line = document.createElement('p');
  line.className = 'daily-bridge-line';
  line.textContent = blend.idea;

  copy.append(kicker, title, line);

  const link = document.createElement('a');
  link.className = 'daily-bridge-link';
  link.href = blend.path;
  const label = document.createElement('span');
  label.textContent = 'Zur Sorte';
  link.append(label, cardIcon('arrow'));

  inner.append(copy, link);
  return inner;
}

function renderCard(item: Recommendation): HTMLElement {
  const { tea } = item;
  const card = document.createElement('article');
  card.className = 'tea-card';
  card.dataset.type = tea.type;
  card.dataset.tea = tea.id;

  const body = document.createElement('div');
  body.className = 'tea-body';

  const copy = document.createElement('div');
  copy.className = 'tea-copy';
  const kind = document.createElement('p');
  kind.className = 'tea-kind';
  kind.textContent = tea.type;
  const heading = document.createElement('h3');
  heading.className = 'tea-heading';
  const name = document.createElement('span');
  name.className = 'tea-name';
  name.textContent = tea.name;
  heading.append(name);
  const line = document.createElement('p');
  line.className = 'tea-line';
  line.textContent = MOMENT_LINE[tea.id] ?? tea.summary;
  copy.append(kind, heading, line);

  const moreId = `mehr-ergebnis-${tea.id}`;
  const more = document.createElement('div');
  more.className = 'tea-more';
  more.id = moreId;
  const inner = document.createElement('div');
  inner.className = 'tea-more-inner';
  inner.append(prepLine(tea), caffeineLine(tea));
  const ingredients = tea.ingredients?.trim();
  if (ingredients) inner.append(ingredientLine(ingredients));
  more.append(inner);

  const actions = document.createElement('div');
  actions.className = 'card-actions';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tea-toggle';
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', moreId);
  const toggleLabel = document.createElement('span');
  toggleLabel.textContent = 'Zubereitung';
  button.append(toggleLabel, cardIcon('chevron'));
  actions.append(button, renderBuyLink(tea));

  body.append(copy, more, actions);
  card.append(teaPhotoElement(tea), body);
  return card;
}

function prepLine(tea: Tea): HTMLElement {
  const line = document.createElement('p');
  line.className = 'tea-prep';
  const label = document.createElement('span');
  label.textContent = 'Zubereitung';
  line.append(label, document.createTextNode(` ${preparationFact(tea)}`));
  return line;
}

function caffeineLine(tea: Tea): HTMLElement {
  const line = document.createElement('p');
  line.className = 'tea-caffeine';
  line.textContent = caffeineFact(tea.caffeine);
  return line;
}

function ingredientLine(ingredients: string): HTMLElement {
  const line = document.createElement('p');
  line.className = 'tea-ingredients';
  const label = document.createElement('span');
  label.textContent = 'Zutaten';
  line.append(label, document.createTextNode(` ${ingredients}`));
  return line;
}

function initTeaCards(): void {
  bindTeaCards(document);
}

function teaPhotoElement(tea: Tea): HTMLElement {
  const holder = document.createElement('div');
  holder.innerHTML = teaPhotoMarkup(tea);
  const node = holder.firstElementChild;
  if (!(node instanceof HTMLElement)) throw new Error('Foto fehlt');
  return node;
}

function bindTeaCards(root: ParentNode): void {
  for (const card of root.querySelectorAll<HTMLElement>('.tea-card')) {
    const button = card.querySelector<HTMLButtonElement>('.tea-toggle');
    if (!button || card.dataset.bound === '1') continue;
    card.dataset.bound = '1';
    button.addEventListener('click', () => {
      const open = card.classList.contains('is-open');
      if (open) {
        closeTeaCard(card);
        return;
      }
      for (const other of document.querySelectorAll<HTMLElement>('.tea-card.is-open')) {
        if (other !== card) closeTeaCard(other);
      }
      openTeaCard(card);
    });
  }
}

function openTeaCard(card: HTMLElement): void {
  card.classList.add('is-open');
  card.querySelector('.tea-toggle')?.setAttribute('aria-expanded', 'true');
}

function closeTeaCard(card: HTMLElement): void {
  if (card.contains(document.activeElement) && document.activeElement !== card.querySelector('.tea-toggle')) {
    card.querySelector<HTMLButtonElement>('.tea-toggle')?.focus();
  }
  card.classList.remove('is-open');
  card.querySelector('.tea-toggle')?.setAttribute('aria-expanded', 'false');
}

function renderBuyLink(tea: Tea): HTMLAnchorElement {
  const link = document.createElement('a');
  link.className = 'card-action-shop';
  link.href = `/go/${tea.id}`;
  const label = document.createElement('span');
  label.textContent = 'Zum Shop';
  link.append(label, cardIcon('external'));
  link.setAttribute('target', '_blank');
  link.setAttribute('rel', 'sponsored noopener');
  link.setAttribute('aria-label', `Zum Shop: ${tea.name}`);
  link.setAttribute('aria-describedby', 'affiliate-hinweis');
  return link;
}

function scrollTo(node: HTMLElement): void {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  node.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}
