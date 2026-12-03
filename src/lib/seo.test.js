import { describe, expect, it } from 'vitest';
import { ALGORITHMS } from '../algorithms/index.js';
import { algoJsonLd, algoMeta, richToText, siteJsonLd, texToText } from './seo.js';

describe('seo', () => {
  it('gives every algorithm a unique title and a snippet-length description', () => {
    const titles = new Set();
    for (const a of ALGORITHMS) {
      const m = algoMeta(a);
      expect(titles.has(m.title), m.title).toBe(false);
      titles.add(m.title);
      expect(m.description.length, a.id).toBeLessThanOrEqual(160);
      expect(m.description.length, a.id).toBeGreaterThan(60);
      expect(m.path).toBe(`a/${a.id}/`);
    }
  });

  it('reads every formula and description as plain text without TeX commands', () => {
    for (const a of ALGORITHMS) {
      const texts = [...a.formulas.map((f) => texToText(f.tex)), ...a.description.map(richToText), texToText(a.complexity.worst)];
      for (const t of texts) expect(t, a.id).not.toMatch(/\\|\b(frac|tfrac|quad|cdot|underbrace|mathrm|operatorname)\b/);
    }
  });

  it('builds structured data that survives JSON', () => {
    const url = 'https://example.com/';
    expect(JSON.parse(JSON.stringify(siteJsonLd(ALGORITHMS, url)))[1].itemListElement).toHaveLength(ALGORITHMS.length);
    for (const a of ALGORITHMS) expect(algoJsonLd(a, `${url}a/${a.id}/`, url)).toHaveLength(2);
  });
});
