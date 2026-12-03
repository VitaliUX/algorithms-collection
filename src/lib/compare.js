import { ALGORITHMS, BY_ID } from '../algorithms/index.js';
import { L, hasContent } from './content.js';

// Pairs worth putting side by side, each with the lesson it shows.
export const PRESETS = [
  { a: 'bubble-sort', b: 'merge-sort', why: 'n² against n log n on the same array' },
  { a: 'linear-search', b: 'binary-search', why: 'n against log n, once the data is sorted' },
  { a: 'binary-search', b: 'interpolation-search', why: 'log n against log log n on evenly spread keys' },
  { a: 'insertion-sort', b: 'quick-sort', why: 'when a simple sort keeps up, and when it does not' },
  { a: 'fibonacci-recursive', b: 'fibonacci-iterative', why: 'the same numbers, exponential against linear' },
  { a: 'naive-string-search', b: 'kmp', why: 'nm against n + m string matching' },
  { a: 'tsp-brute-force', b: 'held-karp', why: 'n! against n² 2ⁿ for the same tours' },
  { a: 'binary-search-tree', b: 'avl-tree', why: 'what balancing buys on sorted keys' },
  { a: 'matrix-multiplication', b: 'strassen', why: 'n³ against n^2.807 multiplications' },
  { a: 'dijkstra', b: 'a-star', why: 'searching everywhere against searching towards the goal' },
  { a: 'prim-mst', b: 'kruskal-mst', why: 'two greedy routes to the same tree' },
  { a: 'counting-sort', b: 'heap-sort', why: 'beating n log n by not comparing' },
  { a: 'quickselect', b: 'median-of-medians', why: 'a lucky pivot against a guaranteed one' },
  { a: 'kosaraju-scc', b: 'tarjan-scc', why: 'two searches against one' },
  { a: 'avl-tree', b: 'red-black-tree', why: 'strict balance against cheaper repairs' },
  { a: 'kmp', b: 'boyer-moore', why: 'reading every character against jumping ahead' },
  { a: 'longest-palindrome', b: 'manacher', why: 'n² against n by reusing mirrors' },
  { a: 'trial-division', b: 'sieve-of-eratosthenes', why: 'testing one number against listing them all' },
];

// Two algorithms can share an input when their editable fields match exactly.
export const sameInput = (a, b) => {
  const sig = (x) => (x.input.fields || []).map((f) => `${f.key}:${f.type}`).join('|');
  return sig(a) !== '' && sig(a) === sig(b);
};

export function partnersFor(algo, limit = 4) {
  const fromPresets = PRESETS.filter((p) => p.a === algo.id || p.b === algo.id).map((p) => ({ other: BY_ID[p.a === algo.id ? p.b : p.a], why: p.why }));
  const seen = new Set(fromPresets.map((p) => p.other.id));
  const sameCat = ALGORITHMS.filter((x) => x.id !== algo.id && x.category === algo.category && !seen.has(x.id) && x.cls !== algo.cls).map((other) => ({ other, why: hasContent() ? L('also {0}').replace('{0}', L(algo.category)) : `also ${algo.category.toLowerCase()}` }));
  return [...fromPresets, ...sameCat].slice(0, limit);
}

export const compareHref = (a, b) => `#/compare/${a}/${b}`;
