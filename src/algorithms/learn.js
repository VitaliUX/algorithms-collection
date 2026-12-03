// Teaching extras keyed by algorithm id: how to scale the input for measured
// growth, a Python call for the runner, quiz questions and per-line costs.
import { range } from '../lib/trace.js';
import { rand, randInts, shuffle, uniqueSorted, seededPoints } from './util.js';
import { sampleGraph, DAG, BF, FW, MAZE } from './graphs.js';
import { LADDER_EDGES, SCC_G, FLOW_EDGES, HUNGARIAN_DEFAULT } from './graphs2.js';
import { SEGMENTS } from './geometry.js';
import { VC_G } from './approx.js';
import { MATCH_EDGES } from './lp.js';
import { PUZZLES } from './backtracking.js';

// ---------- Python literals ----------
export const py = (v) => {
  if (v == null) return 'None';
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (typeof v === 'number') return v === Infinity ? "float('inf')" : String(v);
  if (typeof v === 'bigint') return String(v);
  if (typeof v === 'string') return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  if (Array.isArray(v)) return `[${v.map(py).join(', ')}]`;
  return `{${Object.entries(v).map(([k, x]) => `${py(k)}: ${py(x)}`).join(', ')}}`;
};
const tup = (a) => (a.length === 1 ? `(${py(a[0])},)` : `(${a.map((x) => (Array.isArray(x) ? tup(x) : py(x))).join(', ')})`);
const tuples = (list) => `[${list.map(tup).join(', ')}]`;
const adjacency = (g, weighted = false) => {
  const adj = Object.fromEntries(g.nodes.map((n) => [n.id, []]));
  g.edges.forEach(({ u, v, w }) => {
    adj[u].push(weighted ? [v, w] : v);
    if (!g.directed) adj[v].push(weighted ? [u, w] : u);
  });
  Object.values(adj).forEach((l) => l.sort((a, b) => String(weighted ? a[0] : a).localeCompare(String(weighted ? b[0] : b))));
  return `{${Object.entries(adj).map(([k, l]) => `${py(k)}: ${weighted ? tuples(l) : py(l)}`).join(', ')}}`;
};
const randomPoints = (n) => range(n).map(() => [rand(6, 94), rand(6, 58)]);
const sortedUnique = (n) => uniqueSorted(n, 1, n * 8);

// ---------- Random inputs of size n ----------
const circle = (n) => range(n).map((i) => ({ id: `v${i}`, label: `v${i}`, x: 50 + 44 * Math.cos((2 * Math.PI * i) / n), y: 32 + 26 * Math.sin((2 * Math.PI * i) / n) }));
export function randomGraph(n, { directed = false, weighted = false, dag = false, density = 1, flow = false, bipartite = false } = {}) {
  const nodes = circle(n);
  const seen = new Set();
  const edges = [];
  const add = (a, b) => {
    if (a === b) return;
    if (bipartite && a % 2 === b % 2) return;
    let u = a;
    let v = b;
    if (!directed || dag) if (u > v) [u, v] = [v, u];
    if (seen.has(`${u}-${v}`) || (!directed && seen.has(`${v}-${u}`))) return;
    seen.add(`${u}-${v}`);
    const e = { u: `v${u}`, v: `v${v}` };
    if (weighted) e.w = rand(1, 20);
    if (flow) e.c = rand(1, 20);
    edges.push(e);
  };
  for (let i = 1; i < n; i++) add(bipartite ? i - 1 : rand(0, i - 1), i);
  for (let k = 0; k < Math.round(n * density); k++) add(rand(0, n - 1), rand(0, n - 1));
  return { nodes, edges, directed: directed || dag || flow, box: [100, 64] };
}
const randomMaze = (n) => {
  const rows = range(n).map(() => range(n).map(() => (Math.random() < 0.22 ? '#' : '.')));
  rows[0][0] = 'S';
  rows[n - 1][n - 1] = 'G';
  return rows.map((r) => r.join(''));
};
const randomText = (n, alphabet = 'AB') => range(n).map(() => alphabet[rand(0, alphabet.length - 1)]).join('');

// sizes: values of n; input(n): algorithm input; var / markers: what to count;
// fit: the curve to compare against when it differs from the class curve.
const arr = (lo = 1, hi = 999) => (n) => ({ a: randInts(n, lo, hi) });
const P2 = [8, 16, 32, 64, 128, 256];
const P2L = [16, 64, 256, 1024, 4096, 16384];
// Smooth x! (Stirling's series) so fitted factorial curves are not staircases.
const gammaFact = (x) => (x < 1 ? 1 : Math.sqrt(2 * Math.PI * x) * (x / Math.E) ** x * (1 + 1 / (12 * x)));

export const SCALES = {
  'gauss-sum': { sizes: [2, 4, 8, 14], input: (n) => ({ n }), note: 'The same three steps whatever n is.' },
  'power-of-two': { sizes: [2, 8, 32, 128, 255], input: (n) => ({ x: n }) },
  'hash-table': { sizes: P2, input: (n) => { const keys = shuffle(uniqueSorted(n, 0, n * 10)); return { keys, lookup: keys[rand(0, n - 1)] }; }, markers: ['scan', 'found', 'missing'], repeat: 8, note: 'Counts probes for one lookup. The table grows with n, keeping about 1.3 keys per bucket.' },
  'dynamic-array': { sizes: [16, 64, 256, 1024], input: (n) => ({ n, growth: 'double' }), var: 'total work', label: 'work per append', per: (n) => n, note: 'Writes plus copies, divided by the number of appends.' },
  'lru-cache': { sizes: P2, input: (n) => ({ ops: range(n).map(() => [Math.random() < 0.5 ? 'put' : 'get', rand(1, 8)]), cap: 4 }), per: (n) => n, note: 'Steps per operation, averaged over n operations.' },
  'interpolation-search': { sizes: P2L, input: (n) => { const a = range(n).map((i) => 3 + i * 4 + rand(0, 2)); return { a, target: a[rand(0, n - 1)] }; }, markers: ['probe'], repeat: 10, note: 'Counts probes on evenly spread keys.' },
  'binary-search': { sizes: [16, 64, 256, 1024, 4096], input: (n) => ({ a: range(n).map((i) => i * 2 + 1), target: 0 }), markers: ['mid'], note: 'Worst case: the target is missing.' },
  'exponential-search': { sizes: P2L, input: (n) => { const a = range(n).map((i) => i * 2 + 1); return { a, target: a[n - 1] }; }, markers: ['grow', 'mid'], note: 'Worst case: the target is the last element.' },
  'binary-search-tree': { sizes: [16, 32, 64, 128, 256, 512], input: (n) => { const keys = shuffle(range(n).map((i) => i + 1)); return { keys, target: keys[rand(0, n - 1)] }; }, markers: ['step', 'found'], repeat: 6, note: 'Counts comparisons for one search, with keys inserted in random order.' },
  'red-black-tree': { sizes: [8, 16, 32, 64, 128, 256], input: (n) => ({ keys: range(n).map((i) => i + 1) }), var: 'height', label: 'tree height', note: 'Height after inserting 1…n in sorted order. A plain BST would reach height n.' },
  'avl-tree': { sizes: [8, 16, 32, 64, 128, 256], input: (n) => ({ keys: range(n).map((i) => i + 1) }), var: 'height', label: 'tree height', note: 'Height after inserting 1…n in sorted order. A plain BST would reach height n.' },
  'binary-heap-insert': { sizes: [16, 64, 256, 1024], input: (n) => ({ heap: randInts(n, 10, 999), x: 0 }), note: 'Worst case: the new value is the smallest, so it rises to the root.' },
  'fenwick-tree': { sizes: [16, 64, 256, 1024, 4096], input: (n) => ({ a: randInts(n, 1, 9), r: n - 1, i: 1, delta: 1 }), markers: ['query', 'update'] },
  'segment-tree': { sizes: [8, 16, 32, 64, 128, 256], input: (n) => ({ a: randInts(n, 1, 9), l: 1, r: n - 2 }), markers: ['outside', 'inside', 'split'], note: 'Counts nodes visited by one range query.' },
  'skip-list': { sizes: [16, 64, 256, 1024, 4096], input: (n) => { const keys = range(n).map((i) => i * 3 + 1); return { keys, target: keys[rand(0, n - 1)] }; }, markers: ['right', 'down'], repeat: 6 },
  'fast-power': { sizes: [8, 64, 512, 4096, 32768], input: (n) => ({ base: 3, exp: n }), var: 'multiplications', label: 'multiplications', fit: (n) => Math.log2(n) },
  'extended-euclid': { sizes: [10, 100, 1000, 1e4, 1e5, 1e6], input: (n) => ({ a: n, b: Math.round(n / 1.618) }), markers: ['quotient'], note: 'Pairs close to consecutive Fibonacci numbers, the worst case.' },
  rsa: { none: 'Real keys have 2048 bits or more, and their cost grows with the bit length of n (about k³ bit operations for k bits). These small teaching numbers cannot show that curve.' },
  'miller-rabin': { sizes: [101, 10007, 1000003, 100000007, 1000000007, 999999999989], input: (n) => ({ n }), var: 'multiplications', label: 'modular multiplications', fit: (n) => Math.log2(n), note: 'Prime inputs, so all six bases are tried.' },
  'morris-counter': { sizes: [16, 64, 256, 1024], input: (n) => ({ n, seed: rand(1, 9999) }), markers: ['coin'], xLabel: 'events n', note: 'One coin flip per event.' },
  'misra-gries': { sizes: [16, 64, 256, 1024], input: (n) => ({ a: randInts(n, 1, 9), k: 3 }), markers: ['hit', 'new', 'cancel'] },
  'count-min': { sizes: [16, 64, 256, 1024], input: (n) => ({ words: range(n).map(() => ['the', 'a', 'cat', 'sat', 'on', 'mat', 'dog', 'log', 'and', 'of'][rand(0, 9)]), query: 'the', w: '8' }), markers: ['update'], xLabel: 'words n' },
  hyperloglog: { sizes: [16, 64, 256, 1024], input: (n) => ({ n, b: '4' }), var: 'items', label: 'hashes computed', xLabel: 'distinct items n (each twice)' },
  'ski-rental': { none: 'Making the decision is trivial; what matters is the competitive ratio, which the bars show for every season length.' },
  'paging-competitive': { sizes: [16, 64, 256, 512], input: (n) => ({ requests: randInts(n, 1, 6), k: 3 }), markers: ['hit', 'lru'], xLabel: 'requests n', note: 'Counts LRU requests; the offline optimum also scans ahead, which a real cache cannot do.' },
  'van-emde-boas': { sizes: [16, 256, 65536, 4294967296], input: (u) => ({ keys: range(20).map(() => Math.floor(Math.random() * u)), x: Math.floor(Math.random() * u), u }), var: 'calls', label: 'recursive calls', fit: (u) => Math.log2(Math.log2(u)), xLabel: 'universe size U', note: 'Fitted to log log U: squaring U adds one call.' },
  'euclid-gcd': { sizes: [10, 100, 1000, 1e4, 1e5, 1e6], input: (n) => ({ a: n, b: Math.round(n / 1.618) }), note: 'Pairs close to consecutive Fibonacci numbers, the worst case.' },
  'jump-search': { sizes: [16, 64, 256, 1024, 4096], input: (n) => { const a = range(n).map((i) => i * 2 + 1); return { a, target: a[n - 2] }; }, markers: ['jump', 'scan'] },
  'trial-division': { sizes: [101, 1009, 10007, 100003, 1000003], input: (n) => ({ n }), markers: ['loop', 'composite', 'prime'], note: 'Prime inputs, so every divisor up to √n is tried.' },
  'linear-search': { sizes: [16, 64, 256, 1024], input: (n) => ({ a: randInts(n, 1, 999), target: -1 }), note: 'Worst case: the target is missing.' },
  'two-pointer-sum': { sizes: [16, 64, 256, 512], input: (n) => ({ a: range(n).map((i) => i * 2), target: -1 }) },
  quickselect: { sizes: [16, 64, 256, 1024], input: (n) => ({ a: randInts(n, 1, 999), k: n >> 1 }), markers: ['compare'], repeat: 4 },
  'median-of-medians': { sizes: [16, 64, 256, 1024], input: (n) => ({ a: randInts(n, 1, 999), k: n >> 1 }), var: 'values scanned', label: 'values scanned' },
  kadane: { sizes: [16, 64, 256, 1024], input: arr(-20, 20) },
  'prefix-sums': { sizes: [16, 64, 256, 1024], input: (n) => ({ ...arr(1, 50)(n), l: 0, r: n - 1 }) },
  'sliding-window-max': { sizes: [16, 64, 256, 1024], input: (n) => ({ ...arr()(n), k: 4 }) },
  'dutch-national-flag': { sizes: [16, 64, 256, 512], input: arr(0, 2) },
  'boyer-moore-majority': { sizes: [16, 64, 256, 512], input: arr(0, 3) },
  'reservoir-sampling': { sizes: [16, 64, 256, 1024], input: (n) => ({ ...arr()(n), k: 4 }) },
  'fibonacci-iterative': { sizes: [8, 16, 32, 64, 128, 256], input: (n) => ({ n }) },
  'counting-sort': { sizes: [16, 64, 256, 1024], input: arr(0, 9) },
  'radix-sort': { sizes: [16, 64, 256, 1024], input: arr(1, 999) },
  'bucket-sort': { sizes: [16, 64, 256, 1024], input: arr(1, 999) },
  kmp: { sizes: [16, 64, 256, 1024], input: (n) => ({ text: randomText(n), pattern: 'ABAB' }) },
  'z-algorithm': { sizes: [16, 64, 256, 1024], input: (n) => ({ text: randomText(n), pattern: 'ABAB' }) },
  'boyer-moore': { sizes: [16, 64, 256, 1024], input: (n) => ({ text: randomText(n), pattern: 'ABAB' }), markers: ['compare'] },
  'rabin-karp': { sizes: [16, 64, 256, 1024], input: (n) => ({ text: randomText(n), pattern: 'ABAB' }) },
  manacher: { sizes: [16, 64, 256, 512], input: (n) => ({ s: randomText(n) }) },
  trie: { sizes: [4, 8, 16, 32, 64], input: (n) => { const w = randomText(n, 'ABCD'); return { words: [w], prefix: w }; }, xLabel: 'word length L' },
  'breadth-first-search': { sizes: [16, 64, 256, 512], input: (n) => ({ graph: randomGraph(n) }), xLabel: 'nodes V (E ≈ 2V)' },
  'depth-first-search': { sizes: [16, 64, 256, 512], input: (n) => ({ graph: randomGraph(n) }), xLabel: 'nodes V (E ≈ 2V)' },
  'bipartite-check': { sizes: [16, 64, 256, 512], input: (n) => ({ graph: randomGraph(n, { bipartite: true }) }), xLabel: 'nodes V' },
  'topological-sort': { sizes: [16, 64, 256, 512], input: (n) => ({ graph: randomGraph(n, { dag: true }) }), xLabel: 'nodes V' },
  simplex: { none: 'The number of pivots depends on the shape of the problem, not just its size: usually a small multiple of m, but exponential on the Klee–Minty cubes. A curve over size alone would mislead.' },
  'bipartite-matching': { sizes: [16, 64, 256, 512], input: (n) => { const L = range(n).map((i) => ({ id: `L${i}`, label: `L${i}`, side: 'L', x: 20, y: 4 + (i * 56) / n })); const R = range(n).map((i) => ({ id: `R${i}`, label: `R${i}`, x: 80, y: 4 + (i * 56) / n })); const edges = L.flatMap((l) => range(2).map(() => ({ u: l.id, v: R[rand(0, n - 1)].id }))); return { graph: { nodes: [...L, ...R], edges, box: [100, 64] } }; }, markers: ['visit'], xLabel: 'applicants n (2 edges each)', note: 'Counts edges explored; random graphs rarely need long augmenting paths, so this stays well below VE.' },
  'vertex-cover-approx': { sizes: [16, 64, 256, 512], input: (n) => ({ graph: randomGraph(n) }), markers: ['covered', 'take'], xLabel: 'nodes V (E ≈ 2V)', note: 'Counts edges checked.' },
  'set-cover-greedy': { sizes: [8, 16, 32, 64], input: (n) => { const sets = range(Math.max(2, n >> 1)).map((i) => [`S${i}`, new Set()]); for (let x = 1; x <= n; x++) sets[rand(0, sets.length - 1)][1].add(x); sets.forEach(([, s]) => range(3).forEach(() => s.add(rand(1, n)))); return { sets: sets.map(([k, s]) => [k, [...s].sort((a, b) => a - b)]) }; }, var: 'work', label: 'elements examined', xLabel: 'elements n', note: 'Each round scans every set; random instances need few rounds, so this stays below the n² worst case.' },
  'tsp-mst-approx': { sizes: [8, 16, 32, 64], input: (n) => ({ n, cities: randomPoints(n) }), var: 'distance checks', label: 'distance checks', xLabel: 'cities n' },
  'tarjan-scc': { sizes: [16, 64, 256, 512], input: (n) => ({ graph: randomGraph(n, { directed: true }) }), xLabel: 'nodes V' },
  'kosaraju-scc': { sizes: [16, 64, 256, 512], input: (n) => ({ graph: randomGraph(n, { directed: true }) }), xLabel: 'nodes V' },
  'union-find': { sizes: [16, 64, 256, 512], input: (n) => ({ pairs: range(n).map(() => [rand(0, n - 1), rand(0, n - 1)]) }), xLabel: 'unions on n elements' },
  'floyd-cycle-detection': { sizes: [16, 64, 256, 1024], input: (n) => ({ tail: n >> 1, cyc: n >> 1 }) },
  'sieve-of-eratosthenes': { sizes: [64, 256, 1024, 2048], input: (n) => ({ n }), fit: (n) => n * Math.log2(Math.log2(n)), note: 'Fitted to n log log n.' },
  'merge-sort': { sizes: [16, 64, 256, 1024], input: arr() },
  'quick-sort': { sizes: [16, 64, 256, 512], input: arr(), repeat: 3 },
  'heap-sort': { sizes: [16, 64, 256, 512], input: arr() },
  'longest-increasing-subsequence': { sizes: [16, 64, 256, 1024], input: arr(), var: 'comparisons', label: 'comparisons' },
  'interval-scheduling': { sizes: [8, 16, 32, 64], input: (n) => ({ intervals: range(n).map(() => { const s = rand(0, 2 * n); return [s, s + rand(1, 8)]; }) }), markers: ['check'], fit: (n) => n, note: 'Counts the scan; the O(n log n) sort happens before it.' },
  'huffman-coding': { sizes: [4, 8, 16, 32, 64], input: (n) => ({ text: range(n).map((i) => String.fromCharCode(65 + i).repeat(rand(1, 6))).join('') }), xLabel: 'distinct symbols k', fit: (n) => n, note: 'Counts merges; each merge also costs O(log k) inside the heap.' },
  'convex-hull': { sizes: [16, 64, 256, 1024], input: (n) => ({ n, points: randomPoints(n) }), fit: (n) => n, note: 'Counts stack pushes and pops; the O(n log n) sort happens before them.' },
  'closest-pair': { sizes: [16, 32, 64, 128, 256], input: (n) => ({ n, points: randomPoints(n) }) },
  'sweep-line-intersection': { sizes: [8, 16, 32, 64], input: (n) => ({ n, segments: range(n).map((i) => [[i * 2, i], [i * 2 + 1, i]]) }), fit: (n) => n, note: 'Disjoint segments, so every event is processed.' },
  fft: { sizes: [4, 8, 16, 32, 64, 128, 256], input: arr(-5, 5) },
  dijkstra: { sizes: [16, 64, 256, 512], input: (n) => ({ graph: randomGraph(n, { weighted: true }) }), fit: (n) => n, xLabel: 'nodes V (E ≈ 2V)', note: 'Counts edge relaxations; each heap operation adds a log V factor on top.' },
  'a-star': { sizes: [8, 12, 16, 24], input: (n) => ({ maze: randomMaze(n) }), fit: (n) => n * n, xLabel: 'grid side n (n² cells)', note: 'Counts expanded cells.' },
  'prim-mst': { sizes: [16, 64, 256, 512], input: (n) => ({ graph: randomGraph(n, { weighted: true }) }), fit: (n) => n, xLabel: 'nodes V (E ≈ 2V)', note: 'Counts heap pops and pushes.' },
  'kruskal-mst': { sizes: [16, 64, 256, 512], input: (n) => ({ graph: randomGraph(n, { weighted: true }) }), fit: (n) => n, xLabel: 'nodes V (E ≈ 2V)', note: 'Counts edges examined after sorting.' },
  'boruvka-mst': { sizes: [16, 64, 256, 512], input: (n) => ({ graph: randomGraph(n, { weighted: true }) }), xLabel: 'nodes V (E ≈ 2V)' },
  karatsuba: { sizes: [2, 4, 8, 16, 32, 64], input: (n) => ({ x: range(n).map(() => rand(1, 9)).join(''), y: range(n).map(() => rand(1, 9)).join('') }), var: 'single-digit multiplications', label: 'digit multiplications', xLabel: 'digits n' },
  'bubble-sort': { sizes: [8, 16, 32, 64, 128], input: arr() },
  'selection-sort': { sizes: [8, 16, 32, 64, 128], input: arr() },
  'insertion-sort': { sizes: [8, 16, 32, 64, 128], input: arr() },
  'shell-sort': { sizes: [8, 16, 32, 64, 128, 256], input: arr(), fit: (n) => n ** 1.5, note: 'Fitted to n^1.5, typical for random input.' },
  'naive-string-search': { sizes: [16, 32, 64, 128, 256], input: (n) => ({ text: 'A'.repeat(n), pattern: `${'A'.repeat((n >> 2) - 1)}B` }), note: 'Worst case: text AAAA…A and pattern AA…AB of length n/4.' },
  'longest-palindrome': { sizes: [16, 32, 64, 128], input: (n) => ({ s: 'A'.repeat(n) }), note: 'Worst case: one repeated letter.' },
  'longest-common-subsequence': { sizes: [4, 8, 16, 32, 64], input: (n) => ({ x: randomText(n, 'ACGT'), y: randomText(n, 'ACGT') }) },
  'edit-distance': { sizes: [4, 8, 16, 32, 64], input: (n) => ({ x: randomText(n, 'ACGT'), y: randomText(n, 'ACGT') }) },
  'bellman-ford': { sizes: [8, 16, 32, 64, 128], input: (n) => ({ graph: randomGraph(n, { directed: true, weighted: true }) }), fit: (n) => n * n, xLabel: 'nodes V (E ≈ 2V)', note: 'Fitted to V·E with E ≈ 2V.' },
  strassen: { sizes: [2, 4, 8, 16, 32], input: (n) => ({ n: String(n) }), var: 'scalar multiplications', label: 'scalar multiplications', note: 'Exactly 7^(log₂ n) multiplications.' },
  'matrix-multiplication': { sizes: [2, 4, 8, 12, 16], input: (n) => ({ n }) },
  'gaussian-elimination': { sizes: [2, 4, 8, 16, 32], input: (n) => ({ n }), var: 'multiply-adds', label: 'multiply-adds' },
  'matrix-chain': { sizes: [4, 8, 16, 32], input: (n) => ({ dims: randInts(n + 1, 2, 40) }) },
  'floyd-warshall': { sizes: [4, 6, 8, 12, 16], input: (n) => ({ graph: randomGraph(n, { directed: true, weighted: true, density: 2 }) }), xLabel: 'nodes V' },
  'hungarian-assignment': { none: 'This teaching version recomputes the matching every round, so its step count would overstate the O(n³) of a tuned implementation.' },
  'edmonds-karp': { sizes: [6, 8, 12, 16, 24], input: (n) => ({ graph: randomGraph(n, { flow: true, dag: true, density: 1.5 }) }), var: 'residual checks', label: 'residual checks', fit: (n) => n ** 3, xLabel: 'nodes V', note: 'Random networks are far from the O(VE²) worst case.' },
  'knapsack-01': { sizes: [8, 16, 32, 64, 128], input: (n) => ({ w: randInts(8, 1, 20), v: randInts(8, 1, 30), W: n }), fit: (n) => n, xLabel: 'capacity W (8 items)', note: 'Linear in the value W, which is exponential in its number of bits.' },
  'coin-change': { sizes: [8, 16, 32, 64, 128, 256], input: (n) => ({ coins: [1, 3, 4, 7], amount: n }), fit: (n) => n, xLabel: 'amount A (4 coins)' },
  'subset-sum': { sizes: [8, 16, 32, 64, 128], input: (n) => ({ nums: randInts(6, 1, 9), target: n }), markers: ['mark', 'sweep'], fit: (n) => n, xLabel: 'target T (6 numbers)' },
  'fibonacci-recursive': { sizes: [2, 4, 6, 8, 10, 12, 14], input: (n) => ({ n }), fit: (n) => 1.618 ** n, note: 'Fitted to φⁿ ≈ 1.618ⁿ.' },
  'tower-of-hanoi': { sizes: [2, 4, 6, 8, 10, 12], input: (n) => ({ n }) },
  'power-set': { sizes: [2, 4, 6, 8, 10], input: (n) => ({ items: 'ABCDEFGHIJKL'.slice(0, n) }) },
  'held-karp': { sizes: [4, 5, 6, 7, 8, 9], input: (n) => ({ n, cities: randomPoints(n) }), fit: (n) => n * n * 2 ** n },
  'sudoku-backtracking': { none: 'Sudoku has a fixed 9 × 9 size, so there is no n to grow.' },
  'graph-coloring': { none: 'The graph is fixed here; try m = 2 to see how much more the search explores when it must fail.' },
  'permutations-heap': { sizes: [2, 3, 4, 5, 6], input: (n) => ({ items: 'ABCDEF'.slice(0, n) }) },
  'n-queens': { sizes: [4, 5, 6, 7, 8, 9, 10], input: (n) => ({ n }), markers: ['place'], fit: (n) => 2 ** n, note: 'Pruning keeps real placements far below n!; fitted to 2ⁿ for comparison.' },
  'tsp-brute-force': { sizes: [4, 5, 6, 7, 8], input: (n) => ({ n, cities: randomPoints(n) }), fit: (n) => gammaFact(n - 1), note: 'Fitted to (n − 1)!.' },
  bogosort: { sizes: [2, 3, 4, 5, 6], input: (n) => ({ a: shuffle(range(n).map((i) => i + 1)) }), repeat: 6, fit: (n) => gammaFact(n), note: 'Averaged over 6 runs; fitted to n!.' },
  ackermann: { sizes: [0, 1, 2, 3, 4, 5], input: (n) => ({ m: 3, n }), fit: (n) => 4 ** n, xLabel: 'n, with m = 3', note: 'Calls for A(3, n); the value itself is 2^(n+3) − 3.' },
};

// ---------- Python calls for the runner ----------
const G1 = (v) => sampleGraph(v.weights);
const mazeCall = (maze) => `maze = ${py(maze)}
walls = [[ch == '#' for ch in row] for row in maze]
start = next((r, c) for r, row in enumerate(maze) for c, ch in enumerate(row) if ch == 'S')
goal = next((r, c) for r, row in enumerate(maze) for c, ch in enumerate(row) if ch == 'G')
path = a_star(walls, start, goal)
print('path length:', len(path) - 1)
print(path)`;
const matrixOf = (v, n) => v || range(n).map(() => randInts(n, 0, 5));

export const EXAMPLES = {
  'gauss-sum': (v) => `print(sum_to(${v.n}))`,
  'power-of-two': (v) => `print(is_power_of_two(${v.x}))`,
  'hash-table': (v) => `table = HashTable()
for k in ${py(v.keys)}:
    table.put(k, str(k))
print(table.get(${v.lookup}))`,
  'lru-cache': (v) => `cache = LRUCache(${v.cap})
for op, key in ${tuples(v.ops)}:
    if op == 'put':
        cache.put(key, key * 10)
    else:
        print('get', key, '->', cache.get(key))`,
  'interpolation-search': (v) => `print(interpolation_search(${py(v.a)}, ${v.target}))`,
  'binary-search': (v) => `print(binary_search(${py(v.a)}, ${v.target}))`,
  'exponential-search': (v) => `print(exponential_search(${py(v.a)}, ${v.target}))`,
  'binary-search-tree': (v) => `root = None
for k in ${py(v.keys)}:
    root = insert(root, k)
node = search(root, ${v.target})
print(node.key if node else None)`,
  'red-black-tree': (v) => `t = RedBlackTree()
for k in ${py(v.keys)}:
    t.insert(k)
def show(n):
    return None if n is None else (n.key, 'R' if n.red else 'B', show(n.left), show(n.right))
print(show(t.root))`,
  'avl-tree': (v) => `root = None
for k in ${py(v.keys)}:
    root = insert(root, k)
print('root', root.key, 'height', root.h)`,
  'binary-heap-insert': (v) => `import heapq
heap = ${py(v.heap)}
heapq.heapify(heap)
print(heap_push(heap, ${v.x}))`,
  'fenwick-tree': (v) => `a = ${py(v.a)}
fw = Fenwick(len(a))
for i, x in enumerate(a, 1):
    fw.add(i, x)
print('prefix', fw.prefix(${Math.min(v.r, v.a.length)}))
fw.add(${Math.min(v.i, v.a.length)}, ${v.delta})
print('after update', fw.prefix(${Math.min(v.r, v.a.length)}))`,
  'segment-tree': (v) => {
    const r = Math.min(v.r, v.a.length - 1);
    return `a = ${py(v.a)}
tree = [0] * (4 * len(a))
build(a, tree, 1, 0, len(a) - 1)
print(query(tree, 1, 0, len(a) - 1, ${Math.min(v.l, r)}, ${r}))`;
  },
  'skip-list': (v) => `sl = SkipList()
for k in ${py(v.keys)}:
    sl.insert(k)
print(sl.search(${v.target}))`,
  'fast-power': (v) => `print(fast_pow(${v.base}, ${v.exp}))`,
  'euclid-gcd': (v) => `print(gcd(${v.a}, ${v.b}))`,
  'morris-counter': (v) => `random.seed(${v.seed})
print(morris(${v.n}))`,
  'misra-gries': (v) => `print(misra_gries(${py(v.a)}, ${v.k}))`,
  'count-min': (v) => `print(count_min(${py(v.words || String(v.text).trim().split(/\s+/))}, ${py(String(v.query).trim())}, ${Number(v.w) || 8}))`,
  hyperloglog: (v) => `print(hyperloglog([f'item{i}' for i in range(${v.n})] * 2, ${Number(v.b) || 4}))`,
  'ski-rental': (v) => `print(ski_rental(${v.B}, ${v.D}))`,
  'paging-competitive': (v) => `print(paging(${py(v.requests)}, ${v.k}))`,
  'van-emde-boas': (v) => `t = VEB(256)
for k in ${py(v.keys)}:
    t.insert(k)
print(t.successor(${v.x}))`,
  'extended-euclid': (v) => `print(ext_gcd(${v.a}, ${v.b}))`,
  rsa: (v) => `print(rsa(${v.p}, ${v.q}, ${v.e}, ${v.m}))`,
  'miller-rabin': (v) => `print(is_prime(${v.n}))`,
  'jump-search': (v) => `print(jump_search(${py(v.a)}, ${v.target}))`,
  'trial-division': (v) => `print(is_prime(${v.n}))`,
  'linear-search': (v) => `print(linear_search(${py(v.a)}, ${v.target}))`,
  'two-pointer-sum': (v) => `print(two_sum_sorted(${py(v.a)}, ${v.target}))`,
  quickselect: (v) => `print(quickselect(${py(v.a)}, ${Math.min(v.k, v.a.length - 1)}))`,
  'median-of-medians': (v) => `print(select(${py(v.a)}, ${Math.min(v.k, v.a.length - 1)}))`,
  kadane: (v) => `print(max_subarray(${py(v.a)}))`,
  'prefix-sums': (v) => {
    const r = Math.min(v.r, v.a.length - 1);
    return `p = prefix_sums(${py(v.a)})
print(p)
print(range_sum(p, ${Math.min(v.l, r)}, ${r}))`;
  },
  'sliding-window-max': (v) => `print(sliding_max(${py(v.a)}, ${Math.min(v.k, v.a.length)}))`,
  'dutch-national-flag': (v) => `print(dutch_flag(${py(v.a)}))`,
  'boyer-moore-majority': (v) => `print(majority(${py(v.a)}))`,
  'reservoir-sampling': (v) => `print(reservoir_sample(${py(v.a)}, ${v.k}))`,
  'fibonacci-iterative': (v) => `print(fib(${v.n}))`,
  'counting-sort': (v) => `print(counting_sort(${py(v.a)}))`,
  'radix-sort': (v) => `print(radix_sort(${py(v.a)}))`,
  'bucket-sort': (v) => `print(bucket_sort(${py(v.a)}))`,
  kmp: (v) => `print(kmp_search(${py(v.text)}, ${py(v.pattern)}))`,
  'z-algorithm': (v) => `print(z_search(${py(v.text)}, ${py(v.pattern)}))`,
  'rabin-karp': (v) => `print(rabin_karp(${py(v.text)}, ${py(v.pattern)}))`,
  'boyer-moore': (v) => `print(boyer_moore(${py(v.text)}, ${py(v.pattern)}))`,
  manacher: (v) => `print(manacher(${py(v.s)}))`,
  trie: (v) => `root = TrieNode()
for w in ${py(v.words)}:
    insert(root, w)
print(starts_with(root, ${py(String(v.prefix).toUpperCase())}))`,
  'breadth-first-search': (v) => `graph = ${adjacency(G1(v))}
print(bfs(graph, ${py(v.start)}))`,
  'depth-first-search': (v) => `graph = ${adjacency(G1(v))}
print(dfs(graph, ${py(v.start)}))`,
  'bipartite-check': (v) => {
    const edges = [...LADDER_EDGES, ...(v.variant === 'odd' ? [['B', 'C']] : [])].map(([u, w]) => ({ u, v: w }));
    return `graph = ${adjacency({ nodes: 'ABCDEFGH'.split('').map((id) => ({ id })), edges })}
print(is_bipartite(graph))`;
  },
  'topological-sort': () => `graph = ${adjacency(DAG)}
print(topo_sort(graph))`,
  simplex: (v) => `print(simplex([${v.c1}, ${v.c2}], ${py(v.rows.map((r) => [r[0], r[1]]))}, ${py(v.rows.map((r) => r[2]))}))`,
  'bipartite-matching': () => {
    const left = ['A', 'B', 'C', 'D', 'E'];
    const right = ['1', '2', '3', '4'];
    const adj = left.map((u) => MATCH_EDGES.filter(([a]) => a === u).map(([, b]) => right.indexOf(b)));
    return `size, match = max_matching(${py(adj)}, ${right.length})
print(size, [${JSON.stringify(left)}[u] if u is not None else None for u in match])`;
  },
  'vertex-cover-approx': () => `print(sorted(vertex_cover(${tuples(VC_G.edges.map(({ u, v }) => [u, v]))})))`,
  'set-cover-greedy': (v) => `sets = {${v.sets.map(([k, s]) => `'${k}': {${s.join(', ')}}`).join(', ')}}
print(set_cover(set().union(*sets.values()), sets))`,
  'tsp-mst-approx': (v) => `print(tsp_mst(${tuples(v.cities || seededPoints(v.n))}))`,
  'tarjan-scc': () => `graph = ${adjacency(SCC_G)}
print(tarjan(graph))`,
  'interval-scheduling': (v) => `print(schedule(${tuples(v.intervals)}))`,
  'dynamic-array': (v) => {
    const grow = { double: 'lambda c: 2 * c', half: 'lambda c: max(c + 1, c * 3 // 2)', plus4: 'lambda c: c + 4' }[v.growth] || 'lambda c: 2 * c';
    return `arr = DynamicArray(${grow})
for x in range(1, ${v.n} + 1):
    arr.append(x)
print('capacity', arr.cap, 'copies', arr.copies, 'work per append', round((arr.n + arr.copies) / arr.n, 2))`;
  },
  'kosaraju-scc': () => `graph = ${adjacency(SCC_G)}
print(kosaraju(graph))`,
  'union-find': (v) => {
    const n = Math.max(10, ...v.pairs.flat().map((x) => x + 1));
    return `parent, rank = list(range(${n})), [0] * ${n}
for a, b in ${tuples(v.pairs)}:
    print(a, b, 'merged' if union(parent, rank, a, b) else 'already joined')
print([find(parent, x) for x in range(${n})])`;
  },
  'floyd-cycle-detection': (v) => `class ListNode:
    def __init__(self, v):
        self.v, self.next = v, None

nodes = [ListNode(i) for i in range(${v.tail + v.cyc})]
for i in range(len(nodes) - 1):
    nodes[i].next = nodes[i + 1]
nodes[-1].next = nodes[${v.tail}]
print('cycle starts at', find_cycle_start(nodes[0]).v)`,
  'sieve-of-eratosthenes': (v) => `print(sieve(${v.n}))`,
  'merge-sort': (v) => `print(merge_sort(${py(v.a)}))`,
  'quick-sort': (v) => `print(quick_sort(${py(v.a)}))`,
  'heap-sort': (v) => `print(heap_sort(${py(v.a)}))`,
  'longest-increasing-subsequence': (v) => `print(lis_length(${py(v.a)}))`,
  'huffman-coding': (v) => `print(huffman(${py(v.text)}))`,
  'convex-hull': (v) => `print(convex_hull(${tuples(v.points || seededPoints(v.n))}))`,
  'closest-pair': (v) => `print(closest_pair(${tuples(v.points || seededPoints(v.n))}))`,
  'sweep-line-intersection': (v) => `print(any_intersection(${tuples(v.segments || SEGMENTS)}))`,
  fft: (v) => {
    let n = 1;
    while (n < v.a.length) n *= 2;
    const a = [...v.a, ...Array(n - v.a.length).fill(0)];
    return `X = fft(${py(a)})
print([complex(round(z.real, 2), round(z.imag, 2)) for z in X])`;
  },
  dijkstra: (v) => `graph = ${adjacency(G1(v), true)}
print(dijkstra(graph, ${py(v.start)}))`,
  'a-star': (v) => mazeCall(v.maze || MAZE),
  'prim-mst': (v) => `graph = ${adjacency(G1(v), true)}
print(prim(graph, ${py(v.start)}))`,
  'kruskal-mst': (v) => `nodes = ${py(G1(v).nodes.map((n) => n.id))}
edges = ${tuples(G1(v).edges.map((e) => [e.w, e.u, e.v]))}
print(kruskal(nodes, edges))`,
  'boruvka-mst': (v) => `nodes = ${py(G1(v).nodes.map((n) => n.id))}
edges = ${tuples(G1(v).edges.map((e) => [e.u, e.v, e.w]))}
print(boruvka(nodes, edges))`,
  karatsuba: (v) => `print(karatsuba(${v.x}, ${v.y}))
print(${v.x} * ${v.y})`,
  'bubble-sort': (v) => `print(bubble_sort(${py(v.a)}))`,
  'selection-sort': (v) => `print(selection_sort(${py(v.a)}))`,
  'insertion-sort': (v) => `print(insertion_sort(${py(v.a)}))`,
  'shell-sort': (v) => `print(shell_sort(${py(v.a)}))`,
  'naive-string-search': (v) => `print(naive_search(${py(v.text)}, ${py(v.pattern)}))`,
  'longest-palindrome': (v) => `print(longest_palindrome(${py(v.s)}))`,
  'longest-common-subsequence': (v) => `print(lcs(${py(v.x)}, ${py(v.y)}))`,
  'edit-distance': (v) => `print(edit_distance(${py(v.x)}, ${py(v.y)}))`,
  'bellman-ford': () => `nodes = ${py(BF.nodes.map((n) => n.id))}
edges = ${tuples(BF.edges.map((e) => [e.u, e.v, e.w]))}
print(bellman_ford(nodes, edges, 's'))`,
  strassen: (v) => {
    const n = Number(v.n);
    return `A = ${py(matrixOf(v.A, n))}
B = ${py(matrixOf(v.B, n))}
for row in strassen(A, B):
    print(row)`;
  },
  'matrix-multiplication': (v) => `A = ${py(matrixOf(v.A, v.n))}
B = ${py(matrixOf(v.B, v.n))}
for row in mat_mul(A, B):
    print(row)`,
  'gaussian-elimination': (v) => `A = ${py(v.A || [[2, 1, -1], [-3, -1, 2], [-2, 1, 2]])}
b = ${py(v.b || [8, -11, -3])}
print([round(x, 6) for x in gauss_solve(A, b)])`,
  'matrix-chain': (v) => `print(matrix_chain(${py(v.dims)}))`,
  'floyd-warshall': () => {
    const ids = FW.nodes.map((n) => n.id);
    return `edges = ${tuples(FW.edges.map((e) => [ids.indexOf(e.u), ids.indexOf(e.v), e.w]))}
for row in floyd_warshall(${ids.length}, edges):
    print(row)`;
  },
  'hungarian-assignment': (v) => `print(hungarian(${py(v.cost || HUNGARIAN_DEFAULT)}))`,
  'edmonds-karp': (v) => {
    const cap = { s: {}, a: {}, b: {}, c: {}, d: {}, t: {} };
    FLOW_EDGES.forEach(([u, w, c], i) => (cap[u][w] = v.caps?.[i] ?? c));
    return `cap = ${py(cap)}
print(edmonds_karp(cap, 's', 't'))`;
  },
  'knapsack-01': (v) => `print(knapsack(${py(v.w)}, ${py(v.v)}, ${v.W}))`,
  'coin-change': (v) => `print(min_coins(${py(v.coins)}, ${v.amount}))`,
  'subset-sum': (v) => `print(subset_sum(${py(v.nums)}, ${v.target}))`,
  'fibonacci-recursive': (v) => `print(fib(${v.n}))`,
  'tower-of-hanoi': (v) => `moves = hanoi(${v.n})
print(len(moves), 'moves')
print(moves[:7])`,
  'power-set': (v) => `print(power_set(${py(v.items.split(''))}))`,
  'held-karp': (v) => `print(held_karp(${tuples(v.cities || seededPoints(v.n))}))`,
  'sudoku-backtracking': (v) => {
    const p = PUZZLES[v.puzzle] || PUZZLES.few;
    return `board = ${py(range(9).map((r) => p.slice(r * 9, r * 9 + 9)))}
solve(board)
for row in board:
    print(row)`;
  },
  'graph-coloring': (v) => `graph = ${adjacency(sampleGraph())}
print(color_graph(graph, ${v.m}))`,
  'permutations-heap': (v) => `print(heap_permutations(${py(v.items)}))`,
  'n-queens': (v) => `print(n_queens(${v.n}))`,
  'tsp-brute-force': (v) => `print(tsp(${tuples(v.cities || seededPoints(v.n))}))`,
  bogosort: (v) => `print(bogosort(${py(v.a)}))`,
  ackermann: (v) => `print(ackermann(${v.m}, ${v.n}))`,
};

// ---------- Quizzes ----------
const q = (question, options, answer, why) => ({ q: question, options, answer, why });
export const QUIZZES = {
  'morris-counter': [
    q('Why does a Morris counter need only about log log n bits?', ['It compresses the events', 'It stores only the exponent X ≈ log₂ n, and writing X takes log₂ X bits', 'It forgets old events', 'It uses floating point'], 1, 'Counting to a billion needs X ≈ 30, which fits in 5 bits.'),
  ],
  'misra-gries': [
    q('With k − 1 counters, which values are guaranteed to remain at the end?', ['The most recent ones', 'Every value occurring more than n/k times', 'Only the majority value', 'The k − 1 largest values'], 1, 'Cancellations remove at most n/k copies of any value.'),
    q('Misra–Gries with k = 2 is the same as…', ['Reservoir sampling', 'The Boyer–Moore majority vote', 'Counting sort', 'Count-Min'], 1, 'One counter, and a new value cancels against it.'),
  ],
  'count-min': [
    q('Why does Count-Min take the minimum over its rows?', ['To save memory', 'Every counter can only overcount, so the smallest is the closest', 'To break ties', 'It is random'], 1, 'Collisions only ever add to a counter.'),
  ],
  hyperloglog: [
    q('Why do duplicates not change a HyperLogLog estimate?', ['They are filtered out first', 'A duplicate has the same hash, so it lands in the same register with the same rank', 'The registers reset', 'Duplicates are rare'], 1, 'That is what makes it count distinct items.'),
    q('How does the error change with m registers?', ['It does not depend on m', 'It falls like 1.04/√m', 'It falls like 1/m', 'It grows with m'], 1, 'Four times the registers halves the error.'),
  ],
  'ski-rental': [
    q('Why can no deterministic strategy beat a ratio of about 2?', ['Skis wear out', 'Whatever day it buys, an adversary can end the season right then', 'Prices change', 'Renting is always cheaper'], 1, 'Buying on day b costs b − 1 + B against an optimum of min(b, B).'),
  ],
  'paging-competitive': [
    q('Which page does Belady\'s optimal policy evict?', ['The least recently used', 'The one whose next request is furthest in the future', 'The oldest one', 'A random one'], 1, 'It needs to know the future, so it is a yardstick rather than a usable policy.'),
    q('What is LRU\'s competitive ratio with a cache of k pages?', ['1', 'log k', 'k', 'k²'], 2, 'And no deterministic online policy can do better.'),
  ],
  'van-emde-boas': [
    q('Why does a van Emde Boas query take O(log log U) time?', ['It sorts the keys', 'Each level halves the number of bits of the key and makes only one recursive call', 'It uses hashing', 'U is small'], 1, 'T(U) = T(√U) + O(1).'),
  ],
  'extended-euclid': [
    q('What does every row of the extended Euclid table satisfy?', ['r = a + b', 'r = s·a + t·b', 'r divides a', 's = t'], 1, 'The first two rows do, and each new row is a combination of the two above, so the equation carries over.'),
    q('gcd(3120, 17) = 1 = 2·3120 − 367·17. What is the inverse of 17 modulo 3120?', ['−367', '2', '2753', '3120'], 2, '−367 + 3120 = 2753, and 17 · 2753 ≡ 1 (mod 3120) because the 3120 term vanishes modulo 3120.'),
  ],
  rsa: [
    q('Which number must stay secret for RSA to be safe?', ['n', 'e', 'd (and with it p, q and φ(n))', 'the ciphertext c'], 2, 'n and e form the public key; knowing φ(n) or the factors lets anyone compute d.'),
    q('How is the private exponent d found?', ['By trial and error', 'As the inverse of e modulo φ(n), with the extended Euclidean algorithm', 'As e squared', 'By factoring the message'], 1, 'ed ≡ 1 (mod φ(n)) is exactly what extended Euclid solves.'),
    q('Why is textbook RSA, as shown here, unsafe in practice?', ['The algorithm is wrong', 'Without random padding the same message always gives the same ciphertext, and small numbers are easy to factor', 'Decryption is too slow', 'It needs a quantum computer'], 1, 'Real systems use keys of 2048 bits or more with padding such as OAEP.'),
  ],
  'miller-rabin': [
    q('Why do Carmichael numbers such as 561 fool the Fermat test?', ['They are prime', 'aⁿ⁻¹ ≡ 1 (mod n) for every base a coprime to n, just as for a prime', 'They are even', 'They are too large'], 1, 'Miller–Rabin also checks the square roots of 1 along the way, which catches them.'),
    q('What makes base a a witness that n is composite?', ['a divides n', 'The sequence aᵈ, a²ᵈ, … never starts at 1 and never reaches n − 1', 'aⁿ is even', 'a is larger than √n'], 1, 'For a prime modulus, the only square roots of 1 are 1 and −1.'),
  ],
  simplex: [
    q('Why does the simplex method only look at corners of the feasible region?', ['Corners are easier to store', 'A linear objective is always best at a corner (or along a whole edge or face that includes one)', 'Interior points are infeasible', 'It is a heuristic'], 1, 'Moving along any direction changes a linear objective at a constant rate, so you can always slide to a corner without losing.'),
    q('What decides where a pivot stops?', ['The largest coefficient', 'The ratio test: the first constraint that becomes tight', 'A random choice', 'The objective value'], 1, 'Going further would make that constraint\'s slack negative.'),
    q('How fast is the simplex method?', ['Always polynomial', 'Usually a few times m pivots, but exponential in the worst case', 'Always exponential', 'Linear in the number of variables'], 1, 'Klee and Minty built the bad cases; smoothed analysis explains why they are rare.'),
  ],
  'bipartite-matching': [
    q('What is an augmenting path?', ['Any path from left to right', 'A path from a free left node to a free right node that alternates between unmatched and matched edges', 'The longest path in the graph', 'A cycle of matched edges'], 1, 'Flipping its edges adds exactly one pair to the matching.'),
    q('Which theorem says the largest matching equals the smallest vertex cover in a bipartite graph?', ['Hall\'s theorem', 'König\'s theorem', 'Euler\'s theorem', 'Cook–Levin'], 1, 'It is max-flow / min-cut on the matching network, a case of linear programming duality.'),
  ],
  'vertex-cover-approx': [
    q('Why is the cover at most twice the optimum?', ['It is a lucky guess', 'Every cover needs a different node for each matched edge, and this cover takes two per matched edge', 'It tries every subset', 'The graph is always a tree'], 1, 'The matched edges share no endpoints, so |C*| ≥ |M| while |C| = 2|M|.'),
    q('How are vertex covers and independent sets related?', ['They are the same thing', 'S is independent exactly when the other nodes form a vertex cover', 'Every independent set is a cover', 'They are unrelated'], 1, 'An edge with both ends outside S has an end in V − S, and the other way round.'),
  ],
  'set-cover-greedy': [
    q('In the default input, why does greedy take three sets when two suffice?', ['It has a bug', 'The big mixed set C covers the most at first but leaves leftovers that need two more sets', 'It always takes three', 'Set B is empty'], 1, 'Greedy never undoes a choice, so one tempting early pick can cost an extra set.'),
    q('What does greedy set cover guarantee?', ['Always the optimum', 'At most H(s) ≈ ln s times the optimum', 'At most twice the optimum', 'Nothing at all'], 1, 'And no polynomial algorithm can do much better unless P = NP.'),
  ],
  'tsp-mst-approx': [
    q('Why does the minimum spanning tree weigh less than the best tour?', ['Trees have fewer cities', 'Removing one edge from the best tour leaves a spanning tree, which weighs at least as much as the minimum one', 'Because Prim\'s algorithm is greedy', 'It does not always'], 1, 'So w(T) ≤ OPT, and the tour is at most 2·w(T).'),
    q('What does the triangle inequality allow the algorithm to do?', ['Use negative distances', 'Skip cities already visited without making the walk longer', 'Visit fewer cities', 'Sort the cities first'], 1, 'A direct hop is never longer than a detour through other cities.'),
  ],
  'red-black-tree': [
    q('Which colour does a newly inserted node get?', ['Black, to keep the black height', 'Red, because a red leaf never changes any black height', 'The colour of its parent', 'Either, at random'], 1, 'A red leaf can only break the "no red child" rule, which recolouring and at most two rotations repair.'),
    q('Compared with an AVL tree, a red-black tree…', ['is always shorter', 'may be taller but needs fewer rotations per update', 'needs no rotations at all', 'cannot store duplicate keys'], 1, 'Its height can reach 2 log₂ n against about 1.44 log₂ n, but an insertion makes at most two rotations.'),
  ],
  'median-of-medians': [
    q('Why does median of medians use groups of five?', ['Five is prime', 'With groups of five, 1/5 + 7/10 < 1, so the recurrence solves to linear time', 'Groups of three would be slower to sort', 'Five values fit in a cache line'], 1, 'With groups of three the two subproblems add up to the whole input and the time becomes n log n.'),
    q('What does median of medians guarantee that quickselect does not?', ['A smaller constant factor', 'Linear time in the worst case', 'Fewer comparisons on random data', 'That the array ends up sorted'], 1, 'The pivot always leaves roughly 3n/10 values on each side.'),
  ],
  'interval-scheduling': [
    q('Why sort the intervals by finish time rather than by start time?', ['Finish times are smaller', 'The interval that ends first leaves the most room for the rest', 'Start times can repeat', 'It makes the sort stable'], 1, 'Taking the earliest finisher never blocks more than any other first choice would.'),
    q('Which change breaks the greedy algorithm?', ['Adding more intervals', 'Giving each interval a weight and maximising the total weight', 'Using fractional times', 'Allowing intervals that only touch'], 1, 'Weighted interval scheduling needs dynamic programming.'),
  ],
  'dynamic-array': [
    q('Why is appending to a dynamic array O(1) amortized when some appends copy everything?', ['The copies run in parallel', 'With doubling, all the copies add up to less than 2n over n appends', 'Most appends are skipped', 'The array never fills up'], 1, 'Resizes happen at sizes 1, 2, 4, 8, …, a geometric series.'),
    q('What happens if the array grows by 4 slots each time instead of doubling?', ['Nothing changes', 'Appends become Θ(n) amortized, because the copies add up to Θ(n²)', 'It is faster overall', 'Appends become O(log n)'], 1, 'A resize happens every 4 appends, and each one copies the whole array.'),
  ],
  'tarjan-scc': [
    q('What does it mean when low[u] equals index[u] as u finishes?', ['u has no neighbours', 'u is the root of a component, so the stack is popped down to u', 'The graph has no cycles', 'u is a leaf of the search tree'], 1, 'Nothing in u\'s subtree reaches a node discovered earlier that is still on the stack.'),
    q('How many depth-first searches does Tarjan\'s algorithm need?', ['One', 'Two', 'One per component', 'V'], 0, 'Kosaraju needs two and a reversed graph; Tarjan keeps a stack and low-links instead.'),
  ],
  'boyer-moore': [
    q('Why does Boyer–Moore compare the pattern from right to left?', ['It is easier to code', 'A mismatch at the end reveals a text character that can let the pattern jump far ahead', 'To find the last match first', 'To use less memory'], 1, 'If that character is not in the pattern at all, the pattern skips past it.'),
    q('Boyer–Moore usually gets faster when…', ['the pattern is shorter', 'the pattern is longer and the alphabet larger', 'the text is sorted', 'the pattern repeats one letter'], 1, 'Longer jumps mean fewer text characters are read: about n/m.'),
  ],
  'gauss-sum': [q('What is 1 + 2 + … + 100?', ['5 000', '5 050', '10 100', '4 950'], 1, '100 · 101 / 2 = 5 050.')],
  'power-of-two': [q('Which value of x makes x & (x − 1) equal to 0 while x is not a power of two?', ['x = 1', 'x = 0', 'x = 6', 'There is none'], 1, '0 & −1 is 0, which is why the test also requires x > 0.')],
  'hash-table': [q('Why can a hash table lookup degrade to O(n)?', ['The table is sorted', 'Every key lands in the same bucket', 'Keys are integers', 'The table has too many buckets'], 1, 'If all keys collide, one bucket holds n keys and must be scanned.')],
  'lru-cache': [q('Which two structures give O(1) get and put?', ['A heap and an array', 'A hash map and a doubly linked list', 'Two stacks', 'A sorted array and binary search'], 1, 'The map finds a node in O(1); the linked list moves or removes it in O(1).')],
  'interpolation-search': [q('When does interpolation search degrade to linear time?', ['On uniformly spread keys', 'When the keys grow very unevenly, for example exponentially', 'When the array is short', 'When the target is missing'], 1, 'Its position estimate assumes values are roughly evenly spaced.')],
  'binary-search': [q('How many comparisons does binary search need, at most, on 1 000 000 sorted items?', ['about 1 000', 'about 100', 'about 20', 'about 7'], 2, '⌊log₂ 1 000 000⌋ + 1 = 20.')],
  'exponential-search': [q('Exponential search is most useful when…', ['the array is unsorted', 'the array is unbounded or the target is near the front', 'there are many duplicates', 'the values are strings'], 1, 'Its cost is O(log i), where i is the target\'s position, not the array\'s length.')],
  'binary-search-tree': [q('Inserting 1, 2, 3, …, n in order into a plain BST gives a tree of height…', ['log₂ n', '√n', 'n − 1', '2'], 2, 'Every key goes to the right of the previous one: the tree becomes a chain.')],
  'avl-tree': [q('What restores balance in an AVL tree after an insertion?', ['Re-sorting the keys', 'One or two rotations', 'Rebuilding the whole tree', 'Deleting the root'], 1, 'At most one single or double rotation at the lowest unbalanced node fixes the whole path.')],
  'binary-heap-insert': [q('In a min-heap stored as an array, the parent of index i is…', ['i − 1', '2i + 1', '⌊(i − 1) / 2⌋', 'i / 4'], 2, 'Children of i are 2i + 1 and 2i + 2, so the parent is ⌊(i − 1) / 2⌋.')],
  'fenwick-tree': [q('What does i & −i compute?', ['The highest set bit of i', 'The lowest set bit of i', 'i modulo 2', 'The number of set bits'], 1, 'In two\'s complement, i & −i keeps only the lowest 1 bit, the size of the range cell i covers.')],
  'segment-tree': [q('A node whose range lies completely inside the query…', ['must recurse into both children', 'contributes its stored sum directly', 'contributes 0', 'is deleted'], 1, 'That is what keeps the number of visited nodes logarithmic.')],
  'skip-list': [q('How is the height of each skip-list node chosen?', ['By balancing rotations', 'By repeated coin flips', 'By the key\'s value', 'Always log₂ n'], 1, 'Each extra level is added with probability ½, so level ℓ holds about n / 2^ℓ nodes.')],
  'fast-power': [q('How many multiplications does exponentiation by squaring need for 3^1024?', ['1023', 'about 512', 'about 11', 'exactly 1'], 2, '1024 = 2¹⁰: ten squarings plus one multiplication into the result.')],
  'euclid-gcd': [q('Which inputs make Euclid\'s algorithm take the most steps?', ['Two primes', 'Consecutive Fibonacci numbers', 'Two equal numbers', 'Powers of two'], 1, 'That is Lamé\'s theorem; each step reduces the pair by the smallest possible amount.')],
  'jump-search': [q('Why is the block size √n?', ['It is easy to compute', 'It balances the jumps n/m against the scan m', 'It makes the search stable', 'It avoids division'], 1, 'n/m + m is smallest at m = √n.')],
  'trial-division': [q('Why is it enough to try divisors up to √n?', ['Larger numbers are never divisors', 'If n = d·e with d ≤ e, then d ≤ √n', 'Primes are rare above √n', 'Division is slow'], 1, 'Any factorisation has a factor no larger than √n.')],
  'linear-search': [q('On average, how many elements does linear search inspect to find a target at a random position among n?', ['1', 'log₂ n', '(n + 1) / 2', 'n²'], 2, 'Positions 1 … n are equally likely, so the average is (n + 1) / 2.')],
  'two-pointer-sum': [q('If a[i] + a[j] is smaller than the target, which pointer moves?', ['j moves left', 'i moves right', 'both move', 'neither: restart'], 1, 'Only a larger left value can increase the sum.')],
  quickselect: [q('Why is quickselect O(n) on average while quicksort is O(n log n)?', ['It uses a better pivot', 'It recurses into only one side', 'It does not compare elements', 'It sorts in parallel'], 1, 'The work forms a geometric series n + n/2 + n/4 + … = 2n.')],
  kadane: [q('When does Kadane\'s algorithm restart the current run?', ['When an element is negative', 'When the running sum plus the new element is smaller than the element alone', 'Every k elements', 'When the best sum changes'], 1, 'A negative running sum can only drag down any run that continues it.')],
  'prefix-sums': [q('With prefix sums P, the sum of a[2..5] is…', ['P[5] − P[2]', 'P[6] − P[2]', 'P[5] + P[2]', 'P[6] − P[1]'], 1, 'Sum a[l..r] = P[r + 1] − P[l].')],
  'sliding-window-max': [q('What does the deque hold?', ['All window values, sorted', 'Indices with decreasing values', 'The k largest values seen', 'Only the current maximum'], 1, 'Smaller values behind a larger, newer one can never be a maximum again, so they are popped.')],
  'dutch-national-flag': [q('Why does mid not advance after swapping a 2 to the back?', ['It is a bug', 'The element swapped in from the back has not been examined yet', '2s must be checked twice', 'To keep the sort stable'], 1, 'The value now at mid came from the unknown region.')],
  'boyer-moore-majority': [q('Why is a second pass needed in general?', ['To sort the array', 'To confirm the candidate really occurs more than n/2 times', 'To find the minority', 'To reset the counter'], 1, 'Without a guaranteed majority, the final candidate can be any element.')],
  'reservoir-sampling': [q('With k = 1, item number i (from 0) replaces the sample with probability…', ['1/2', '1/(i + 1)', 'i/n', '1/k'], 1, 'k/(i + 1) with k = 1.')],
  'fibonacci-iterative': [q('How much memory does the iterative version need?', ['O(n)', 'O(1)', 'O(log n)', 'O(2ⁿ)'], 1, 'Only the last two values are kept.')],
  'counting-sort': [q('When is counting sort a poor choice?', ['When n is large', 'When the range of values k is much larger than n', 'When values repeat', 'When the data is already sorted'], 1, 'It costs O(n + k), so a huge range dominates.')],
  'radix-sort': [q('Why must each digit pass be stable?', ['For speed', 'So the order from earlier (less significant) digits is kept', 'To save memory', 'Stability is not needed'], 1, 'Ties on the current digit must stay ordered by the digits already processed.')],
  'bucket-sort': [q('Bucket sort is linear on average when…', ['values are uniformly distributed', 'values are all equal', 'the array is reversed', 'there is one bucket'], 0, 'Then each bucket holds O(1) items in expectation.')],
  kmp: [q('What does the KMP failure table store for each prefix of the pattern?', ['Its number of distinct letters', 'The length of its longest proper prefix that is also a suffix', 'Its position in the text', 'Its hash'], 1, 'That border tells the search how much of the match survives a mismatch.')],
  'z-algorithm': [q('How does the Z-algorithm search for a pattern P in a text T?', ['It hashes windows', 'It builds Z for P + "$" + T and looks for values equal to |P|', 'It builds a suffix tree', 'It compares every shift'], 1, 'The separator stops matches running past the pattern.')],
  'rabin-karp': [q('What is a spurious hit in Rabin–Karp?', ['A match missed by the hash', 'Equal hashes for different strings', 'A match at position 0', 'A negative hash'], 1, 'Hash collisions force a character check; a good modulus makes them rare.')],
  manacher: [q('Why does Manacher insert # between the characters?', ['To make the string longer', 'So every palindrome has odd length and a single centre', 'To mark word boundaries', 'For hashing'], 1, 'Even-length palindromes become odd-length ones centred on a #.')],
  trie: [q('A trie lookup for a word of length L costs…', ['O(log n) for n stored words', 'O(L), whatever the number of words', 'O(n · L)', 'O(1)'], 1, 'It walks one edge per letter.')],
  'breadth-first-search': [q('Why does BFS find shortest paths in an unweighted graph?', ['It uses a priority queue', 'Its FIFO queue processes nodes in order of distance', 'It visits every edge twice', 'It sorts the nodes'], 1, 'All nodes at distance d are dequeued before any at distance d + 1.')],
  'depth-first-search': [q('Which data structure drives DFS?', ['A queue', 'A stack (or the call stack)', 'A heap', 'A hash table'], 1, 'Last discovered, first explored.')],
  'bipartite-check': [q('A graph is bipartite exactly when it has no…', ['cycle', 'odd cycle', 'even cycle', 'leaf'], 1, 'An odd cycle cannot be coloured alternately.')],
  'topological-sort': [q('What does it mean if Kahn\'s algorithm outputs fewer nodes than the graph has?', ['The graph is disconnected', 'The graph has a cycle', 'The graph is a tree', 'Nothing'], 1, 'Nodes on a cycle never reach in-degree zero.')],
  'kosaraju-scc': [q('Why does Kosaraju\'s second pass run on the reversed graph?', ['Reversing is faster', 'It turns the source component into a sink, trapping each search inside one component', 'To find shortest paths', 'To remove cycles'], 1, 'Searching from the latest finisher in the reversed graph cannot leak into other components.')],
  'union-find': [q('Path compression makes each node on a find path…', ['point directly at the root', 'swap with its parent', 'move to a new set', 'double its rank'], 0, 'Later finds from those nodes take one step.')],
  'floyd-cycle-detection': [q('How much extra memory does tortoise-and-hare use?', ['O(n) for a visited set', 'O(1): just two pointers', 'O(log n)', 'O(λ)'], 1, 'That is its advantage over storing every visited node.')],
  'sieve-of-eratosthenes': [q('Why can crossing out start at p² for each prime p?', ['p² is the first multiple of p', 'Smaller multiples of p have a smaller prime factor and are already crossed out', 'It is an approximation', 'p² is prime'], 1, 'k·p with k < p was already removed by a prime factor of k.')],
  'merge-sort': [q('What is merge sort\'s main cost compared with quicksort?', ['Worse worst case', 'O(n) extra memory for merging', 'It is unstable', 'It needs random numbers'], 1, 'Its worst case is O(n log n), but merging needs a buffer.')],
  'quick-sort': [q('With a last-element pivot, which input triggers quicksort\'s O(n²) worst case?', ['Random data', 'Already sorted data', 'All distinct values', 'Short arrays'], 1, 'Every partition is maximally unbalanced.')],
  'heap-sort': [q('How long does building the heap take?', ['O(n log n)', 'O(n)', 'O(log n)', 'O(n²)'], 1, 'Most nodes are near the leaves and sift down only a little.')],
  'longest-increasing-subsequence': [q('What is always true of the tails array?', ['It is strictly increasing', 'It is the LIS itself', 'It is sorted descending', 'It has length n'], 0, 'That is what makes binary search on it valid.')],
  'huffman-coding': [q('Which symbols get the shortest Huffman codes?', ['The rarest', 'The most frequent', 'The first in the alphabet', 'All codes have equal length'], 1, 'Frequent symbols are merged last, so they stay near the root.')],
  'convex-hull': [q('What does a non-positive cross product tell the monotone chain?', ['The point is outside the hull', 'The last three points do not turn left, so the middle one is popped', 'The hull is finished', 'Two points coincide'], 1, 'Only counter-clockwise turns stay on the hull.')],
  'closest-pair': [q('How many strip neighbours (by y) must each point be compared with?', ['All of them', 'At most 7', 'Exactly 2', 'log n'], 1, 'At most 8 points fit in a δ × 2δ rectangle.')],
  'sweep-line-intersection': [q('Which segments does the sweep test against each other?', ['All pairs', 'Only neighbours in the current vertical order', 'Only segments of equal length', 'Only the newest segment against the oldest'], 1, 'Two segments must become neighbours before they can cross.')],
  fft: [q('How does the FFT avoid n² work?', ['It skips small coefficients', 'It reuses half-size transforms of even and odd indices', 'It uses integers only', 'It approximates the result'], 1, 'T(n) = 2T(n/2) + O(n) = O(n log n).')],
  dijkstra: [q('Why must Dijkstra\'s edge weights be non-negative?', ['Heaps cannot store negatives', 'A negative edge could make an already settled node cheaper', 'It is only a convention', 'Negative weights create cycles'], 1, 'The "popped means final" argument needs non-negative weights.')],
  'a-star': [q('A* with heuristic h(n) = 0 behaves exactly like…', ['BFS', 'DFS', 'Dijkstra\'s algorithm', 'greedy best-first search'], 2, 'f = g + 0 = g.')],
  'prim-mst': [q('Which property justifies adding the cheapest edge that leaves the tree?', ['The cycle property', 'The cut property', 'The triangle inequality', 'Bipartiteness'], 1, 'The lightest edge crossing a cut belongs to some MST.')],
  'kruskal-mst': [q('What does Kruskal\'s algorithm use to detect a cycle?', ['DFS from scratch each time', 'Union–find', 'A priority queue', 'Topological sort'], 1, 'Two endpoints with the same root are already connected.')],
  'boruvka-mst': [q('Why are there at most log₂ V rounds?', ['Each round removes one node', 'Each round at least halves the number of components', 'Each round sorts the edges', 'V is small'], 1, 'Every component merges with at least one other.')],
  karatsuba: [q('Karatsuba replaces four half-size multiplications with how many?', ['two', 'three', 'seven', 'one'], 1, '(a + b)(c + d) − ac − bd gives the middle term, so ac, bd and one more product suffice.')],
  'bubble-sort': [q('Bubble sort\'s best case O(n) needs which trick?', ['A random pivot', 'Stopping when a pass makes no swaps', 'Sorting from both ends', 'Binary search'], 1, 'On sorted input the first pass makes no swaps and the loop exits.')],
  'selection-sort': [q('How many swaps does selection sort make at most?', ['n − 1', 'n²', 'n log n', 'n(n − 1)/2'], 0, 'One swap per position; useful when writes are expensive.')],
  'insertion-sort': [q('Insertion sort\'s running time is proportional to n plus…', ['the number of distinct values', 'the number of inversions', 'log n', 'the largest value'], 1, 'Each shift removes exactly one inversion.')],
  'shell-sort': [q('What does the final pass with gap 1 do?', ['Nothing, the array is sorted', 'An ordinary insertion sort on a nearly sorted array', 'A merge', 'A heap build'], 1, 'Earlier passes leave few inversions, so it is fast.')],
  'naive-string-search': [q('Which input forces the naive search into Θ(nm) comparisons?', ['Random text', 'Text AAAA…A with pattern AA…AB', 'A pattern longer than the text', 'An empty pattern'], 1, 'Every shift matches m − 1 characters before failing.')],
  'longest-palindrome': [q('How many centres does expanding around centres consider for a string of length n?', ['n', '2n − 1', 'n²', 'log n'], 1, 'n single characters and n − 1 gaps.')],
  'longest-common-subsequence': [q('If x[i] ≠ y[j], the LCS table takes…', ['L[i−1][j−1] + 1', 'max(L[i−1][j], L[i][j−1])', '0', 'L[i−1][j−1]'], 1, 'Drop the last character of one string or the other.')],
  'edit-distance': [q('What is the edit distance from "" to "abc"?', ['0', '1', '3', 'undefined'], 2, 'Three insertions.')],
  'bellman-ford': [q('How does Bellman–Ford detect a negative cycle?', ['A node is visited twice', 'An edge can still be relaxed after V − 1 rounds', 'The queue empties', 'A distance becomes 0'], 1, 'Shortest simple paths need at most V − 1 edges.')],
  strassen: [q('Strassen\'s exponent log₂ 7 ≈ 2.807 comes from…', ['seven half-size products instead of eight', 'seven additions', 'matrices of size 7', 'seven recursion levels'], 0, 'T(n) = 7T(n/2) + Θ(n²).')],
  'matrix-multiplication': [q('How many multiply-adds does the schoolbook method use for two 10 × 10 matrices?', ['100', '1 000', '10 000', '20'], 1, 'n³ = 1 000.')],
  'gaussian-elimination': [q('Why choose the largest absolute value as the pivot?', ['It is faster', 'To limit rounding errors', 'It makes the matrix symmetric', 'It is required for integers'], 1, 'Dividing by small pivots amplifies floating-point errors.')],
  'matrix-chain': [q('What does the dynamic program choose?', ['Which matrices to skip', 'Where to place the parentheses', 'The matrix sizes', 'The order of the matrices'], 1, 'The order of the matrices is fixed; only the grouping changes.')],
  'floyd-warshall': [q('What does iteration k of Floyd–Warshall allow?', ['Paths of at most k edges', 'Paths whose intermediate nodes are among the first k', 'Only paths through node k', 'Removing node k'], 1, 'D^(k) uses intermediate nodes 1 … k.')],
  'hungarian-assignment': [q('Why can a constant be subtracted from a whole row?', ['It changes nothing at all', 'Every assignment uses exactly one cell of that row, so all costs shift equally', 'Rows are independent', 'It makes the matrix square'], 1, 'The best assignment stays the best.')],
  'edmonds-karp': [q('What does Edmonds–Karp choose that plain Ford–Fulkerson does not?', ['The longest path', 'The shortest augmenting path (by BFS)', 'A random path', 'The path with most capacity'], 1, 'Shortest paths bound the number of augmentations by O(VE).')],
  'knapsack-01': [q('Why is the O(nW) knapsack algorithm called pseudo-polynomial?', ['It is approximate', 'W is a number, and its size in bits is log W, so nW is exponential in the input size', 'It uses randomness', 'It only works for small n'], 1, 'Doubling the bits of W squares the table size.')],
  'coin-change': [q('With coins {1, 3, 4}, how many coins does greedy use for 6, and how many does the DP use?', ['3 and 2', '2 and 2', '3 and 3', '2 and 3'], 0, 'Greedy picks 4 + 1 + 1; the optimum is 3 + 3.')],
  'subset-sum': [q('Why is the inner loop run from the target downwards?', ['For speed', 'So each number is used at most once', 'To find the smallest subset', 'It makes no difference'], 1, 'Going upwards would let the same number be added again in the same pass.')],
  'fibonacci-recursive': [q('How many times does naive fib(6) compute fib(2)?', ['1', '3', '5', '8'], 2, 'fib(2) appears F(5) = 5 times in the call tree.')],
  'tower-of-hanoi': [q('How many moves are needed for 10 disks?', ['100', '512', '1 023', '1 024'], 2, '2¹⁰ − 1.')],
  'power-set': [q('How many subsets does a set of 10 elements have?', ['10', '100', '1 024', '3 628 800'], 2, '2¹⁰.')],
  'held-karp': [q('What does Held–Karp store for each subset S and city k?', ['The tour length', 'The cheapest path from the start through exactly S, ending at k', 'The number of tours', 'The nearest neighbour'], 1, 'Order inside S no longer matters, which is what removes the factorial.')],
  'sudoku-backtracking': [q('What happens when no digit fits the current empty cell?', ['The solver guesses randomly', 'It returns failure so the previous cell tries its next digit', 'It clears the board', 'It skips the cell'], 1, 'That is backtracking.')],
  'graph-coloring': [q('Deciding whether a graph can be 3-coloured is…', ['solvable in linear time', 'NP-complete', 'always possible', 'possible only for trees'], 1, 'No polynomial algorithm is known.')],
  'permutations-heap': [q('How do consecutive permutations from Heap\'s algorithm differ?', ['By a rotation', 'By a single swap', 'By sorting', 'They share nothing'], 1, 'That makes it one of the cheapest ways to enumerate them.')],
  'n-queens': [q('Which two values identify the diagonals of square (r, c)?', ['r · c and r / c', 'r − c and r + c', 'r and c', 'r² + c²'], 1, 'All squares on one diagonal share r − c; on the other, r + c.')],
  'tsp-brute-force': [q('How many tours does brute force check for 10 cities (fixing the start)?', ['100', '1 024', '362 880', '3 628 800'], 2, '(10 − 1)! = 362 880.')],
  bogosort: [q('What is the expected number of shuffles for 6 distinct elements?', ['6', '36', '720', 'infinite'], 2, 'Each shuffle succeeds with probability 1/6! = 1/720.')],
  ackermann: [q('What is special about the Ackermann function?', ['It is not computable', 'It is computable but grows faster than any primitive recursive function', 'It is the fastest-growing function', 'It is only defined for m = 0'], 1, 'It always terminates, yet no fixed nest of for-loops can compute it.')],
};

// ---------- Worst-case count per Python line (CLRS style) ----------
// t: how many times the marked line runs; total: the resulting T(n).
export const LINE_COSTS = {
  'interval-scheduling': { lines: { sort: 'n \\log n', check: 'n', skip: '\\le n', take: '\\le n' }, total: 'T(n) = \\Theta(n \\log n) + \\Theta(n) = \\Theta(n \\log n)' },
  'dynamic-array': { lines: { full: 'n', grow: '\\lceil \\log_2 n \\rceil', copy: '< 2n', write: 'n' }, total: 'T(n) < 3n + O(\\log n) = \\Theta(n), \\text{ so } O(1) \\text{ per append}' },
  'bubble-sort': { lines: { outer: 'n - 1', compare: '\\tfrac{n(n-1)}{2}', swap: '\\le \\tfrac{n(n-1)}{2}', early: 'n - 1', done: '1' }, total: 'T(n) = c_1(n-1) + (c_2 + c_3)\\tfrac{n(n-1)}{2} + \\dots = \\Theta(n^2)' },
  'selection-sort': { lines: { outer: 'n - 1', compare: '\\tfrac{n(n-1)}{2}', newmin: '\\le \\tfrac{n(n-1)}{2}', swap: 'n - 1', done: '1' }, total: 'T(n) = \\Theta(n^2) \\text{ for every input}' },
  'insertion-sort': { lines: { outer: 'n - 1', key: 'n - 1', compare: '\\sum_{i=1}^{n-1} (t_i + 1)', shift: '\\sum t_i \\le \\tfrac{n(n-1)}{2}', insert: 'n - 1', done: '1' }, total: 'T(n) = \\Theta(n + I),\\ I = \\#\\text{inversions}' },
  'linear-search': { lines: { loop: 'n', check: 'n', found: '\\le 1', missing: '\\le 1' }, total: 'T(n) = c_1 n + c_2 n + O(1) = \\Theta(n)' },
  'binary-search': { lines: { loop: '\\lfloor \\log_2 n \\rfloor + 2', mid: '\\lfloor \\log_2 n \\rfloor + 1', found: '\\le 1', right: '\\le \\log_2 n', left: '\\le \\log_2 n', missing: '\\le 1' }, total: 'T(n) = \\Theta(\\log n)' },
  'jump-search': { lines: { step: '1', jump: '\\le \\sqrt{n}', scan: '\\le \\sqrt{n}', found: '\\le 1', missing: '\\le 1' }, total: 'T(n) \\le 2\\sqrt{n} = \\Theta(\\sqrt{n})' },
  'two-pointer-sum': { lines: { loop: 'n', sum: 'n - 1', inc: '\\le n - 1', dec: '\\le n - 1', found: '\\le 1', missing: '\\le 1' }, total: 'T(n) = \\Theta(n)' },
  kadane: { lines: { restart: '\\le n - 1', extend: '\\le n - 1', better: 'n - 1', done: '1' }, total: 'T(n) = \\Theta(n)' },
  'prefix-sums': { lines: { build: 'n', query: '1' }, total: 'T_{\\text{build}} = \\Theta(n),\\quad T_{\\text{query}} = \\Theta(1)' },
  'counting-sort': { lines: { init: '1', count: 'n', emit: 'k + 1', done: '1' }, total: 'T(n, k) = \\Theta(n + k)' },
  'euclid-gcd': { lines: { loop: '\\le \\log_\\varphi b + 2', step: '\\le \\log_\\varphi b + 1', done: '1' }, total: 'T = O(\\log \\min(a, b))' },
  'fast-power': { lines: { loop: '\\lfloor \\log_2 e \\rfloor + 2', mul: '\\le \\lfloor \\log_2 e \\rfloor + 1', square: '\\lfloor \\log_2 e \\rfloor + 1', done: '1' }, total: 'T(e) = \\Theta(\\log e)' },
  'trial-division': { lines: { loop: '\\le \\sqrt{n}', composite: '\\le 1', prime: '\\le 1' }, total: 'T(n) = O(\\sqrt{n})' },
  'fibonacci-iterative': { lines: { loop: 'n', step: 'n - 1', done: '1' }, total: 'T(n) = \\Theta(n)' },
  'matrix-multiplication': { lines: { i: 'n', mac: 'n^3', done: '1' }, total: 'T(n) = c \\cdot n^3 = \\Theta(n^3)' },
  'longest-common-subsequence': { lines: { match: '\\le nm', max: '\\le nm', trace: '\\le n + m', done: '1' }, total: 'T(n, m) = \\Theta(nm)' },
  'edit-distance': { lines: { base: 'n + 1', cell: 'nm', done: '1' }, total: 'T(n, m) = \\Theta(nm)' },
  'floyd-warshall': { lines: { k: 'V', check: 'V^3', update: '\\le V^3', done: '1' }, total: 'T(V) = \\Theta(V^3)' },
  'breadth-first-search': { lines: { pop: 'V', edge: '2E', discover: 'V - 1', done: '1' }, total: 'T = \\Theta(V + E)' },
  'tower-of-hanoi': { lines: { base: '2^n', first: '2^n - 1', move: '2^n - 1', second: '2^n - 1' }, total: 'T(n) = \\Theta(2^n)' },
  'fibonacci-recursive': { lines: { base: 'F_{n+1}', recurse: 'F_{n+1} - 1' }, total: 'T(n) = 2F_{n+1} - 1 = \\Theta(\\varphi^n)' },
  'power-set': { lines: { mask: '2^n', pick: '2^n' }, total: 'T(n) = \\Theta(n \\cdot 2^n)' },
  'knapsack-01': { lines: { skip: 'n(W + 1)', take: '\\le n(W + 1)', done: '1' }, total: 'T(n, W) = \\Theta(nW)' },
  'sieve-of-eratosthenes': { lines: { outer: '\\sqrt{n}', cross: '\\sum_{p \\le \\sqrt n} \\tfrac{n}{p} \\approx n \\ln \\ln n', collect: 'n + 1' }, total: 'T(n) = \\Theta(n \\log \\log n)' },
};
