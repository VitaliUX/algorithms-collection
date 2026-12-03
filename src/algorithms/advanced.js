// Graduate-course material: streaming sketches (Morris, Misra–Gries,
// Count-Min, HyperLogLog), online algorithms (ski rental, paging) and the
// van Emde Boas tree. Random choices use a seeded generator, so a run is
// repeatable and its share link replays the same steps.
import { createTrace, bars, grid, range, wrapRows, wrapKey } from '../lib/trace.js';
import { arrayField, rand, randInts, pick } from './util.js';

const cell = (r, c) => `${r},${c}`;

// mulberry32: a small, decent seeded generator.
const seeded = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/* ---------- Morris approximate counter ---------- */

export const morris = {
  id: 'morris-counter',
  name: 'Morris approximate counter',
  category: 'Streaming',
  cls: 'linear',
  summary: 'Counts up to n events in about log log n bits by incrementing a small counter only with probability 2^−X.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n)', worst: '\\Theta(n)', space: 'O(\\log \\log n)' },
  description: [
    'An exact counter up to $n$ needs $\\log_2 n$ bits. Robert Morris (1978) needed to count many events in 8-bit registers, so he stored only the rough exponent $X$ of the count. On each event a coin with probability $2^{-X}$ is flipped, and $X$ grows by one only when it comes up heads. The estimate is $2^X - 1$.',
    'The estimate is unbiased: its expected value is exactly the true count. One counter still wobbles a lot, so practical versions average several independent counters or use a base closer to 1. Storing $X \\approx \\log_2 n$ takes only $\\log_2 \\log_2 n$ bits, which is the whole point. The time is one coin flip per event, $\\Theta(n)$ for a stream of $n$ events.',
  ],
  formulas: [
    { label: 'Increment rule', tex: '\\Pr[X \\leftarrow X + 1] = 2^{-X}' },
    { label: 'Unbiased estimate', tex: '\\mathbb{E}\\big[2^{X} - 1\\big] = n' },
    { label: 'Space', tex: 'X \\approx \\log_2 n \\ \\Rightarrow\\ \\lceil \\log_2 \\log_2 n \\rceil \\text{ bits}' },
  ],
  python: `
import random

def morris(events):
    x = 0
    for _ in range(events):
        if random.random() < 2 ** -x:                    #@coin
            x += 1                                       #@bump
    return x, 2 ** x - 1                                 #@estimate
`,
  input: {
    fields: [
      { key: 'n', label: 'Events n', type: 'number', min: 1, max: 600 },
      { key: 'seed', label: 'Random seed', type: 'number', min: 1, max: 9999 },
    ],
    initial: { n: 300, seed: 7 },
    generate: () => ({ n: rand(100, 600), seed: rand(1, 9999) }),
  },
  run({ n, seed = 7 }) {
    const t = createTrace();
    const rng = seeded(seed);
    let x = 0;
    const table = (states = {}) =>
      grid([[0], [x], [2 ** x - 1], [Math.max(1, Math.ceil(Math.log2(Math.max(1, x + 1))))]], { rowLabels: ['true count', 'counter X', 'estimate 2^X − 1', 'bits for X'], states, cellSize: 'wide' });
    const show = (i, states, note, line) => {
      const v = table(states);
      v.rows[0][0] = i;
      t.step({ views: [v], note, line, vars: { events: i, X: x, estimate: 2 ** x - 1 } });
    };
    show(0, {}, 'Start with X = 0. The first event always increments it.', 'coin');
    for (let i = 1; i <= n; i++) {
      const p = 2 ** -x;
      if (rng() < p) {
        x++;
        show(i, { [cell(1, 0)]: 'found', [cell(2, 0)]: 'found' }, `Event ${i}: the coin with probability 1/${2 ** (x - 1)} came up heads, so X becomes ${x} and the estimate ${2 ** x - 1}.`, ['coin', 'bump']);
      } else show(i, {}, `Event ${i}: a coin with probability 1/${2 ** x} came up tails. X stays ${x}.`, 'coin');
    }
    const est = 2 ** x - 1;
    show(n, { [cell(2, 0)]: 'found' }, `After ${n} events X = ${x}, so the estimate is ${est}. An exact counter would need ${Math.ceil(Math.log2(n + 1))} bits; X fits in ${Math.max(1, Math.ceil(Math.log2(x + 1)))}.`, 'estimate');
    return t.finish();
  },
};

/* ---------- Misra–Gries heavy hitters ---------- */

export const misraGries = {
  id: 'misra-gries',
  name: 'Misra–Gries heavy hitters',
  category: 'Streaming',
  cls: 'linear',
  summary: 'Finds every value that makes up more than 1/k of a stream in one pass, using only k − 1 counters.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n)', worst: '\\Theta(n)', space: 'O(k)' },
  description: [
    'Misra and Gries (1982) generalise the Boyer–Moore majority vote. Keep at most $k - 1$ counters. A value that already has a counter increments it; a new value takes a free counter; and when all counters are taken, every counter drops by one instead, which in effect cancels $k$ different values against each other.',
    'Each cancellation removes $k$ items from the stream\'s count, so it can happen at most $n/k$ times. A value that occurs more than $n/k$ times therefore cannot be cancelled out completely and is still in the table at the end. The table can also hold false candidates, so a second pass checks the real counts. Each counter undercounts by at most $n/k$.',
  ],
  formulas: [
    { label: 'Guarantee for every value $v$', tex: 'f_v - \\frac{n}{k} \\le \\hat f_v \\le f_v' },
    { label: 'Heavy hitters survive', tex: 'f_v > \\frac{n}{k} \\ \\Rightarrow\\ \\hat f_v > 0' },
    { label: 'Boyer–Moore majority is the case', tex: 'k = 2' },
  ],
  python: `
def misra_gries(stream, k):
    counters = {}
    for x in stream:
        if x in counters:
            counters[x] += 1                             #@hit
        elif len(counters) < k - 1:
            counters[x] = 1                              #@new
        else:
            for key in list(counters):
                counters[key] -= 1                       #@cancel
                if counters[key] == 0:
                    del counters[key]
    return counters
`,
  input: {
    fields: [arrayField({ maxLen: 24, max: 9 }), { key: 'k', label: 'k (find values above n/k)', type: 'number', min: 2, max: 6 }],
    initial: { a: [3, 1, 3, 2, 4, 3, 1, 3, 5, 1, 3, 6, 1, 3, 2, 1, 7, 3], k: 3 },
    generate: () => ({ a: range(rand(14, 22)).map(() => (Math.random() < 0.5 ? pick([2, 5]) : rand(1, 9))), k: rand(2, 4) }),
  },
  run({ a, k }) {
    const t = createTrace();
    const counters = new Map();
    const n = a.length;
    const table = (states = {}) => grid([[...counters.keys()].length ? [...counters.keys()] : [null], [...counters.values()].length ? [...counters.values()] : [null]], { title: `Counters (at most ${k - 1})`, rowLabels: ['value', 'count'], states });
    const stream = (i, s) => bars(a, { ...Object.fromEntries(range(i).map((j) => [j, 'dim'])), [i]: s }, { i });
    for (let i = 0; i < n; i++) {
      const x = a[i];
      if (counters.has(x)) {
        counters.set(x, counters.get(x) + 1);
        const c = [...counters.keys()].indexOf(x);
        t.step({ views: [stream(i, 'found'), table({ [cell(1, c)]: 'found' })], note: `${x} already has a counter: increment it to ${counters.get(x)}.`, line: 'hit', vars: { i, counters: counters.size } });
      } else if (counters.size < k - 1) {
        counters.set(x, 1);
        const c = [...counters.keys()].indexOf(x);
        t.step({ views: [stream(i, 'swap'), table({ [cell(0, c)]: 'swap', [cell(1, c)]: 'swap' })], note: `${x} takes a free counter.`, line: 'new', vars: { i, counters: counters.size } });
      } else {
        for (const key of [...counters.keys()]) {
          counters.set(key, counters.get(key) - 1);
          if (!counters.get(key)) counters.delete(key);
        }
        t.step({ views: [stream(i, 'bad'), table()], note: `All counters are taken: ${x} cancels one occurrence of each counted value.`, line: 'cancel', vars: { i, counters: counters.size } });
      }
    }
    const real = Object.fromEntries([...counters.keys()].map((v) => [v, a.filter((y) => y === v).length]));
    const heavy = Object.keys(real).filter((v) => real[v] > n / k);
    t.step({
      views: [bars(a, Object.fromEntries(a.map((y, j) => [j, heavy.includes(String(y)) ? 'found' : 'dim']))), table()],
      note: heavy.length ? `Candidates ${[...counters.keys()].join(', ')}. A second pass counts them: ${heavy.join(', ')} occur more than n/k = ${(n / k).toFixed(1)} times.` : `Candidates ${[...counters.keys()].join(', ') || '—'}. A second pass shows that no value occurs more than n/k = ${(n / k).toFixed(1)} times.`,
      line: 'hit',
      vars: { candidates: [...counters.keys()].join(', ') || '—', heavy: heavy.join(', ') || '—' },
    });
    return t.finish();
  },
};

/* ---------- Count-Min sketch ---------- */

const P = 2147483647;
const hashWord = (w) => {
  let v = 0;
  for (const ch of w) v = (v * 31 + ch.charCodeAt(0)) % P;
  return v;
};
const SEEDS = [
  [3, 7],
  [11, 5],
  [17, 13],
];
const mulMod = (a, b) => Number((BigInt(a) * BigInt(b)) % BigInt(P));

export const countMin = {
  id: 'count-min',
  name: 'Count-Min sketch',
  category: 'Streaming',
  cls: 'linear',
  summary: 'Estimates how often each item appears in a stream with a small table of counters and a few hash functions; it can overcount but never undercounts.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n)', worst: '\\Theta(n)', space: 'O(w \\cdot d)' },
  description: [
    'A Count-Min sketch (Cormode and Muthukrishnan, 2005) is a table of $d$ rows of $w$ counters, one hash function per row. Each item in the stream adds 1 to one counter in every row, the one its hash picks. To estimate an item\'s count, read its $d$ counters and take the smallest.',
    'Other items that hash to the same counter only ever add to it, so every counter overestimates and the minimum is the least wrong. With $w = \\lceil e/\\varepsilon \\rceil$ and $d = \\lceil \\ln(1/\\delta) \\rceil$, the estimate exceeds the true count by more than $\\varepsilon n$ with probability at most $\\delta$, whatever the number of distinct items. Each item costs $d$ hash evaluations, which is constant here with $d = 3$.',
  ],
  formulas: [
    { label: 'Update and query', tex: 'C[r][h_r(x)] \\mathrel{+}= 1, \\qquad \\hat f_x = \\min_{r} C[r][h_r(x)]' },
    { label: 'Never too small', tex: '\\hat f_x \\ge f_x' },
    { label: 'Error bound', tex: '\\Pr\\big[\\hat f_x > f_x + \\varepsilon n\\big] \\le \\delta \\quad \\text{with } w = \\lceil e/\\varepsilon \\rceil,\\ d = \\lceil \\ln(1/\\delta) \\rceil' },
  ],
  python: `
P = 2147483647

def h(word):
    v = 0
    for ch in word:
        v = (v * 31 + ord(ch)) % P
    return v

def count_min(stream, query, w=8, seeds=((3, 7), (11, 5), (17, 13))):
    table = [[0] * w for _ in seeds]
    for word in stream:
        for r, (a, b) in enumerate(seeds):
            table[r][(a * h(word) + b) % P % w] += 1     #@update
    return min(table[r][(a * h(query) + b) % P % w]      #@query
               for r, (a, b) in enumerate(seeds))
`,
  input: {
    fields: [
      { key: 'text', label: 'Stream of words', type: 'string', maxLen: 120 },
      { key: 'query', label: 'Word to count', type: 'string', maxLen: 20 },
      { key: 'w', label: 'Columns w', type: 'select', options: [{ value: '8', label: '8' }, { value: '16', label: '16' }, { value: '4', label: '4' }] },
    ],
    initial: { text: 'the cat sat on the mat and the dog sat on the log near the cat', query: 'the', w: '8' },
    generate: () => pick([{ text: 'to be or not to be that is the question', query: 'be', w: '8' }, { text: 'a rose is a rose is a rose is a rose', query: 'rose', w: '4' }, { text: 'one fish two fish red fish blue fish', query: 'fish', w: '8' }]),
  },
  run({ text, query, w = '8', words }) {
    const t = createTrace();
    const W = Number(w);
    const stream = words || String(text).trim().split(/\s+/).filter(Boolean);
    const table = SEEDS.map(() => Array(W).fill(0));
    const col = (word, [a, b]) => ((mulMod(a, hashWord(word)) + b) % P) % W;
    const view = (states, title) => grid(table, { title, rowLabels: ['h₁', 'h₂', 'h₃'], colLabels: range(W).map(String), states });
    stream.forEach((word, i) => {
      const states = Object.fromEntries(SEEDS.map((s, r) => [cell(r, col(word, s)), 'swap']));
      SEEDS.forEach((s, r) => table[r][col(word, s)]++);
      t.step({ views: [view(states, `Item ${i + 1}: ${word}`)], note: `"${word}" adds 1 to one counter in each row.`, line: 'update', vars: { items: i + 1 } });
    });
    const q = String(query).trim();
    const reads = SEEDS.map((s, r) => table[r][col(q, s)]);
    const est = Math.min(...reads);
    const truth = stream.filter((x) => x === q).length;
    const states = Object.fromEntries(SEEDS.map((s, r) => [cell(r, col(q, s)), table[r][col(q, s)] === est ? 'found' : 'compare']));
    t.step({ views: [view(states, `Query: ${q}`)], note: est > truth ? `"${q}" reads ${reads.join(', ')} and takes the minimum, ${est}. The true count is ${truth}, so collisions added ${est - truth}.` : `"${q}" reads ${reads.join(', ')} and takes the minimum, ${est}, exactly the true count.`, line: 'query', vars: { estimate: est, 'true count': truth } });
    return t.finish();
  },
};

/* ---------- HyperLogLog ---------- */

const hash32 = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
};

export const hyperLogLog = {
  id: 'hyperloglog',
  name: 'HyperLogLog',
  category: 'Streaming',
  cls: 'linear',
  summary: 'Estimates how many distinct items a stream holds from the longest runs of leading zeros in their hashes, in a few hundred bytes.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n)', worst: '\\Theta(n)', space: 'O(m \\log \\log n)' },
  description: [
    'Hash every item to 32 random-looking bits. Among $n$ distinct hashes, seeing one that starts with about $\\log_2 n$ zeros is likely, so the longest run of leading zeros hints at $n$. Duplicates hash the same, so they change nothing. One register is too noisy, so HyperLogLog (Flajolet, Fusy, Gandouet and Meunier, 2007) uses the first bits of the hash to pick one of $m$ registers and keeps, in each, the largest rank seen: leading zeros plus one.',
    'The estimate combines the registers with a harmonic mean, $\\alpha_m m^2 / \\sum_j 2^{-M_j}$, and switches to linear counting while many registers are still empty. The standard error is $1.04/\\sqrt{m}$: about 26% with the 16 registers here, and 0.8% with the 16 384 registers that Redis\'s `PFCOUNT` uses, in 12 kB, for streams of billions.',
  ],
  formulas: [
    { label: 'Register and rank of a hash', tex: 'j = \\text{first } b \\text{ bits}, \\quad \\rho = 1 + \\text{leading zeros of the rest}, \\quad M_j \\leftarrow \\max(M_j, \\rho)' },
    { label: 'Estimate', tex: 'E = \\alpha_m\\, m^2 \\Big/ \\sum_{j=1}^{m} 2^{-M_j}' },
    { label: 'Standard error', tex: '\\frac{1.04}{\\sqrt{m}}' },
  ],
  python: `
import math

def hash32(s):
    h = 2166136261
    for ch in s.encode():
        h = ((h ^ ch) * 16777619) & 0xFFFFFFFF
    h ^= h >> 16
    h = (h * 0x85EBCA6B) & 0xFFFFFFFF
    h ^= h >> 13
    h = (h * 0xC2B2AE35) & 0xFFFFFFFF
    return h ^ (h >> 16)

def hyperloglog(stream, b=4):
    m = 1 << b
    reg = [0] * m
    for item in stream:
        x = hash32(item)
        j = x >> (32 - b)                                #@bucket
        rest, rank = (x << b) & 0xFFFFFFFF, 1
        while rank <= 32 - b and not rest & 0x80000000:
            rank, rest = rank + 1, (rest << 1) & 0xFFFFFFFF
        reg[j] = max(reg[j], rank)                       #@update
    alpha = {16: 0.673, 32: 0.697, 64: 0.709}.get(m, 0.7213 / (1 + 1.079 / m))
    est = alpha * m * m / sum(2.0 ** -r for r in reg)   #@estimate
    zeros = reg.count(0)
    if est <= 2.5 * m and zeros:
        est = m * math.log(m / zeros)
    return round(est)
`,
  input: {
    fields: [
      { key: 'n', label: 'Distinct items n (each appears twice)', type: 'number', min: 1, max: 400 },
      { key: 'b', label: 'Registers', type: 'select', options: [{ value: '4', label: '16' }, { value: '5', label: '32' }, { value: '6', label: '64' }] },
    ],
    initial: { n: 200, b: '4' },
    generate: () => ({ n: rand(50, 400), b: pick(['4', '5', '6']) }),
  },
  run({ n, b = '4' }) {
    const t = createTrace();
    const B = Number(b);
    const m = 1 << B;
    const reg = Array(m).fill(0);
    const items = range(n).flatMap((i) => [`item${i}`]).concat(range(n).map((i) => `item${i}`));
    const W = 16;
    const view = (states, title) => grid(wrapRows(reg, W), { title, states });
    let shown = 0;
    items.forEach((item, i) => {
      const x = hash32(item);
      const j = x >>> (32 - B);
      let rest = (x << B) >>> 0;
      let rank = 1;
      while (rank <= 32 - B && !(rest & 0x80000000)) {
        rank++;
        rest = (rest << 1) >>> 0;
      }
      const grew = rank > reg[j];
      if (grew) reg[j] = rank;
      // Every update while the picture is still changing, then only the ones that matter.
      if (grew || shown < 40) {
        shown++;
        t.step({
          views: [view({ [wrapKey(j, W)]: grew ? 'found' : 'compare' }, `Item ${i + 1}: ${item}`)],
          note: grew ? `"${item}" goes to register ${j} with rank ${rank}: a new maximum.` : i >= n ? `"${item}" has been seen before: same register, same rank, no change.` : `"${item}" goes to register ${j} with rank ${rank}, not above ${reg[j]}.`,
          line: grew ? 'update' : 'bucket',
          vars: { items: i + 1, register: j, rank },
        });
      }
    });
    const alpha = { 16: 0.673, 32: 0.697, 64: 0.709 }[m] ?? 0.7213 / (1 + 1.079 / m);
    let est = (alpha * m * m) / reg.reduce((s, r) => s + 2 ** -r, 0);
    const zeros = reg.filter((r) => r === 0).length;
    if (est <= 2.5 * m && zeros) est = m * Math.log(m / zeros);
    est = Math.round(est);
    t.step({ views: [view(Object.fromEntries(range(m).map((j) => [wrapKey(j, W), 'done'])), 'Registers')], note: `Estimate ${est} distinct items; the truth is ${n} (${(((est - n) / n) * 100).toFixed(0)}% off). The standard error with ${m} registers is about ${((1.04 / Math.sqrt(m)) * 100).toFixed(0)}%.`, line: 'estimate', vars: { estimate: est, 'true distinct': n, items: items.length } });
    return t.finish();
  },
};

/* ---------- Ski rental ---------- */

export const skiRental = {
  id: 'ski-rental',
  name: 'Ski rental (online break-even)',
  category: 'Online algorithms',
  cls: 'linear',
  summary: 'Rents skis until the rent paid would reach the purchase price, then buys: never more than twice what perfect foresight would pay.',
  complexity: { best: '\\Theta(1)', average: 'O(B)', worst: '\\Theta(B)', space: 'O(1)' },
  description: [
    'Renting skis costs 1 a day and buying costs $B$. You do not know how many days you will ski. An online algorithm must decide each morning without knowing the future; an offline one knows the season length $D$ and simply pays $\\min(D, B)$. The competitive ratio compares the two in the worst case.',
    'The break-even rule rents for $B - 1$ days and buys on day $B$. If the season ends sooner it paid exactly the optimum; otherwise it paid $2B - 1$ against $B$. So it is $(2 - 1/B)$-competitive, and no deterministic rule does better: whatever day it buys, an adversary ends the season that day. Randomising the buying day lowers the expected ratio to $e/(e-1) \\approx 1.58$. The same reasoning decides when to keep a disk spinning, when to stop renting cloud machines, and how long to spin on a lock before sleeping.',
  ],
  formulas: [
    { label: 'Offline optimum', tex: '\\mathrm{OPT}(D) = \\min(D, B)' },
    { label: 'Break-even rule', tex: '\\mathrm{ALG}(D) = \\begin{cases} D & D < B \\\\ 2B - 1 & D \\ge B \\end{cases}' },
    { label: 'Competitive ratio', tex: '\\max_D \\frac{\\mathrm{ALG}(D)}{\\mathrm{OPT}(D)} = 2 - \\frac{1}{B}' },
  ],
  python: `
def ski_rental(buy, days):
    cost = 0
    for day in range(1, days + 1):
        if day < buy:
            cost += 1                                    #@rent
        else:
            cost += buy                                  #@buy
            break
    return cost, min(days, buy)                          #@compare
`,
  input: {
    fields: [
      { key: 'B', label: 'Price to buy B', type: 'number', min: 2, max: 20 },
      { key: 'D', label: 'Days actually skied D', type: 'number', min: 1, max: 40 },
    ],
    initial: { B: 10, D: 14 },
    generate: () => ({ B: rand(4, 15), D: rand(1, 30) }),
  },
  run({ B, D }) {
    const t = createTrace();
    const alg = (d) => (d < B ? d : 2 * B - 1);
    const ratios = range(3 * B).map((i) => Math.round((alg(i + 1) / Math.min(i + 1, B)) * 100) / 100);
    const ratioView = (states = {}) => bars(ratios, states, { D: D - 1 });
    let cost = 0;
    for (let day = 1; day <= D; day++) {
      if (day < B) {
        cost += 1;
        t.step({ views: [ratioView({ [Math.min(day, 3 * B) - 1]: 'compare' })], note: `Day ${day}: rent for 1. Paid ${cost} so far; buying would have cost ${B}.`, line: 'rent', vars: { day, paid: cost } });
      } else {
        cost += B;
        t.step({ views: [ratioView({ [Math.min(day, 3 * B) - 1]: 'swap' })], note: `Day ${day}: the rent already paid (${B - 1}) plus one more day would reach ${B}, so buy. Paid ${cost} in total.`, line: 'buy', vars: { day, paid: cost } });
        break;
      }
    }
    const opt = Math.min(D, B);
    const worst = Object.fromEntries(ratios.map((r, i) => [i, r === Math.max(...ratios) ? 'bad' : i === Math.min(D, 3 * B) - 1 ? 'found' : 'dim']));
    t.step({
      views: [ratioView(worst)],
      note: `Skiing ${D} days cost ${cost}; with foresight it would cost ${opt}, a ratio of ${(cost / opt).toFixed(2)}. The bars show the ratio for every season length: never above 2 − 1/${B} = ${(2 - 1 / B).toFixed(2)}, which every season of ${B} days or more reaches.`,
      line: 'compare',
      vars: { paid: cost, optimum: opt, ratio: Number((cost / opt).toFixed(2)) },
    });
    return t.finish();
  },
};

/* ---------- Paging: LRU against Belady's optimum ---------- */

export const paging = {
  id: 'paging-competitive',
  name: 'Paging: LRU against the optimum',
  category: 'Online algorithms',
  cls: 'linear',
  summary: 'Runs the online LRU policy next to Belady\'s offline optimum, which evicts the page needed furthest in the future, and counts the page faults.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n)', worst: '\\Theta(n)', space: 'O(k)' },
  description: [
    'A cache holds $k$ pages. When a requested page is missing, a fault loads it and, if the cache is full, evicts another. Belady (1966) showed the offline optimum: evict the page whose next request is furthest in the future. Real caches cannot see the future, so they use online rules such as least recently used (LRU).',
    'Sleator and Tarjan (1985) proved that LRU makes at most $k$ times as many faults as the optimum, and that no deterministic online rule can do better: an adversary that always requests the page just evicted forces a fault every time. Try the cycle preset, which does exactly that to LRU. Randomised marking algorithms bring the ratio down to $O(\\log k)$. The LRU cache page shows how LRU is implemented in constant time per request; here $n$ is the number of requests.',
  ],
  formulas: [
    { label: 'Belady\'s rule (offline)', tex: '\\text{evict } \\arg\\max_{q \\in \\text{cache}} \\text{next}(q)' },
    { label: 'LRU is $k$-competitive', tex: '\\mathrm{faults}_{\\mathrm{LRU}} \\le k \\cdot \\mathrm{faults}_{\\mathrm{OPT}} + k' },
    { label: 'Lower bound for every deterministic rule', tex: '\\frac{\\mathrm{faults}_{\\mathrm{ALG}}}{\\mathrm{faults}_{\\mathrm{OPT}}} \\ge k' },
  ],
  python: `
def paging(requests, k):
    lru, lru_faults = [], 0
    opt, opt_faults = set(), 0
    for i, p in enumerate(requests):
        if p in lru:
            lru.remove(p)                                #@hit
        else:
            lru_faults += 1                              #@lru
            if len(lru) == k:
                lru.pop(0)
        lru.append(p)
        if p not in opt:
            opt_faults += 1                              #@opt
            if len(opt) == k:
                rest = requests[i + 1:]
                far = max(opt, key=lambda q: rest.index(q) if q in rest else len(rest))
                opt.remove(far)                          #@belady
            opt.add(p)
    return lru_faults, opt_faults
`,
  input: {
    fields: [arrayField({ key: 'requests', label: 'Page requests', maxLen: 20, min: 1, max: 9 }), { key: 'k', label: 'Cache size k', type: 'number', min: 1, max: 5 }],
    initial: { requests: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], k: 3 },
    generate: () => pick([{ requests: [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4], k: 3 }, { requests: randInts(16, 1, 6), k: 3 }, { requests: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2], k: 3 }]),
  },
  run({ requests, k }) {
    const t = createTrace();
    const n = requests.length;
    const marks = [Array(n).fill(null), Array(n).fill(null)];
    const st = {};
    let lru = [];
    let opt = [];
    let lf = 0;
    let of = 0;
    const view = () => [
      grid(marks, { title: 'Faults per request', rowLabels: ['LRU', 'OPT'], colLabels: requests.map(String), states: st, gaps: true }),
      grid([lru.length ? lru : [null], opt.length ? opt : [null]], { title: `Cache contents (k = ${k})`, rowLabels: ['LRU', 'OPT'] }),
    ];
    requests.forEach((p, i) => {
      if (lru.includes(p)) {
        lru = [...lru.filter((q) => q !== p), p];
        marks[0][i] = '✓';
        st[cell(0, i)] = 'found';
        t.step({ views: view(), note: `Request ${p}: LRU has it, a hit.`, line: 'hit', vars: { request: i + 1, 'LRU faults': lf, 'OPT faults': of } });
      } else {
        lf++;
        marks[0][i] = '✕';
        st[cell(0, i)] = 'bad';
        const out = lru.length === k ? lru[0] : null;
        lru = [...lru.slice(lru.length === k ? 1 : 0), p];
        t.step({ views: view(), note: out == null ? `Request ${p}: LRU faults and loads it.` : `Request ${p}: LRU faults and evicts ${out}, the least recently used.`, line: 'lru', vars: { request: i + 1, 'LRU faults': lf, 'OPT faults': of } });
      }
      if (opt.includes(p)) {
        marks[1][i] = '✓';
        st[cell(1, i)] = 'found';
        t.step({ views: view(), note: `OPT has ${p} too.`, line: 'hit', vars: { request: i + 1, 'LRU faults': lf, 'OPT faults': of } });
      } else {
        of++;
        marks[1][i] = '✕';
        st[cell(1, i)] = 'bad';
        if (opt.length === k) {
          const rest = requests.slice(i + 1);
          const next = (q) => (rest.includes(q) ? rest.indexOf(q) : rest.length);
          const far = opt.reduce((best, q) => (next(q) > next(best) ? q : best), opt[0]);
          opt = [...opt.filter((q) => q !== far), p];
          t.step({ views: view(), note: `OPT faults on ${p} and evicts ${far}, the page needed furthest in the future.`, line: ['opt', 'belady'], vars: { request: i + 1, 'LRU faults': lf, 'OPT faults': of } });
        } else {
          opt = [...opt, p];
          t.step({ views: view(), note: `OPT faults on ${p} and loads it.`, line: 'opt', vars: { request: i + 1, 'LRU faults': lf, 'OPT faults': of } });
        }
      }
    });
    t.step({ views: view(), note: `LRU faulted ${lf} times and the offline optimum ${of} times, a ratio of ${(lf / Math.max(1, of)).toFixed(2)}. No online rule can guarantee better than k = ${k}.`, line: 'belady', vars: { 'LRU faults': lf, 'OPT faults': of } });
    return t.finish();
  },
};

/* ---------- van Emde Boas tree ---------- */

class VEB {
  constructor(u) {
    this.u = u;
    this.min = null;
    this.max = null;
    if (u > 2) {
      const k = Math.round(Math.log2(u));
      this.lo = 2 ** Math.floor(k / 2);
      this.summary = new VEB(u / this.lo);
      this.clusters = new Map();
    }
  }
  insert(x) {
    if (this.min === null) {
      this.min = this.max = x;
      return;
    }
    if (x === this.min || x === this.max) return;
    if (x < this.min) [x, this.min] = [this.min, x];
    if (this.u > 2) {
      const h = Math.floor(x / this.lo);
      const l = x % this.lo;
      if (!this.clusters.has(h)) this.clusters.set(h, new VEB(this.lo));
      const c = this.clusters.get(h);
      if (c.min === null) this.summary.insert(h);
      c.insert(l);
    }
    if (x > this.max) this.max = x;
  }
  // Successor with a log of the calls, for the trace.
  successor(x, log, depth = 0) {
    const entry = { u: this.u, x, depth };
    log.push(entry);
    if (this.u === 2) {
      entry.step = 'base';
      return x === 0 && this.max === 1 ? 1 : null;
    }
    if (this.min !== null && x < this.min) {
      entry.step = 'min';
      return this.min;
    }
    const h = Math.floor(x / this.lo);
    const l = x % this.lo;
    entry.h = h;
    entry.l = l;
    const c = this.clusters.get(h);
    if (c && c.max !== null && l < c.max) {
      entry.step = 'inside';
      return h * this.lo + c.successor(l, log, depth + 1);
    }
    entry.step = 'summary';
    const nh = this.summary.successor(h, log, depth + 1);
    if (nh === null) return null;
    return nh * this.lo + this.clusters.get(nh).min;
  }
}

// What each recursive call did, in words.
const STEP_TEXT = {
  base: 'base case of size 2',
  min: 'x is below the minimum: answer the minimum',
  inside: 'the answer is in the same cluster',
  summary: 'ask the summary for the next non-empty cluster',
};

export const vanEmdeBoas = {
  id: 'van-emde-boas',
  name: 'van Emde Boas tree (successor)',
  category: 'Data structures',
  cls: 'loglog',
  summary: 'Answers "what is the next key after x?" over a universe of U integers in O(log log U) time, by splitting keys into high and low halves recursively.',
  complexity: { best: '\\Theta(1)', average: 'O(\\log \\log U)', worst: '\\Theta(\\log \\log U)', space: 'O(U)' },
  description: [
    'A balanced search tree answers successor queries in $O(\\log n)$. When the keys are integers below $U$, Peter van Emde Boas (1975) does better. Split each key into its high and low halves of bits: the high half picks one of $\\sqrt U$ clusters, each itself a van Emde Boas structure over $\\sqrt U$ values, and a summary structure records which clusters are non-empty. Every node also keeps its minimum and maximum directly.',
    'A successor query makes only one recursive call: into the key\'s own cluster when its maximum is larger, otherwise into the summary to find the next non-empty cluster, whose stored minimum is the answer. Halving the number of bits at each level gives $T(U) = T(\\sqrt U) + O(1) = O(\\log \\log U)$. For 32-bit keys that is about five steps. The price is memory proportional to $U$, or hashing for the clusters, as in y-fast tries.',
  ],
  formulas: [
    { label: 'Split a key', tex: 'x = \\text{high}(x) \\cdot \\sqrt U + \\text{low}(x)' },
    { label: 'One recursive call per level', tex: 'T(U) = T(\\sqrt U) + O(1)' },
    { label: 'Solved by substituting $U = 2^{2^i}$', tex: 'T(U) = O(\\log \\log U)' },
  ],
  python: `
class VEB:
    def __init__(self, u):
        self.u, self.min, self.max = u, None, None
        if u > 2:
            self.lo = 1 << ((u.bit_length() - 1) // 2)
            self.summary, self.clusters = VEB(u // self.lo), {}

    def insert(self, x):
        if self.min is None:
            self.min = self.max = x
            return
        if x in (self.min, self.max):
            return
        if x < self.min:
            x, self.min = self.min, x
        if self.u > 2:
            h, l = divmod(x, self.lo)
            if h not in self.clusters:
                self.clusters[h] = VEB(self.lo)
            if self.clusters[h].min is None:
                self.summary.insert(h)
            self.clusters[h].insert(l)
        self.max = max(self.max, x)

    def successor(self, x):
        if self.u == 2:
            return 1 if x == 0 and self.max == 1 else None   #@base
        if self.min is not None and x < self.min:
            return self.min                                   #@min
        h, l = divmod(x, self.lo)
        c = self.clusters.get(h)
        if c and c.max is not None and l < c.max:
            return h * self.lo + c.successor(l)               #@inside
        nh = self.summary.successor(h)                        #@summary
        if nh is None:
            return None
        return nh * self.lo + self.clusters[nh].min
`,
  input: {
    fields: [arrayField({ key: 'keys', label: 'Keys (0–255)', maxLen: 16, min: 0, max: 255, unique: true }), { key: 'x', label: 'Successor of x', type: 'number', min: 0, max: 255 }],
    initial: { keys: [3, 17, 42, 43, 90, 130, 131, 200, 250], x: 45 },
    generate: () => ({ keys: [...new Set(randInts(10, 0, 255))], x: rand(0, 254) }),
  },
  run({ keys, x, u = 256 }) {
    const t = createTrace();
    const tree = new VEB(u);
    keys.forEach((k) => tree.insert(k));
    const set = new Set(keys);
    const W = 16;
    const map = (states) => (u <= 256 ? [grid(wrapRows(range(u).map((v) => (set.has(v) ? v : null)), W), { title: `Keys in a universe of ${u}`, rowLabels: range(u / W).map((r) => String(r * W)), states, cellSize: 'sm' })] : []);
    const keyStates = Object.fromEntries([...set].map((v) => [wrapKey(v, W), 'done']));
    t.step({ views: map({ ...keyStates, [wrapKey(x, W)]: 'active' }), note: `${keys.length} keys stored. Find the smallest key larger than ${x}.`, line: 'summary', vars: { x, U: u } });
    const log = [];
    const ans = tree.successor(x, log);
    const rows = [];
    log.forEach((e, i) => {
      rows.push([e.u, e.x, e.h ?? '—', e.l ?? '—']);
      const table = grid(rows, { title: 'Recursive calls', colLabels: ['universe', 'x', 'high', 'low'], rowLabels: rows.map((_, j) => `level ${j + 1}`), states: { [cell(i, 0)]: 'active' } });
      t.step({ views: [...map({ ...keyStates, [wrapKey(x, W)]: 'active' }), table], note: `Universe ${e.u}, x = ${e.x}: ${STEP_TEXT[e.step]}.`, line: e.step, vars: { level: i + 1, calls: i + 1 } });
    });
    const table = grid(rows, { title: 'Recursive calls', colLabels: ['universe', 'x', 'high', 'low'], rowLabels: rows.map((_, j) => `level ${j + 1}`) });
    t.step({
      views: [...map({ ...keyStates, [wrapKey(x, W)]: 'active', ...(ans != null ? { [wrapKey(ans, W)]: 'found' } : {}) }), table],
      note: ans != null ? `The successor of ${x} is ${ans}, found with ${log.length} calls; log₂ log₂ ${u} = ${Math.log2(Math.log2(u))}.` : `No key is larger than ${x}. ${log.length} calls.`,
      line: 'summary',
      vars: { successor: ans ?? '—', calls: log.length },
    });
    return t.finish();
  },
};
