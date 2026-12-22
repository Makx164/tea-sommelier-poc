import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DISCOVER_LISTS, MIN_LIST_WEIGHT, teasForList } from './collections';
import { MOMENT_LINE } from './tea-copy';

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

  it('hält Ergebnisse im Finder sauber ohne Werbehinweis, ohne Merkliste und ohne Schwangerschafts-Hinweis', () => {
    const html = readFileSync('index.html', 'utf8');
    const ergebnis = html.slice(html.indexOf('id="ergebnis"'), html.indexOf('<!-- /section:finden -->'));
    expect(ergebnis.match(/data-action="zurueck"/g)).toHaveLength(1);
    expect(ergebnis.match(/data-action="neu"/g)).toHaveLength(1);
    expect(ergebnis).not.toContain('data-care-note');
    expect(ergebnis).not.toContain('Schwangerschaft');
    expect(ergebnis).not.toContain('id="bildnachweis"');
    expect(ergebnis).not.toContain('Bildnachweis');
    expect(ergebnis.indexOf('id="ergebnis-liste"')).toBeLessThan(ergebnis.indexOf('data-action="zurueck"'));
    expect(html).not.toContain('>Werbung</p>');
    expect(html).not.toContain('class="affiliate-note"');
    expect(html).not.toContain('class="ad-tag"');
    expect(html).not.toContain('class="fav-toggle"');
    expect(html).not.toContain('Merkliste');
    expect(html).not.toContain('tea-visual');
    expect(html).not.toContain('liegt nicht vor');
  });
});
