// Bounds over all inputs of size n: at least Ω(best case), at most O(worst case).
// A best case written with Θ is its own lower bound. A best case that is only
// an upper bound (O) needs an explicit lower bound here: these are the
// "must at least read the input" bounds.
const LOWER = {
  dijkstra: 'V + E',
  'prim-mst': 'V + E',
  'boruvka-mst': 'V + E',
  'a-star': 'd',
  'hungarian-assignment': 'n^2',
  'edmonds-karp': 'E',
  'n-queens': 'n',
  'longest-increasing-subsequence': 'n',
  'heap-sort': 'n',
  'interval-scheduling': 'n',
};

// Body of a bound: '\\Theta(n \\log n)' -> 'n \\log n'; null when not a bound.
const body = (tex) => {
  const m = /^(?:\\Theta|O)\((.*)\)$/.exec(String(tex).trim());
  return m ? m[1] : null;
};

// Which curve of the growth chart a bound follows, when it is a single one.
const CURVE = {
  1: 'const',
  '\\log \\log n': 'loglog',
  '\\log n': 'log',
  '\\log e': 'log',
  '\\log i': 'log',
  '\\log \\min(a,b)': 'log',
  '\\sqrt{n}': 'sqrt',
  n: 'linear',
  d: 'linear',
  m: 'linear',
  E: 'linear',
  L: 'linear',
  'V + E': 'linear',
  'n + m': 'linear',
  'n + k': 'linear',
  'd(n + b)': 'linear',
  '\\mu + \\lambda': 'linear',
  'n \\log n': 'nlogn',
  'k \\log k': 'nlogn',
  'n^{1.585}': 'subquad',
  'n^2': 'quad',
  nm: 'quad',
  'n^{2.807}': 'subcubic',
  'n^3': 'cubic',
  'V^3': 'cubic',
  '2^n': 'exp',
  '\\varphi^n': 'exp',
  '9^m': 'exp',
  'm^V': 'exp',
  'n 2^n': 'exp',
  'n^2 2^n': 'exp',
  'n!': 'fact',
  'n \\cdot n!': 'fact',
};

export function bounds(algo) {
  const { best, average, worst } = algo.complexity;
  const lower = String(best).startsWith('\\Theta') ? body(best) : LOWER[algo.id] || null;
  const upper = body(worst);
  const tight = lower != null && lower === upper;
  let tex = null;
  if (tight) tex = `\\Theta(${lower})`;
  else if (lower && upper) tex = `\\Omega(${lower}),\\ O(${upper})`;
  else if (lower) tex = `\\Omega(${lower})`;
  else if (upper) tex = `O(${upper})`;
  // Chart curves: a bound with no single curve of its own (V·E, n·W, …) falls
  // back to the algorithm's class.
  const low = lower == null ? null : CURVE[lower] || (tight ? algo.cls : null);
  const high = upper == null ? null : CURVE[upper] || algo.cls;
  // The average case, drawn as its own curve: Θ when tight, else O.
  const avg = body(average);
  const mid = avg == null ? null : CURVE[avg] || null;
  const midSym = String(average).startsWith('\\Theta') ? 'Θ' : 'O';
  return { lower, upper, tight, tex, low, high, avg, mid, midSym };
}
