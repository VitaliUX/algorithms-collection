import { describe, it, expect } from 'vitest';
import katex from 'katex';
import { ALGORITHMS, initialInput } from './index.js';
import { runStats } from './calcs.js';

const check = (algo, input) => {
  const rows = algo.calc(input, runStats(algo.run(input)));
  expect(rows.length).toBeGreaterThan(0);
  for (const r of rows) {
    expect(r.label).not.toMatch(/undefined|NaN/);
    expect(r.tex).not.toMatch(/undefined|NaN/);
    katex.renderToString(r.tex, { throwOnError: true });
  }
};

describe.each(ALGORITHMS.map((a) => [a.id, a]))('%s', (_, algo) => {
  it('has worked calculations for its inputs', () => {
    expect(typeof algo.calc).toBe('function');
    check(algo, initialInput(algo));
    if (algo.input.generate) for (let i = 0; i < 4; i++) check(algo, { ...initialInput(algo), ...algo.input.generate() });
  });
});
