// "This example in numbers": each algorithm's key formulas evaluated for the
// current input, next to what the run actually did.
// calc(input, run) -> [{ label, tex }]; run.m(marker) counts steps on a Python
// line marker, run.last(name) reads the latest value of a tracked variable.
import { sampleGraph, DAG, BF, FW } from './graphs.js';
import { SCC_G, LADDER_EDGES, FLOW_EDGES } from './graphs2.js';
import { PUZZLES } from './backtracking.js';

const lg = Math.log2;
const fl = Math.floor;
const ce = Math.ceil;

// Number in TeX: thin-space thousands, ∞, and at most `d` decimals.
export const num = (x, d = 2) => {
  if (x === Infinity) return '\\infty';
  if (typeof x === 'bigint') x = x.toString();
  if (typeof x === 'string') return x.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,');
  if (!Number.isFinite(x)) return '\\text{—}';
  if (Math.abs(x) >= 1e15) {
    const e = fl(Math.log10(Math.abs(x)));
    return `${(x / 10 ** e).toFixed(2)} \\times 10^{${e}}`;
  }
  const r = Number.isInteger(x) ? String(x) : String(Number(x.toFixed(d)));
  const [int, frac] = r.split('.');
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,') + (frac ? `.${frac}` : '');
};
const row = (label, tex) => ({ label, tex });
const fact = (n) => {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
};
const fib = (n) => {
  let [a, b] = [0, 1];
  for (let i = 0; i < n; i++) [a, b] = [b, a + b];
  return a;
};
const binom = (n, k) => {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
};
const harmonic = (n) => {
  let h = 0;
  for (let i = 1; i <= n; i++) h += 1 / i;
  return h;
};
const inversions = (a) => {
  let c = 0;
  for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) c++;
  return c;
};
const popcount = (x) => x.toString(2).split('').filter((b) => b === '1').length;
const nextPrime = (x) => {
  for (let p = x; ; p++) {
    let ok = p > 1;
    for (let d = 2; d * d <= p && ok; d++) if (p % d === 0) ok = false;
    if (ok) return p;
  }
};
const runText = (run, names) => names.reduce((s, n) => s + run.m(n), 0);
const graphVE = (V, E, extra = '') => row(`This graph has V = ${V} nodes and E = ${E} edges${extra}`, `V + E = ${V} + ${E} = ${V + E}`);

const sortingQuadratic = (name) => (v, run) => {
  const n = v.a.length;
  return [
    row(`n = ${n} elements, so the comparisons in the worst case are`, `\\frac{n(n-1)}{2} = \\frac{${n} \\cdot ${n - 1}}{2} = ${num((n * (n - 1)) / 2)}`),
    row(`This run made ${run.m('compare')} comparisons${name === 'bubble' ? ` and ${run.m('swap')} swaps` : ''}`, name === 'bubble' ? `\\text{swaps} = \\#\\text{inversions} = ${inversions(v.a)}` : `\\text{comparisons} = ${run.m('compare')}`),
    row('An n log n sort would need about', `n \\log_2 n = ${n} \\cdot ${num(lg(n))} \\approx ${num(n * lg(n), 0)}`),
  ];
};

export const CALCS = {
  'gauss-sum': ({ n }) => [
    row(`Closed form for n = ${n}`, `\\sum_{k=1}^{${n}} k = \\frac{${n} \\cdot ${n + 1}}{2} = ${num((n * (n + 1)) / 2)}`),
    row('Work', `\\text{loop: } ${n - 1} \\text{ additions} \\quad\\text{vs}\\quad \\text{formula: } 3 \\text{ operations}`),
  ],
  'power-of-two': ({ x }) => {
    const r = x & (x - 1);
    return [
      row('In binary', `${x} = ${x.toString(2)}_2,\\qquad ${x - 1} = ${(x - 1).toString(2)}_2`),
      row('The test', `${x} \\mathbin{\\&} ${x - 1} = ${r} \\;\\Rightarrow\\; ${r === 0 ? `${x} = 2^{${lg(x)}}` : '\\text{not a power of two}'}`),
    ];
  },
  'hash-table': (v, run) => {
    const n = v.keys.length;
    const m = nextPrime(Math.max(7, ce(n * 0.75)));
    const a = n / m;
    return [
      row(`${n} keys in ${m} buckets`, `\\alpha = \\frac{n}{m} = \\frac{${n}}{${m}} \\approx ${num(a)}`),
      row(`Bucket for ${v.lookup}`, `h(${v.lookup}) = ${v.lookup} \\bmod ${m} = ${((v.lookup % m) + m) % m}`),
      row(`Expected probes for a hit; this lookup used ${runText(run, ['scan', 'found'])}`, `1 + \\frac{\\alpha}{2} \\approx ${num(1 + a / 2)}`),
    ];
  },
  'lru-cache': (v, run) => {
    const gets = v.ops.filter(([o]) => o === 'get').length;
    const hits = run.m('hit');
    return [
      row(`${v.ops.length} operations, ${gets} of them gets`, `\\text{hit ratio} = \\frac{${hits}}{${gets}} ${gets ? `\\approx ${num(hits / gets)}` : ''}`),
      row('Work, whatever the capacity', `${v.ops.length} \\times O(1) = O(${v.ops.length})`),
    ];
  },
  'interpolation-search': (v, run) => {
    const n = v.a.length;
    const pos = v.a[n - 1] === v.a[0] ? 0 : fl(((v.target - v.a[0]) * (n - 1)) / (v.a[n - 1] - v.a[0]));
    return [
      row('First probe', `\\text{pos} = 0 + \\left\\lfloor \\frac{(${v.target} - ${v.a[0]}) \\cdot ${n - 1}}{${v.a[n - 1]} - ${v.a[0]}} \\right\\rfloor = ${pos}`),
      row(`Expected probes for n = ${n}; this run used ${run.m('probe')}`, `\\log_2 \\log_2 ${n} \\approx ${num(lg(lg(n)))}`),
      row('Binary search would need up to', `\\lfloor \\log_2 ${n} \\rfloor + 1 = ${fl(lg(n)) + 1}`),
    ];
  },
  'binary-search': (v, run) => {
    const n = v.a.length;
    return [
      row('First midpoint', `\\left\\lfloor \\frac{0 + ${n - 1}}{2} \\right\\rfloor = ${fl((n - 1) / 2)}`),
      row(`Worst case for n = ${n}; this run used ${run.m('mid')}`, `\\lfloor \\log_2 ${n} \\rfloor + 1 = ${fl(lg(n)) + 1} \\text{ comparisons}`),
      row('Linear search would need up to', `n = ${n}`),
    ];
  },
  'exponential-search': (v, run) => {
    const i = Math.max(1, v.a.findIndex((x) => x >= v.target));
    return [
      row(`The target sits near index ${i}, so the doubling probes are`, `\\lceil \\log_2 (${i} + 1) \\rceil = ${ce(lg(i + 1))}`),
      row(`Bound on comparisons; this run used ${runText(run, ['grow', 'mid'])}`, `2 \\lfloor \\log_2 ${i} \\rfloor + 1 = ${2 * fl(lg(i)) + 1}`),
    ];
  },
  'binary-search-tree': (v, run) => {
    const n = v.keys.length;
    let root = null;
    const depth = (t) => (t ? 1 + Math.max(depth(t.l), depth(t.r)) : 0);
    for (const k of v.keys) {
      if (!root) root = { k };
      else for (let c = root; ; ) {
        const d = k < c.k ? 'l' : 'r';
        if (!c[d]) {
          c[d] = { k };
          break;
        }
        c = c[d];
      }
    }
    return [
      row(`Height of this tree with n = ${n} keys`, `h = ${depth(root) - 1}`),
      row('Best and worst possible heights', `\\lfloor \\log_2 ${n} \\rfloor = ${fl(lg(n))} \\;\\le\\; h \\;\\le\\; n - 1 = ${n - 1}`),
      row(`This search compared with ${runText(run, ['step', 'found'])} nodes; random order expects about`, `2 \\ln ${n} \\approx ${num(2 * Math.log(n))}`),
    ];
  },
  'avl-tree': (v, run) => {
    const n = v.keys.length;
    return [
      row(`Height after ${n} insertions (levels); ${run.last('rotations') ?? 0} rotations were needed`, `h = ${run.last('height') ?? '?'}`),
      row('The AVL guarantee', `h < 1.44 \\log_2 (${n} + 2) - 0.33 \\approx ${num(1.4405 * lg(n + 2) - 0.3277)}`),
      row('A plain BST on sorted keys would reach', `h = n = ${n}`),
    ];
  },
  'binary-heap-insert': (v, run) => {
    const n = v.heap.length + 1;
    return [
      row(`The heap now holds n = ${n} values, so at most`, `\\lfloor \\log_2 ${n} \\rfloor = ${fl(lg(n))} \\text{ swaps}`),
      row('This insertion needed', `${run.m('swap')} \\text{ swaps}`),
    ];
  },
  'fenwick-tree': (v) => {
    const n = v.a.length;
    const r = Math.min(v.r, n);
    const i = Math.min(v.i, n);
    let up = 0;
    for (let k = i; k <= n; k += k & -k) up++;
    return [
      row(`prefix(${r}) adds one cell per set bit of r`, `${r} = ${r.toString(2)}_2 \\;\\Rightarrow\\; ${popcount(r)} \\text{ steps}`),
      row(`Adding at ${i} climbs by the lowest set bit`, `\\text{lsb}(${i}) = ${i & -i},\\quad ${up} \\text{ cells updated}`),
      row(`Bound for n = ${n}`, `\\lfloor \\log_2 ${n} \\rfloor + 1 = ${fl(lg(n)) + 1}`),
    ];
  },
  'segment-tree': (v, run) => {
    const n = v.a.length;
    const r = Math.min(v.r, n - 1);
    const l = Math.min(v.l, r);
    const sum = v.a.slice(l, r + 1).reduce((s, x) => s + x, 0);
    return [
      row(`Range sum a[${l}..${r}]`, `${v.a.slice(l, r + 1).join(' + ')} = ${sum}`),
      row(`Nodes visited by the query (bound for n = ${n})`, `${runText(run, ['outside', 'inside', 'split'])} \\le 4 \\lceil \\log_2 ${n} \\rceil = ${4 * ce(lg(n))}`),
      row('Nodes in the tree', `2n - 1 = ${2 * n - 1}`),
    ];
  },
  'skip-list': (v, run) => {
    const n = v.keys.length;
    return [
      row(`About log₂ n lanes for n = ${n}`, `\\log_2 ${n} \\approx ${num(lg(n))}`),
      row(`Expected cost; this search moved right ${run.m('right')} times`, `\\le 2 \\log_2 ${n} \\approx ${num(2 * lg(n))}`),
    ];
  },
  'fast-power': ({ base, exp }, run) => {
    const bits = exp.toString(2);
    return [
      row('Exponent in binary', `${exp} = ${bits}_2 \\;(${bits.length} \\text{ bits}, ${popcount(exp)} \\text{ ones})`),
      row(`Multiplications; this run used ${run.last('multiplications')}`, `(${bits.length} - 1) + ${popcount(exp)} = ${bits.length - 1 + popcount(exp)}`),
      row('Naive repeated multiplication', `e - 1 = ${exp - 1}`),
      row('Result', `${base}^{${exp}} = ${num(String(BigInt(base) ** BigInt(exp)))}`),
    ];
  },
  'morris-counter': ({ n }, run) => [
    row('Final counter and estimate', `X = ${run.last('X') ?? '?'}, \\quad 2^{X} - 1 = ${run.last('estimate') ?? '?'}`),
    row(`An exact counter to n = ${n} needs`, `\\lceil \\log_2 (${n} + 1) \\rceil = ${Math.ceil(lg(n + 1))} \\text{ bits}`),
    row('The Morris counter needs about', `\\log_2 \\log_2 ${n} \\approx ${num(lg(Math.max(2, lg(n))), 1)} \\text{ bits}`),
  ],
  'misra-gries': ({ a, k }) => [
    row(`Threshold for n = ${a.length} and k = ${k}`, `\\frac{n}{k} = ${num(a.length / k, 1)}`),
    row('Counters kept', `k - 1 = ${k - 1}`),
    row('Most a counter can undercount', `\\frac{n}{k} = ${num(a.length / k, 1)}`),
  ],
  'count-min': ({ w }, run) => [
    row('Estimate and true count', `\\hat f = ${run.last('estimate') ?? '?'}, \\quad f = ${run.last('true count') ?? '?'}`),
    row(`Error bound with w = ${w} columns`, `\\varepsilon = e / w \\approx ${num(Math.E / Number(w))}`),
    row('Failure probability with d = 3 rows', `\\delta = e^{-3} \\approx ${num(Math.exp(-3), 3)}`),
  ],
  hyperloglog: ({ n, b }, run) => [
    row('Estimate against the true number of distinct items', `${run.last('estimate') ?? '?'} \\text{ vs } ${n}`),
    row(`Standard error with m = ${2 ** Number(b)} registers`, `\\frac{1.04}{\\sqrt{${2 ** Number(b)}}} \\approx ${num((104 / Math.sqrt(2 ** Number(b))), 0)}\\%`),
    row('An exact set would store', `${n} \\text{ items}`),
  ],
  'ski-rental': ({ B, D }, run) => [
    row('Paid online', `${run.last('paid') ?? '?'}`),
    row('With foresight', `\\min(D, B) = \\min(${D}, ${B}) = ${Math.min(D, B)}`),
    row('Worst possible ratio', `2 - \\frac{1}{B} = ${num(2 - 1 / B)}`),
  ],
  'paging-competitive': ({ k }, run) => [
    row('LRU faults', `${run.last('LRU faults') ?? '?'}`),
    row('Optimal faults (offline)', `${run.last('OPT faults') ?? '?'}`),
    row('LRU is guaranteed within', `k = ${k} \\text{ times the optimum (plus } k)`),
  ],
  'van-emde-boas': ({ x }, run) => [
    row(`Recursive calls for successor(${x})`, `${run.last('calls') ?? '?'}`),
    row('Levels for a universe of 256', `\\log_2 \\log_2 256 = 3`),
    row('A balanced search tree would take about', `\\log_2 n \\text{ steps}`),
  ],
  'extended-euclid': ({ a, b }, run) => [
    row('Division steps this run', `${run.m('quotient')}`),
    row('Lamé\'s bound on the steps', `\\le \\log_{\\varphi} \\min(a, b) + 1 \\approx ${num(Math.log(Math.min(a, b)) / Math.log(1.618) + 1, 1)}`),
    row('Bézout\'s identity found', `${run.last('gcd') ?? '?'} = (${run.last('s') ?? '?'}) \\cdot ${a} + (${run.last('t') ?? '?'}) \\cdot ${b}`),
  ],
  rsa: ({ p, q, e }, run) => {
    const n = p * q;
    return [
      row('Modulus', `n = ${p} \\cdot ${q} = ${n}, \\quad \\log_2 n \\approx ${num(lg(n), 1)} \\text{ bits}`),
      row('Modular multiplications to encrypt and decrypt', `${run.last('multiplications') ?? '?'}`),
      row('Naive powering would need about', `e + d \\approx ${e} + ${run.last('d') ?? '?'} \\text{ multiplications}`),
    ];
  },
  'miller-rabin': ({ n }, run) => [
    row('Bits of n', `\\log_2 ${n} \\approx ${num(lg(n), 1)}`),
    row('Modular multiplications this run', `${run.last('multiplications') ?? '?'}`),
    row('Trial division would try up to', `\\sqrt{n} \\approx ${num(Math.sqrt(n), 0)} \\text{ divisors}`),
  ],
  'euclid-gcd': ({ a, b }, run) => {
    const phi = (1 + Math.sqrt(5)) / 2;
    return [
      row(`Lamé's bound for min(a, b) = ${Math.min(a, b)}`, `\\log_\\varphi(\\sqrt5 \\cdot ${Math.min(a, b)}) \\approx ${num(Math.log(Math.sqrt(5) * Math.min(a, b)) / Math.log(phi))}`),
      row('Steps this run', `${run.m('step')}`),
    ];
  },
  'jump-search': (v, run) => {
    const n = v.a.length;
    const m = Math.max(1, fl(Math.sqrt(n)));
    return [
      row(`Block size for n = ${n}`, `m = \\lfloor \\sqrt{${n}} \\rfloor = ${m}`),
      row(`Worst case; this run used ${runText(run, ['jump', 'scan'])} steps`, `\\frac{n}{m} + m - 1 = \\frac{${n}}{${m}} + ${m} - 1 \\approx ${num(n / m + m - 1)}`),
    ];
  },
  'trial-division': ({ n }, run) => {
    const r = fl(Math.sqrt(n));
    let d = 2;
    while (d <= r && n % d) d++;
    return [
      row('Divisors to try', `2, \\dots, \\lfloor \\sqrt{${n}} \\rfloor = ${r} \\;\\Rightarrow\\; \\text{at most } ${Math.max(0, r - 1)}`),
      row(`Tried in this run: ${runText(run, ['loop', 'composite'])}`, d <= r ? `${n} = ${d} \\times ${n / d}` : `${n} \\text{ is prime}`),
    ];
  },
  'linear-search': (v, run) => {
    const n = v.a.length;
    return [
      row(`Average comparisons for a hit among n = ${n}`, `\\frac{n + 1}{2} = \\frac{${n + 1}}{2} = ${num((n + 1) / 2)}`),
      row('This run', `${run.m('check') + run.m('found')} \\text{ comparisons}`),
    ];
  },
  'two-pointer-sum': (v, run) => [row(`At most n − 1 steps for n = ${v.a.length}; this run took ${run.m('sum')}`, `n - 1 = ${v.a.length - 1}`)],
  'median-of-medians': (v, run) => {
    const n = v.a.length;
    const work = run.last('values scanned') ?? 0;
    return [
      row(`Values scanned this run for n = ${n}`, `${work}`),
      row('The recurrence bounds it by', `T(n) \\le 10n = ${10 * n}`),
      row('Quickselect with the worst pivots would compare', `\\tfrac{n(n-1)}{2} = ${(n * (n - 1)) / 2}`),
    ];
  },
  'red-black-tree': (v, run) => {
    const n = v.keys.length;
    return [
      row(`Height after ${n} insertions; ${run.last('rotations') ?? 0} rotations and ${run.last('recolourings') ?? 0} recolourings were needed`, `h = ${run.last('height') ?? '?'}`),
      row('The red-black guarantee', `h \\le 2 \\log_2 (${n} + 1) \\approx ${num(2 * lg(n + 1))}`),
      row('An AVL tree guarantees', `h < 1.44 \\log_2 (${n} + 2) - 0.33 \\approx ${num(1.4405 * lg(n + 2) - 0.3277)}`),
    ];
  },
  'interval-scheduling': (v, run) => {
    const n = v.intervals.length;
    return [
      row(`Intervals checked in the scan, n = ${n}`, `${run.m('check')}`),
      row('Sorting them first costs about', `n \\log_2 n \\approx ${num(n * lg(n), 0)}`),
      row('Intervals chosen', `${run.m('take')}`),
    ];
  },
  'dynamic-array': (v, run) => {
    const n = v.n;
    const total = run.last('total work') ?? 0;
    return [
      row(`Writes plus copies for n = ${n} appends`, `${total}`),
      row('Work per append', `\\frac{${total}}{${n}} \\approx ${num(total / n)}`),
      row('With doubling it is always below', `3n = ${3 * n}`),
    ];
  },
  'boyer-moore': (v, run) => {
    const n = v.text.length;
    const m = v.pattern.length;
    return [
      row(`Character comparisons this run, n = ${n}, m = ${m}`, `${run.m('compare')}`),
      row('The naive search can need up to', `(n - m + 1)\\,m = ${Math.max(0, n - m + 1) * m}`),
      row('Best case, jumping m places each time', `\\approx \\tfrac{n}{m} = ${num(n / Math.max(1, m), 1)}`),
    ];
  },
  quickselect: (v, run) => {
    const n = v.a.length;
    return [
      row(`Comparisons this run for n = ${n}`, `${run.m('compare')}`),
      row('Expected with balanced pivots', `n + \\frac{n}{2} + \\frac{n}{4} + \\dots \\approx 2n = ${2 * n}`),
      row('Sorting first would cost about', `n \\log_2 n \\approx ${num(n * lg(n), 0)}`),
    ];
  },
  kadane: (v, run) => [
    row(`One pass over n = ${v.a.length} elements`, `n - 1 = ${v.a.length - 1} \\text{ updates}`),
    row('Best sum found', `\\max_i E_i = ${run.last('best') ?? '?'}`),
    row('Checking every subarray would take', `\\binom{n+1}{2} = ${binom(v.a.length + 1, 2)}`),
  ],
  'prefix-sums': (v) => {
    const r = Math.min(v.r, v.a.length - 1);
    const l = Math.min(v.l, r);
    const P = [0];
    v.a.forEach((x, i) => P.push(P[i] + x));
    return [
      row('Query', `\\sum_{k=${l}}^{${r}} a_k = P_{${r + 1}} - P_{${l}} = ${P[r + 1]} - ${P[l]} = ${P[r + 1] - P[l]}`),
      row('Cost', `\\text{build: } ${v.a.length} \\text{ additions},\\quad \\text{query: } 1 \\text{ subtraction}`),
    ];
  },
  'sliding-window-max': (v, run) => {
    const n = v.a.length;
    const k = Math.min(v.k, n);
    return [
      row(`Windows of size k = ${k} in n = ${n}`, `n - k + 1 = ${n - k + 1}`),
      row(`Deque work this run: ${run.m('push')} pushes, ${run.m('pop')} pops`, `\\le 2n = ${2 * n}`),
      row('Recomputing every window would take', `(n - k + 1)\\,k = ${(n - k + 1) * k}`),
    ];
  },
  'dutch-national-flag': (v, run) => [row(`Each step shrinks the unknown region by one: n = ${v.a.length}`, `${runText(run, ['zero', 'one', 'two'])} \\text{ steps}`)],
  'boyer-moore-majority': (v) => {
    const counts = {};
    v.a.forEach((x) => (counts[x] = (counts[x] || 0) + 1));
    const [top, c] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return [
      row(`Majority needs more than ⌊n/2⌋ of n = ${v.a.length}`, `\\left\\lfloor \\frac{${v.a.length}}{2} \\right\\rfloor = ${fl(v.a.length / 2)}`),
      row(`Most frequent value: ${top}`, `${c} ${c > fl(v.a.length / 2) ? '>' : '\\le'} ${fl(v.a.length / 2)}`),
    ];
  },
  'reservoir-sampling': (v) => {
    const n = v.a.length;
    const k = Math.min(v.k, n);
    return [
      row(`Every item ends up in the sample with probability`, `\\frac{k}{n} = \\frac{${k}}{${n}} = ${num(k / n)}`),
      row('The last item enters with probability', `\\frac{k}{n} = \\frac{${k}}{${n}}`),
    ];
  },
  'fibonacci-iterative': ({ n }) => {
    const phi = (1 + Math.sqrt(5)) / 2;
    return [
      row(`Additions for F${n}`, `n - 1 = ${Math.max(0, n - 1)}`),
      row("Binet's formula agrees", `F_{${n}} \\approx \\frac{\\varphi^{${n}}}{\\sqrt5} \\approx ${num(phi ** n / Math.sqrt(5))} \\;\\to\\; ${num(fib(n))}`),
    ];
  },
  'counting-sort': (v) => {
    const k = Math.max(...v.a);
    return [row(`n = ${v.a.length} values in 0…${k}`, `n + k + 1 = ${v.a.length} + ${k} + 1 = ${v.a.length + k + 1} \\text{ steps}`)];
  },
  'radix-sort': (v) => {
    const d = String(Math.max(...v.a)).length;
    return [
      row(`The largest value has d = ${d} digits`, `d \\text{ passes} = ${d}`),
      row('Work', `d\\,(n + b) = ${d} \\cdot (${v.a.length} + 10) = ${d * (v.a.length + 10)}`),
    ];
  },
  'bucket-sort': (v) => {
    const n = v.a.length;
    return [row(`n = ${n} values in k = 5 buckets`, `n + \\frac{n^2}{k} = ${n} + \\frac{${n * n}}{5} = ${num(n + (n * n) / 5)}`)];
  },
  kmp: (v, run) => [
    row(`n = ${v.text.length}, m = ${v.pattern.length}`, `\\text{comparisons} = ${run.last('comparisons') ?? '?'} \\le 2n + 2m = ${2 * v.text.length + 2 * v.pattern.length}`),
    row('Naive search could need up to', `(n - m + 1)\\,m = ${Math.max(0, v.text.length - v.pattern.length + 1) * v.pattern.length}`),
  ],
  'z-algorithm': (v, run) => {
    const L = v.text.length + v.pattern.length + 1;
    return [row(`|S| = m + 1 + n = ${L}`, `\\text{extensions} = ${run.m('extend')} \\le |S| = ${L}`)];
  },
  'rabin-karp': (v) => {
    const w = Math.max(0, v.text.length - v.pattern.length + 1);
    return [
      row(`Windows hashed for n = ${v.text.length}, m = ${v.pattern.length}`, `n - m + 1 = ${w}`),
      row('Expected spurious hits with q = 101', `\\frac{${w}}{101} \\approx ${num(w / 101)}`),
    ];
  },
  manacher: (v, run) => {
    const T = 2 * v.s.length + 1;
    return [
      row(`Padded length |T| = 2n + 1 = ${T}`, `\\text{expansions} = ${run.m('expand')} \\le |T| = ${T}`),
      row('Expanding around every centre could cost', `\\approx \\frac{n^2}{4} = ${num((v.s.length * v.s.length) / 4)}`),
    ];
  },
  trie: (v) => {
    const total = v.words.reduce((s, w) => s + w.length, 0);
    return [
      row(`${v.words.length} words with ${total} letters in total`, `\\text{nodes} \\le 1 + ${total} = ${total + 1}`),
      row(`Looking up "${String(v.prefix).toUpperCase()}"`, `L = ${v.prefix.length} \\text{ steps, whatever the number of words}`),
    ];
  },
  'breadth-first-search': () => [graphVE(7, 12), row('Each edge is seen from both ends', `V + 2E = 7 + 24 = 31 \\text{ steps}`)],
  'depth-first-search': () => [graphVE(7, 12), row('Each edge is seen from both ends', `V + 2E = 7 + 24 = 31 \\text{ steps}`)],
  'bipartite-check': (v) => [graphVE(8, LADDER_EDGES.length + (v.variant === 'odd' ? 1 : 0))],
  'topological-sort': () => [graphVE(DAG.nodes.length, DAG.edges.length), row('Every node is output once and every edge decremented once', `V + E = ${DAG.nodes.length + DAG.edges.length}`)],
  simplex: (v, run) => [
    row(`Pivots this run with m = ${v.rows.length} constraints and n = 2 variables`, `${run.m('pivot')}`),
    row('Optimal objective', `z = ${run.last('z') ?? '?'}`),
    row('Corners the region could have at most', `\\binom{m + n}{n} = \\binom{${v.rows.length + 2}}{2} = ${((v.rows.length + 2) * (v.rows.length + 1)) / 2}`),
  ],
  'bipartite-matching': (v, run) => [
    row('Pairs in the maximum matching', `|M| = ${run.last('matched') ?? '?'}`),
    row('Edges explored this run', `${run.last('edges explored') ?? '?'}`),
    row('The worst case for this graph', `V \\cdot E = 9 \\cdot 8 = 72`),
  ],
  'vertex-cover-approx': (v, run) => {
    const c = run.last('cover size') ?? 0;
    const m = run.last('matched edges') ?? 0;
    return [
      row('Cover found this run', `|C| = ${c}`),
      row('Matched edges, a lower bound on any cover', `|M| = ${m} \\le |C^*|`),
      row('So the cover is at most', `\\frac{|C|}{|M|} = ${m ? num(c / m) : 0} \\le 2 \\text{ times the optimum}`),
    ];
  },
  'set-cover-greedy': (v, run) => {
    const s = Math.max(...v.sets.map(([, x]) => x.length));
    let H = 0;
    for (let i = 1; i <= s; i++) H += 1 / i;
    return [
      row('Sets chosen by greedy', `${run.last('chosen') ?? '?'}`),
      row('Fewest sets that cover everything', `${run.last('optimum') ?? '?'}`),
      row(`Guarantee for the largest set size s = ${s}`, `H(${s}) = 1 + \\tfrac{1}{2} + \\dots + \\tfrac{1}{${s}} \\approx ${num(H)}`),
    ];
  },
  'tsp-mst-approx': (v, run) => {
    const len = run.last('length');
    const w = run.last('tree weight');
    const opt = run.last('optimum');
    return [
      row('Weight of the minimum spanning tree', `w(T) = ${w ?? '?'}`),
      row('Length of the tour found', `${len ?? '?'} \\le 2\\,w(T) = ${w != null ? num(2 * w, 1) : '?'}`),
      row('Shortest possible tour, by brute force', opt != null ? `\\mathrm{OPT} = ${opt}, \\text{ ratio } ${num(len / opt)}` : '\\text{too many cities to check}'),
    ];
  },
  'tarjan-scc': () => [graphVE(SCC_G.nodes.length, SCC_G.edges.length), row('A single search touches each node and edge once', `V + E = ${SCC_G.nodes.length + SCC_G.edges.length}`)],
  'kosaraju-scc': () => [graphVE(SCC_G.nodes.length, SCC_G.edges.length), row('Two searches plus a reversal', `3\\,(V + E) = ${3 * (SCC_G.nodes.length + SCC_G.edges.length)}`)],
  'union-find': (v) => {
    const n = Math.max(10, ...v.pairs.flat().map((x) => x + 1));
    return [
      row(`${v.pairs.length} unions on n = ${n} elements`, `O(m\\,\\alpha(n)) \\text{ with } \\alpha(${n}) = ${n < 4 ? 1 : n < 8 ? 2 : n < 2048 ? 3 : 4}`),
      row('Union by rank alone bounds tree height by', `\\lfloor \\log_2 ${n} \\rfloor = ${fl(lg(n))}`),
    ];
  },
  'floyd-cycle-detection': ({ tail, cyc }) => {
    const meet = tail === 0 ? cyc : cyc * ce(tail / cyc);
    return [
      row(`Tail μ = ${tail}, cycle λ = ${cyc}: the pointers meet after the first multiple of λ that is at least μ`, `i = ${meet}`),
      row('The second phase takes exactly μ steps', `\\mu = ${tail}`),
    ];
  },
  'sieve-of-eratosthenes': ({ n }, run) => [
    row(`Crossings predicted for n = ${n}; this run crossed ${run.m('cross')}`, `n \\ln \\ln n = ${n} \\cdot ${num(Math.log(Math.log(n)))} \\approx ${num(n * Math.log(Math.log(n)), 0)}`),
    row('Prime number theorem estimate', `\\pi(${n}) \\approx \\frac{${n}}{\\ln ${n}} \\approx ${num(n / Math.log(n), 1)}`),
  ],
  'merge-sort': (v) => {
    const n = v.a.length;
    const k = ce(lg(n));
    return [
      row(`Recursion depth for n = ${n}`, `\\lceil \\log_2 ${n} \\rceil = ${k}`),
      row('Worst-case comparisons', `n \\lceil \\log_2 n \\rceil - 2^{\\lceil \\log_2 n \\rceil} + 1 = ${n} \\cdot ${k} - ${2 ** k} + 1 = ${n * k - 2 ** k + 1}`),
      row('Bubble sort would need up to', `\\frac{n(n-1)}{2} = ${(n * (n - 1)) / 2}`),
    ];
  },
  'quick-sort': (v, run) => {
    const n = v.a.length;
    return [
      row(`Expected comparisons for n = ${n}; this run made ${run.m('compare')}`, `2(n + 1)H_n - 4n = 2 \\cdot ${n + 1} \\cdot ${num(harmonic(n))} - ${4 * n} \\approx ${num(2 * (n + 1) * harmonic(n) - 4 * n, 1)}`),
      row('Worst case (always the extreme pivot)', `\\frac{n(n-1)}{2} = ${(n * (n - 1)) / 2}`),
    ];
  },
  'heap-sort': (v) => {
    const n = v.a.length;
    return [
      row(`Building the heap for n = ${n}`, `\\le 2n = ${2 * n} \\text{ comparisons}`),
      row('Extracting', `\\approx 2 n \\log_2 n = ${num(2 * n * lg(n), 0)}`),
    ];
  },
  'longest-increasing-subsequence': (v, run) => {
    const n = v.a.length;
    return [
      row(`Binary-search comparisons this run for n = ${n}`, `${run.last('comparisons') ?? '?'} \\le n \\lceil \\log_2 (n + 1) \\rceil = ${n * ce(lg(n + 1))}`),
      row('The quadratic DP would compare', `\\frac{n(n-1)}{2} = ${(n * (n - 1)) / 2} \\text{ pairs}`),
    ];
  },
  'huffman-coding': (v, run) => {
    const N = v.text.length;
    const freq = {};
    for (const ch of v.text) freq[ch] = (freq[ch] || 0) + 1;
    const H = -Object.values(freq).reduce((s, f) => s + (f / N) * lg(f / N), 0);
    const bits = run.last('bits');
    return [
      row(`Entropy of these ${N} symbols (${Object.keys(freq).length} distinct)`, `H = -\\sum_s p_s \\log_2 p_s \\approx ${num(H, 3)} \\text{ bits per symbol}`),
      row('Huffman achieves', `\\frac{${bits}}{${N}} \\approx ${num(bits / N, 3)} \\;\\in\\; [H,\\ H + 1)`),
      row('Fixed 8-bit ASCII', `8 \\cdot ${N} = ${8 * N} \\text{ bits}`),
    ];
  },
  'convex-hull': (v) => {
    const n = v.n;
    return [
      row(`Sorting n = ${n} points`, `n \\log_2 n \\approx ${num(n * lg(n), 0)}`),
      row('Each point is pushed and popped at most once per sweep', `\\le 4n = ${4 * n} \\text{ stack operations}`),
    ];
  },
  'closest-pair': (v, run) => [
    row(`Distance checks this run for n = ${v.n}`, `${run.last('distance checks') ?? '?'}`),
    row('Checking every pair would take', `\\binom{${v.n}}{2} = ${binom(v.n, 2)}`),
  ],
  'sweep-line-intersection': (v, run) => [
    row(`Events for n = ${v.n} segments`, `2n = ${2 * v.n}`),
    row(`Pair tests this run: ${run.last('tests') ?? 0}; testing all pairs would take`, `\\binom{${v.n}}{2} = ${binom(v.n, 2)}`),
  ],
  fft: (v) => {
    let n = 1;
    while (n < v.a.length) n *= 2;
    return [
      row(`Padded length n = ${n}: butterflies`, `\\frac{n}{2} \\log_2 n = \\frac{${n}}{2} \\cdot ${lg(n)} = ${(n / 2) * lg(n)}`),
      row('The direct DFT would multiply', `n^2 = ${n * n} \\text{ times}`),
    ];
  },
  dijkstra: (v) => {
    const g = sampleGraph(v.weights);
    return [graphVE(g.nodes.length, g.edges.length), row('With a binary heap', `(V + E) \\log_2 V = 19 \\cdot ${num(lg(7))} \\approx ${num(19 * lg(7), 0)}`)];
  },
  'a-star': (v, run) => {
    const rows = (v.maze || []).length;
    const cols = rows ? v.maze[0].length : 0;
    return [
      row(`Grid of ${rows} × ${cols} cells`, `V = ${rows * cols}`),
      row('Cells expanded this run', `${run.last('expanded') ?? '?'} \\text{ of } ${rows * cols}`),
    ];
  },
  'prim-mst': (v, run) => [graphVE(7, 12), row(`A spanning tree has V − 1 edges; total weight ${run.last('tree weight')}`, `E \\log_2 V = 12 \\cdot ${num(lg(7))} \\approx ${num(12 * lg(7), 0)}`)],
  'kruskal-mst': (v, run) => [graphVE(7, 12), row(`Sorting the edges dominates; total weight ${run.last('tree weight')}`, `E \\log_2 E = 12 \\cdot ${num(lg(12))} \\approx ${num(12 * lg(12), 0)}`)],
  'boruvka-mst': (v, run) => [graphVE(7, 12), row(`Rounds this run: ${run.last('rounds') ?? '?'}`, `\\le \\lceil \\log_2 7 \\rceil = 3`)],
  karatsuba: (v, run) => {
    const n = Math.max(String(v.x).length, String(v.y).length);
    return [
      row(`n = ${n} digits`, `3^{\\lceil \\log_2 ${n} \\rceil} = ${3 ** ce(lg(n))} \\quad\\text{vs}\\quad n^2 = ${n * n}`),
      row('Small multiplications this run', `${run.last('single-digit multiplications') ?? '?'}`),
      row('Check', `${v.x} \\times ${v.y} = ${num(String(BigInt(v.x) * BigInt(v.y)))}`),
    ];
  },
  'bubble-sort': sortingQuadratic('bubble'),
  'selection-sort': sortingQuadratic('selection'),
  'insertion-sort': (v, run) => {
    const n = v.a.length;
    const I = inversions(v.a);
    return [
      row(`This array has I inversions (pairs out of order)`, `I = ${I} \\;\\le\\; \\binom{${n}}{2} = ${binom(n, 2)}`),
      row(`Shifts made = I: this run shifted ${run.m('shift')} times`, `T = \\Theta(n + I) = \\Theta(${n} + ${I})`),
      row('Expected for a random order', `\\frac{n(n-1)}{4} = ${num((n * (n - 1)) / 4)}`),
    ];
  },
  'shell-sort': (v, run) => {
    const n = v.a.length;
    const gaps = [];
    for (let g = fl(n / 2); g > 0; g = fl(g / 2)) gaps.push(g);
    return [
      row(`Gaps for n = ${n}`, gaps.join(',\\ ')),
      row(`Comparisons this run: ${run.m('compare')}`, `n^{3/2} \\approx ${num(n ** 1.5, 0)},\\quad \\frac{n(n-1)}{2} = ${(n * (n - 1)) / 2}`),
    ];
  },
  'naive-string-search': (v, run) => {
    const n = v.text.length;
    const m = v.pattern.length;
    return [row(`n = ${n}, m = ${m}: comparisons this run ${run.last('comparisons') ?? '?'}`, `\\le (n - m + 1)\\,m = ${Math.max(0, n - m + 1) * m}`)];
  },
  'longest-palindrome': (v, run) => [row(`Centres for n = ${v.s.length}`, `2n - 1 = ${2 * v.s.length - 1},\\quad \\text{expansions} = ${run.m('expand')}`)],
  'longest-common-subsequence': (v) => [row(`Table for |x| = ${v.x.length}, |y| = ${v.y.length}`, `(n + 1)(m + 1) = ${v.x.length + 1} \\cdot ${v.y.length + 1} = ${(v.x.length + 1) * (v.y.length + 1)} \\text{ cells}`)],
  'edit-distance': (v) => [row(`Table for |x| = ${v.x.length}, |y| = ${v.y.length}`, `(n + 1)(m + 1) = ${(v.x.length + 1) * (v.y.length + 1)} \\text{ cells, } nm = ${v.x.length * v.y.length} \\text{ computed}`)],
  'bellman-ford': (v, run) => [
    graphVE(BF.nodes.length, BF.edges.length),
    row(`At most V − 1 rounds of E relaxations; this run tried ${runText(run, ['edge', 'relax'])}`, `(V - 1)\\,E = ${BF.nodes.length - 1} \\cdot ${BF.edges.length} = ${(BF.nodes.length - 1) * BF.edges.length}`),
  ],
  strassen: (v) => {
    const n = Number(v.n);
    return [row(`Scalar multiplications for n = ${n}`, `7^{\\log_2 ${n}} = ${7 ** lg(n)} \\quad\\text{vs}\\quad n^3 = ${n ** 3}`)];
  },
  'matrix-multiplication': ({ n }) => [row(`Multiply-adds for n = ${n}`, `n^3 = ${n}^3 = ${n ** 3}`), row('Strassen would use', `n^{\\log_2 7} \\approx ${num(n ** lg(7), 1)}`)],
  'gaussian-elimination': ({ n }, run) => [
    row(`Elimination for n = ${n} unknowns`, `\\approx \\frac{n^3}{3} = ${num(n ** 3 / 3, 1)} \\text{ multiply-adds}`),
    row('Counted this run, including back-substitution', `${run.last('multiply-adds') ?? '?'}`),
  ],
  'matrix-chain': (v, run) => {
    const n = v.dims.length - 1;
    return [
      row(`${n} matrices: table cells above the diagonal`, `\\frac{n(n-1)}{2} = ${(n * (n - 1)) / 2}`),
      row('Split points tried', `\\frac{n^3 - n}{6} = ${(n ** 3 - n) / 6} = ${runText(run, ['split', 'better'])}`),
      row('Ways to parenthesise', `C_{n-1} = ${binom(2 * n - 2, n - 1) / n}`),
    ];
  },
  'floyd-warshall': () => {
    const V = FW.nodes.length;
    return [row(`V = ${V} nodes`, `V^3 = ${V ** 3} \\text{ updates,}\\quad V^2 = ${V * V} \\text{ distances}`)];
  },
  'hungarian-assignment': ({ n }) => [row(`n = ${n} workers and jobs`, `n! = ${num(fact(n))} \\text{ possible assignments,}\\quad n^3 = ${n ** 3}`)],
  'edmonds-karp': (v, run) => {
    const V = 6;
    const E = FLOW_EDGES.length;
    return [
      row(`V = ${V}, E = ${E}`, `VE^2 = ${V} \\cdot ${E}^2 = ${V * E * E}`),
      row(`Augmenting paths this run: ${run.last('augmentations') ?? '?'}`, `\\text{max flow} = ${run.last('max flow') ?? '?'}`),
    ];
  },
  'knapsack-01': (v) => {
    const n = Math.min(v.w.length, v.v.length);
    return [
      row(`n = ${n} items, W = ${v.W}`, `(n + 1)(W + 1) = ${n + 1} \\cdot ${v.W + 1} = ${(n + 1) * (v.W + 1)} \\text{ cells}`),
      row('Trying every subset instead', `2^n = ${2 ** n}`),
      row('W written in binary takes', `\\lceil \\log_2 (${v.W} + 1) \\rceil = ${ce(lg(v.W + 1))} \\text{ bits}`),
    ];
  },
  'coin-change': (v) => [row(`Amount A = ${v.amount}, ${v.coins.length} coin types`, `A \\cdot |C| = ${v.amount} \\cdot ${v.coins.length} = ${v.amount * v.coins.length} \\text{ checks}`)],
  'subset-sum': (v) => [
    row(`n = ${v.nums.length} numbers, T = ${v.target}`, `n\\,(T + 1) = ${v.nums.length * (v.target + 1)} \\text{ cells}`),
    row('Trying every subset instead', `2^n = ${2 ** v.nums.length}`),
  ],
  'fibonacci-recursive': ({ n }, run) => [
    row(`Calls for fib(${n})`, `2F_{${n + 1}} - 1 = 2 \\cdot ${fib(n + 1)} - 1 = ${2 * fib(n + 1) - 1}`),
    row('Counted this run', `${run.last('calls') ?? '?'}`),
    row('The iterative version needs', `n - 1 = ${Math.max(0, n - 1)} \\text{ additions}`),
  ],
  'tower-of-hanoi': ({ n }) => [
    row(`Moves for n = ${n} disks`, `2^{${n}} - 1 = ${2 ** n - 1}`),
    row('The smallest disk moves', `2^{n-1} = ${2 ** (n - 1)} \\text{ times}`),
  ],
  'power-set': ({ items }) => [row(`${items.length} items`, `2^{${items.length}} = ${2 ** items.length} \\text{ subsets}`)],
  'held-karp': ({ n }) => [
    row(`n = ${n} cities: table entries`, `(n - 1)\\,2^{n-2} = ${(n - 1) * 2 ** (n - 2)}`),
    row('Work', `n^2 2^n = ${num(n * n * 2 ** n)} \\quad\\text{vs}\\quad (n - 1)! = ${num(fact(n - 1))}`),
  ],
  'sudoku-backtracking': (v, run) => {
    const m = (PUZZLES[v.puzzle] || PUZZLES.few).filter((x) => x === 0).length;
    return [
      row(`${m} empty cells`, `9^{${m}} \\approx 10^{${num(m * Math.log10(9), 1)}} \\text{ assignments without pruning}`),
      row('Placements tried this run', `${run.last('placements') ?? '?'}`),
    ];
  },
  'graph-coloring': ({ m }, run) => [row(`m = ${m} colours, V = 7 nodes`, `m^V = ${m}^7 = ${num(m ** 7)} \\text{ colourings;}\\quad \\text{tried: } ${run.last('assignments') ?? '?'}`)],
  'permutations-heap': ({ items }) => [row(`n = ${items.length}`, `n! = ${fact(items.length)} \\text{ orderings, } ${fact(items.length) - 1} \\text{ swaps}`)],
  'n-queens': ({ n }, run) => [
    row(`n = ${n}`, `n! = ${num(fact(n))} \\text{ queen placements without pruning}`),
    row('Placements tried this run', `${run.last('placements') ?? '?'}`),
  ],
  'tsp-brute-force': ({ n }) => [
    row(`n = ${n} cities, start fixed`, `(n - 1)! = ${fact(n - 1)} \\text{ tours}`),
    row('Distinct up to direction', `\\frac{(n - 1)!}{2} = ${fact(n - 1) / 2}`),
  ],
  bogosort: (v, run) => [
    row(`n = ${v.a.length}`, `\\mathbb{E}[\\text{shuffles}] = n! = ${fact(v.a.length)}`),
    row('This run needed', `${run.last('shuffles') ?? '?'} \\text{ shuffles}`),
  ],
  ackermann: ({ m, n }, run) => {
    const value = [n + 1, n + 2, 2 * n + 3, 2 ** (n + 3) - 3][m];
    const form = ['n + 1', 'n + 2', '2n + 3', '2^{n+3} - 3'][m];
    return [
      row(`A(${m}, n) = ${form}`, `A(${m}, ${n}) = ${num(value)}`),
      row('Calls this run', `${run.last('calls') ?? '?'}`),
    ];
  },
};

// Stats over a run's frames for the calculators.
export function runStats(frames) {
  const counts = {};
  for (const f of frames) for (const l of [f.line].flat()) if (l) counts[l] = (counts[l] || 0) + 1;
  return {
    steps: frames.length,
    m: (name) => counts[name] || 0,
    last: (name) => {
      for (let i = frames.length - 1; i >= 0; i--) if (frames[i].vars && name in frames[i].vars) return frames[i].vars[name];
      return undefined;
    },
  };
}
