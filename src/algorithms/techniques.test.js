import { describe, it, expect } from 'vitest';
import katex from 'katex';
import { ALGORITHMS, TECHNIQUES } from './index.js';
import { TECH } from './techniques.js';

const KEYS = new Set(TECHNIQUES.map((t) => t.key));

describe('techniques', () => {
  it('every algorithm has at least one known technique', () => {
    for (const a of ALGORITHMS) {
      expect(a.techniques.length, a.id).toBeGreaterThan(0);
      for (const k of a.techniques) expect(KEYS.has(k), `${a.id}: ${k}`).toBe(true);
    }
  });
  it('no entry for an unknown algorithm', () => {
    const ids = new Set(ALGORITHMS.map((a) => a.id));
    for (const id of Object.keys(TECH)) expect(ids.has(id), id).toBe(true);
  });
  it('every technique has algorithms and valid TeX in its blurb', () => {
    for (const t of TECHNIQUES) {
      expect(t.items.length, t.key).toBeGreaterThan(0);
      for (const [, tex] of t.blurb.matchAll(/\$([^$]+)\$/g)) expect(() => katex.renderToString(tex, { strict: 'error', throwOnError: true })).not.toThrow();
    }
  });
});
