import { describe, it, expect } from 'vitest';
import katex from 'katex';
import catalog from './catalog.json';
import { contentHash } from '../lib/content-hash.js';
import { L, setContent, localizeAlgorithm } from '../lib/content.js';
import { ALGORITHMS, initialInput } from '../algorithms/index.js';

const files = import.meta.glob('./*/*.json', { eager: true, import: 'default' });
const LANGS = ['es', 'de', 'fr', 'ru'];
const english = Object.assign({}, ...Object.values(catalog));

const holes = (s) => (s.match(/\{\d+\}/g) || []).sort().join(' ');
const tex = (s) => s.match(/\$[^$]+\$/g) || [];
const code = (s) => (s.match(/`[^`]+`/g) || []).sort().join(' ');

describe('content catalog', () => {
  it('keys match their text', () => {
    for (const [h, text] of Object.entries(english)) expect(contentHash(text)).toBe(h);
  });
});

describe.each(LANGS)('content in %s', (lang) => {
  const own = Object.fromEntries(Object.entries(files).filter(([p]) => p.startsWith(`./${lang}/`)));
  const dict = Object.assign({}, ...Object.values(own));

  it('has a file for every catalog file', () => {
    expect(Object.keys(own).map((p) => p.split('/')[2].replace('.json', '')).sort()).toEqual(Object.keys(catalog).sort());
  });

  it('translates every string, and nothing else', () => {
    for (const [file, entries] of Object.entries(catalog)) {
      const mine = own[`./${lang}/${file}.json`] || {};
      expect(Object.keys(entries).filter((h) => typeof mine[h] !== 'string' || !mine[h].trim()), `${lang}/${file}: missing`).toEqual([]);
      expect(Object.keys(mine).filter((h) => !(h in entries)), `${lang}/${file}: stale`).toEqual([]);
    }
  });

  it('keeps every placeholder, formula and code span', () => {
    for (const [h, text] of Object.entries(english)) {
      const tr = dict[h];
      if (tr == null) continue;
      expect(holes(tr), `${h}: ${tr}`).toBe(holes(text));
      expect(code(tr), `${h}: ${tr}`).toBe(code(text));
      const want = tex(text);
      const got = tex(tr);
      expect(got.length, `${h}: ${tr}`).toBe(want.length);
      // Formulas stay as they are, apart from words inside \text{…}.
      want.forEach((t, i) => {
        if (!t.includes('\\text')) expect(got.includes(t), `${h}: ${t} in ${tr}`).toBe(true);
      });
      for (const t of got) expect(() => katex.renderToString(t.slice(1, -1).replace(/\{\d+\}/g, '{1}'), { strict: 'error' }), `${h}: ${t}`).not.toThrow();
    }
  });

  it('runs every algorithm in this language', () => {
    setContent(catalog, dict);
    try {
      for (const a of ALGORITHMS) {
        const algo = localizeAlgorithm({ ...a, localized: false });
        const frames = algo.run(initialInput(algo));
        for (const f of frames) expect(f.note ?? '').not.toMatch(/\{\d+\}|undefined/);
        expect(algo.name).not.toBe('');
      }
      expect(L('Bubble sort')).toBe(dict[contentHash('Bubble sort')]);
    } finally {
      setContent({}, null);
    }
  });
});
