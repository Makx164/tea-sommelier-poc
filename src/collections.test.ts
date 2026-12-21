import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DISCOVER_LISTS, MIN_LIST_WEIGHT, teasForList } from './collections';
import { teas } from './recommender';
import { discoverListsHtml, ingredientFactHtml } from './discover-html';
import { MOMENT_LINE } from './tea-copy';
import { caffeineFact } from './types';

const EFFECT_CLAIMS = [
  /hilft bei/i,
  /belebend/i,
  /heilung/i,
  /\bheilt\b/i,
  /heilmittel/i,
  /wirkung/i,
  /\bwirkt\b/i,
  /symptom/i,
  /erkält/i,
  /schnupfen/i,
  /medizin/i,
  /krankheit/i,
  /fördert/i,
  /unbedenklich/i,
  /sicher für/i,
  /wehen/i,
  /für schwangere/i,
  /schwangere kaufen/i,
];

describe('Entdecken', () => {
  it('nennt die sechs Listen nach Anlass, ohne Gruppen und ohne Schwangerschaft', () => {
    expect(DISCOVER_LISTS.map((list) => list.title)).toEqual([
      'Für den fokussierten Start',
      'Für den Feierabend',
      'Nach dem Essen',
      'Für kalte Tage',
      'Beliebt nach dem Training',
      'Etwas Süßes',
    ]);
    const titles = DISCOVER_LISTS.map((list) => list.title).join(' ');
    expect(titles).not.toMatch(/Schwanger|Sportler|Gestresst|Einsteiger/i);
  });

  it('nimmt nur Tees mit Moment-Gewicht ab 2 und sortiert danach', () => {
    for (const list of DISCOVER_LISTS) {
      const entries = teasForList(list);
      expect(entries.length, list.id).toBeGreaterThan(0);
      for (let index = 1; index < entries.length; index += 1) {
        const prev = entries[index - 1]!;
        const next = entries[index]!;
        expect(next.weight).toBeLessThanOrEqual(prev.weight);
        expect(next.weight).toBeGreaterThanOrEqual(MIN_LIST_WEIGHT);
      }
      if (list.occasion === 'erfrischen') {
        expect(entries.map((entry) => entry.tea.id)).not.toContain('rooibos');
      }
      for (const entry of entries) {
        expect(entry.tea.occasions[list.occasion]).toBeGreaterThanOrEqual(MIN_LIST_WEIGHT);
        expect(MOMENT_LINE[entry.tea.id], entry.tea.id).toBeTruthy();
        const prose = `${list.title} ${MOMENT_LINE[entry.tea.id]}`;
        for (const pattern of EFFECT_CLAIMS) {
          expect(prose, String(pattern)).not.toMatch(pattern);
        }
      }
    }
  });

  it('steht fertig im HTML, mit /go/-Link und ohne Werbehinweis in der Liste', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain(discoverListsHtml());
    for (const list of DISCOVER_LISTS) {
      expect(html).toContain(list.title);
      for (const entry of teasForList(list)) {
        expect(html).toContain(`href="/go/${entry.tea.id}"`);
        expect(html).toContain(caffeineFact(entry.tea.caffeine));
        expect(html).toContain(`${entry.tea.temperature}, ${entry.tea.steepTime}`);
      }
    }
    expect(html).toContain('rel="sponsored noopener"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('aria-describedby="affiliate-hinweis"');
    expect(html).not.toContain('>Werbung</p>');
    expect(html).not.toContain('class="affiliate-note"');
    expect(html).not.toContain('class="ad-tag"');
    expect(html).toContain('class="card-action-shop"');
    expect(html).toContain('<span>Zum Shop</span>');
    expect(html).not.toContain('>Hier kaufen</a>');
    expect(html).not.toContain('class="fav-toggle"');
    expect(html).not.toContain('Merkliste');
    expect(html).not.toContain('tea-visual');
    expect(html).not.toContain('liegt nicht vor');
    expect(html).toContain('class="tea-kind"');
    const lists = discoverListsHtml();
    for (const tea of teas) {
      expect(lists.match(new RegExp(`id="tee-${tea.id}"`, 'g'))?.length).toBe(1);
    }
  });

  it('lässt die Zutatenzeile weg, solange das Feld leer ist', () => {
    expect(ingredientFactHtml(undefined)).toBe('');
    expect(ingredientFactHtml('   ')).toBe('');
    expect(ingredientFactHtml('Apfel, Zimt')).toBe('<div><dt>Zutaten</dt><dd>Apfel, Zimt</dd></div>');
    expect(discoverListsHtml()).not.toContain('<dt>Zutaten</dt>');
  });

  it('zeigt ohne JavaScript alle Karten und den Einklapp-Button nur versteckt', () => {
    const html = discoverListsHtml();
    for (const list of DISCOVER_LISTS) {
      const entries = teasForList(list);
      const start = html.indexOf(`data-list="${list.id}"`);
      const next = html.indexOf('data-list="', start + 1);
      const block = html.slice(start, next === -1 ? html.length : next);
      expect(block).toContain('class="tea-kind"');
      if (entries.length <= 3) {
        expect(block).not.toContain('discover-rest');
        expect(block).not.toContain('discover-toggle');
        continue;
      }
      const extra = entries.length - 3;
      expect(block).toContain(`id="rest-${list.id}"`);
      expect(block).toContain(`aria-controls="rest-${list.id}"`);
      expect(block).toContain('aria-expanded="true"');
      expect(block).toContain('hidden');
      expect(block).toContain(`Mehr anzeigen · ${extra}`);
      const restAt = block.indexOf(`id="rest-${list.id}"`);
      for (const entry of entries.slice(3)) {
        expect(block.indexOf(`data-tea="${entry.tea.id}"`)).toBeGreaterThan(restAt);
      }
      for (const entry of entries.slice(0, 3)) {
        expect(block.indexOf(`data-tea="${entry.tea.id}"`)).toBeLessThan(restAt);
      }
    }
  });

  it('legt Zurück und Neue Auswahl unter die Ergebnisliste, ohne Schwangerschafts-Hinweis', () => {
    const html = readFileSync('index.html', 'utf8');
    const ergebnis = html.slice(html.indexOf('id="ergebnis"'), html.indexOf('id="entdecken"'));
    expect(ergebnis.match(/data-action="zurueck"/g)).toHaveLength(1);
    expect(ergebnis.match(/data-action="neu"/g)).toHaveLength(1);
    expect(ergebnis).not.toContain('data-care-note');
    expect(ergebnis).not.toContain('Schwangerschaft');
    expect(ergebnis.indexOf('id="ergebnis-liste"')).toBeLessThan(ergebnis.indexOf('data-action="zurueck"'));
  });
});
