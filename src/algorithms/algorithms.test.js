import { describe, it, expect } from 'vitest';
import { ALGORITHMS, initialInput } from './index.js';
import { CLASS_BY_KEY } from '../lib/complexity.js';
import katex from 'katex';

const VIEW_TYPES = new Set(['bars', 'grid', 'graph', 'plane', 'hanoi']);
const tex = (s) => katex.renderToString(s, { throwOnError: true });
const inlineMath = (text) => [...text.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);

const checkFrames = (algo, frames) => {
  expect(frames.length).toBeGreaterThan(0);
  for (const f of frames) {
    expect(f.views.length).toBeGreaterThan(0);
    for (const v of f.views) expect(VIEW_TYPES.has(v.type), `${algo.id}: view type ${v.type}`).toBe(true);
    if (f.line) {
      for (const name of [f.line].flat()) expect(algo.parsed.markers[name], `${algo.id}: marker ${name}`).toBeTruthy();
    }
  }
};

describe('registry', () => {
  it('has unique ids and known classes', () => {
    const ids = ALGORITHMS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const a of ALGORITHMS) expect(CLASS_BY_KEY[a.cls], a.id).toBeTruthy();
  });
});

describe.each(ALGORITHMS.map((a) => [a.id, a]))('%s', (_, algo) => {
  it('renders all of its math', () => {
    for (const f of algo.formulas) {
      tex(f.tex);
      inlineMath(f.label).forEach(tex);
    }
    Object.values(algo.complexity).forEach(tex);
    algo.description.flatMap(inlineMath).forEach(tex);
  });

  it('strips markers from the Python source', () => {
    expect(algo.parsed.code).not.toMatch(/#@/);
    expect(Object.keys(algo.parsed.markers).length).toBeGreaterThan(0);
  });

  it('runs on its default input', () => {
    checkFrames(algo, algo.run(initialInput(algo)));
  });

  it('runs on generated input', () => {
    if (!algo.input.generate) return;
    for (let i = 0; i < 5; i++) checkFrames(algo, algo.run({ ...initialInput(algo), ...algo.input.generate() }));
  });
});

const lastBars = (frames) => frames[frames.length - 1].views.find((v) => v.type === 'bars' || v.type === 'grid');
const sortedCheck = (id) => {
  const algo = ALGORITHMS.find((a) => a.id === id);
  for (let i = 0; i < 10; i++) {
    const input = algo.input.generate();
    const out = lastBars(algo.run(input));
    const vals = out.type === 'bars' ? out.values : out.rows[0];
    expect(vals).toEqual([...input.a].sort((x, y) => x - y));
  }
};

describe('sorting results', () => {
  ['bubble-sort', 'selection-sort', 'insertion-sort', 'shell-sort', 'merge-sort', 'quick-sort', 'heap-sort', 'counting-sort', 'radix-sort', 'bucket-sort', 'bogosort'].forEach((id) =>
    it(id, () => sortedCheck(id)),
  );
});

describe('specific results', () => {
  const run = (id, input) => {
    const algo = ALGORITHMS.find((a) => a.id === id);
    return algo.run({ ...initialInput(algo), ...input });
  };
  const lastNote = (frames) => frames[frames.length - 1].note;

  it('gcd', () => expect(lastNote(run('euclid-gcd', { a: 1071, b: 462 }))).toMatch(/GCD is 21/));
  it('fast power', () => expect(lastNote(run('fast-power', { base: 3, exp: 13 }))).toMatch(/= 1594323/));
  it('kadane', () => expect(lastNote(run('kadane', { a: [-2, 1, -3, 4, -1, 2, 1, -5, 4] }))).toMatch(/sum is 6/));
  it('lcs', () => expect(lastNote(run('longest-common-subsequence', { x: 'ABCBDAB', y: 'BDCABA' }))).toMatch(/length 4/));
  it('edit distance', () => expect(lastNote(run('edit-distance', { x: 'KITTEN', y: 'SITTING' }))).toMatch(/is 3\./));
  it('knapsack', () => expect(lastNote(run('knapsack-01', { w: [1, 3, 4, 5], v: [1, 4, 5, 7], W: 7 }))).toMatch(/is 9\./));
  it('coin change', () => expect(lastNote(run('coin-change', { coins: [1, 3, 4], amount: 6 }))).toMatch(/2 coins/));
  it('matrix chain', () => expect(lastNote(run('matrix-chain', { dims: [30, 35, 15, 5, 10, 20, 25] }))).toMatch(/15125/));
  it('kmp', () => expect(lastNote(run('kmp', { text: 'ABABDABACDABABCABAB', pattern: 'ABABCABAB' }))).toMatch(/Matches at 10/));
  it('rabin-karp', () => expect(lastNote(run('rabin-karp', { text: 'AABAACAADAABAABA', pattern: 'AABA' }))).toMatch(/0, 9, 12/));
  it('naive', () => expect(lastNote(run('naive-string-search', { text: 'AABAACAADAABAABA', pattern: 'AABA' }))).toMatch(/0, 9, 12/));
  it('palindrome', () => expect(lastNote(run('longest-palindrome', { s: 'FORGEEKSSKEEGFOR' }))).toMatch(/"GEEKSSKEEG"/));
  it('lis', () => expect(lastNote(run('longest-increasing-subsequence', { a: [10, 9, 2, 5, 3, 7, 101, 18] }))).toMatch(/length 4/));
  it('hanoi', () => expect(lastNote(run('tower-of-hanoi', { n: 5 }))).toMatch(/31 = 2\^5/));
  it('n-queens', () => expect(lastNote(run('n-queens', { n: 8 }))).toMatch(/Solved/));
  it('sudoku few', () => expect(lastNote(run('sudoku-backtracking', { puzzle: 'few' }))).toMatch(/Solved/));
  it('sudoku more', () => expect(lastNote(run('sudoku-backtracking', { puzzle: 'more' }))).toMatch(/Solved/));
  it('colouring with 2 fails', () => expect(lastNote(run('graph-coloring', { m: 2 }))).toMatch(/cannot/));
  it('colouring with 3 works', () => expect(lastNote(run('graph-coloring', { m: 3 }))).toMatch(/proper 3/));
  it('trial division', () => expect(lastNote(run('trial-division', { n: 667 }))).toMatch(/23 × 29/));
  it('sieve', () => expect(lastNote(run('sieve-of-eratosthenes', { n: 100 }))).toMatch(/25 primes/));
  it('floyd cycle', () => expect(lastNote(run('floyd-cycle-detection', { tail: 3, cyc: 6 }))).toMatch(/μ = 3/));
  it('bellman-ford', () => expect(lastNote(run('bellman-ford', {}))).toMatch(/no negative cycle/));
});
