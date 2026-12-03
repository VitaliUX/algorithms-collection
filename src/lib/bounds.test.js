import { describe, it, expect } from 'vitest';
import katex from 'katex';
import { ALGORITHMS } from '../algorithms/index.js';
import { CLASSES } from './complexity.js';
import { bounds } from './bounds.js';

const KEYS = new Set(CLASSES.map((c) => c.key));
const f = (k) => CLASSES.find((c) => c.key === k)?.f;

describe('bounds over all inputs', () => {
  for (const a of ALGORITHMS) {
    it(a.id, () => {
      const b = bounds(a);
      expect(b.lower, 'needs a lower bound (Θ best case or LOWER entry)').toBeTruthy();
      expect(() => katex.renderToString(b.tex, { strict: 'error', throwOnError: true })).not.toThrow();
      for (const k of [b.low, b.high].filter(Boolean)) expect(KEYS.has(k)).toBe(true);
      // The lower curve never ends above the upper one.
      if (f(b.low) && f(b.high)) expect(f(b.low)(16)).toBeLessThanOrEqual(f(b.high)(16) + 1e-9);
    });
  }
});
