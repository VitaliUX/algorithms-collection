// "Work it out": short calculation problems with fresh numbers each time and a
// typed numeric answer. Each generator returns { q, a, dp, why }: the question,
// the exact answer, how many decimals count, and the worked solution.

const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const pick = (list) => list[rnd(0, list.length - 1)];
const lg = Math.log2;
const fmt = (a) => a.join(', ');
const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const isPrime = (n) => {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
};
const fib = (n) => {
  let [a, b] = [0, 1];
  for (let i = 0; i < n; i++) [a, b] = [b, a + b];
  return a;
};
const r2 = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;

export const PROBLEMS = {
  'gauss-sum': () => {
    const n = rnd(20, 400);
    const a = (n * (n + 1)) / 2;
    return { q: `What is 1 + 2 + … + ${n}?`, a, why: `Pair the ends: ${n} · ${n + 1} / 2 = ${a}.` };
  },
  'power-of-two': () => {
    const x = Math.random() < 0.5 ? 2 ** rnd(3, 10) : rnd(9, 1000);
    const a = x & (x - 1);
    return { q: `Compute ${x} & (${x} − 1), the bitwise AND.`, a, why: a ? `${x} = ${x.toString(2)}₂ and ${x - 1} = ${(x - 1).toString(2)}₂ share a 1 bit, so the AND is ${a}: ${x} is not a power of two.` : `${x} = ${x.toString(2)}₂ and ${x - 1} = ${(x - 1).toString(2)}₂ share no 1 bit, so the AND is 0: ${x} is a power of two.` };
  },
  'hash-table': () => {
    const m = pick([8, 16, 32, 50, 64, 100]);
    const n = rnd(m >> 1, 3 * m);
    return { q: `A hash table with chaining has ${m} buckets and holds ${n} keys. What is its load factor α, the average chain length? (2 decimals)`, a: r2(n / m), dp: 2, why: `α = n / m = ${n} / ${m} ≈ ${r2(n / m)}. An unsuccessful search looks at about 1 + α entries.` };
  },
  'linear-search': () => {
    const n = rnd(10, 999);
    return { q: `A linear search finds a key that is equally likely to be at any of ${n} positions. How many comparisons does it make on average? (1 decimal)`, a: r2((n + 1) / 2, 1), dp: 1, why: `The average of 1, 2, …, n is (n + 1) / 2 = ${r2((n + 1) / 2, 1)}.` };
  },
  'binary-search': () => {
    const n = rnd(50, 100000);
    const a = Math.floor(lg(n)) + 1;
    return { q: `At most how many comparisons does binary search make on a sorted array of ${n} elements?`, a, why: `⌊log₂ ${n}⌋ + 1 = ${Math.floor(lg(n))} + 1 = ${a}: each comparison halves the range.` };
  },
  'bubble-sort': () => {
    const n = rnd(6, 60);
    const a = (n * (n - 1)) / 2;
    return { q: `How many comparisons does bubble sort without the early exit make on ${n} elements?`, a, why: `Pass i compares n − i pairs: (n − 1) + … + 1 = n(n − 1)/2 = ${a}.` };
  },
  'selection-sort': () => {
    const n = rnd(6, 60);
    const a = (n * (n - 1)) / 2;
    return { q: `How many comparisons does selection sort make on ${n} elements, whatever their order?`, a, why: `Finding the minimum of the last n − i elements takes n − i − 1 comparisons: n(n − 1)/2 = ${a} in total.` };
  },
  'insertion-sort': () => {
    const n = rnd(6, 60);
    const a = (n * (n - 1)) / 2;
    return { q: `How many comparisons does insertion sort make on ${n} elements given in reverse order?`, a, why: `Element i is compared with all i elements before it: 1 + 2 + … + (n − 1) = ${a}.` };
  },
  'merge-sort': () => {
    const n = rnd(5, 64);
    const c = Math.ceil(lg(n));
    const a = n * c - 2 ** c + 1;
    return { q: `In the worst case, how many comparisons does top-down merge sort make on ${n} elements?`, a, why: `n⌈log₂ n⌉ − 2^⌈log₂ n⌉ + 1 = ${n}·${c} − ${2 ** c} + 1 = ${a}.` };
  },
  'quick-sort': () => {
    const n = rnd(6, 60);
    const a = (n * (n - 1)) / 2;
    return { q: `Quicksort with the last element as pivot runs on ${n} already sorted values. How many comparisons does it make?`, a, why: `Every partition leaves one side empty: (n − 1) + (n − 2) + … + 1 = ${a}.` };
  },
  'heap-sort': () => {
    const n = rnd(10, 5000);
    const a = Math.floor(lg(n));
    return { q: `A binary heap holds ${n} values. How many levels are there below the root, that is, what is its height?`, a, why: `A complete binary tree with n nodes has height ⌊log₂ n⌋ = ${a}.` };
  },
  'binary-heap-insert': () => {
    const n = rnd(10, 5000);
    const a = Math.floor(lg(n + 1));
    return { q: `At most how many swaps does inserting into a binary heap of ${n} values take?`, a, why: `The new value can climb at most the height of the heap of ${n + 1} values: ⌊log₂ ${n + 1}⌋ = ${a}.` };
  },
  'counting-sort': () => {
    const n = rnd(20, 500);
    const k = rnd(5, 1000);
    return { q: `Counting sort sorts ${n} integers between 0 and ${k - 1}. Counting one step per element and one per possible value, how much work is that?`, a: n + k, why: `Θ(n + k): ${n} + ${k} = ${n + k}.` };
  },
  'radix-sort': () => {
    const m = rnd(100, 9999999);
    const a = String(m).length;
    return { q: `LSD radix sort in base 10 sorts numbers up to ${m}. How many passes does it make?`, a, why: `One pass per decimal digit of the largest number: ${m} has ${a} digits.` };
  },
  'fast-power': () => {
    const e = rnd(9, 1000);
    const bits = e.toString(2).length;
    const ones = [...e.toString(2)].filter((c) => c === '1').length;
    return { q: `Square-and-multiply computes x^${e}, squaring between bits and multiplying into the result for every 1 bit. How many multiplications is that in total?`, a: bits - 1 + ones, why: `${e} = ${e.toString(2)}₂ has ${bits} bits, ${ones} of them 1: ${bits - 1} squarings + ${ones} multiplications = ${bits - 1 + ones}.` };
  },
  'euclid-gcd': () => {
    const g = rnd(2, 30);
    const a = g * rnd(5, 40);
    const b = g * rnd(5, 40);
    const res = gcd(a, b);
    return { q: `What is gcd(${a}, ${b})?`, a: res, why: `Repeated remainders give gcd(${a}, ${b}) = ${res}.` };
  },
  'extended-euclid': () => {
    const m = pick([11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]);
    const x = rnd(2, m - 1);
    let inv = 1;
    while ((x * inv) % m !== 1) inv++;
    return { q: `What is the inverse of ${x} modulo ${m}, the number y between 1 and ${m - 1} with ${x}·y ≡ 1 (mod ${m})?`, a: inv, why: `${x} · ${inv} = ${x * inv} = ${Math.floor((x * inv) / m)} · ${m} + 1.` };
  },
  rsa: () => {
    const primes = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61];
    const p = pick(primes);
    let q = pick(primes);
    while (q === p) q = pick(primes);
    return { q: `RSA with p = ${p} and q = ${q}: what is φ(n)?`, a: (p - 1) * (q - 1), why: `φ(n) = (p − 1)(q − 1) = ${p - 1} · ${q - 1} = ${(p - 1) * (q - 1)}.` };
  },
  'miller-rabin': () => {
    const n = 2 * rnd(500, 50000) + 1;
    let d = n - 1;
    let s = 0;
    while (d % 2 === 0) {
      d /= 2;
      s++;
    }
    return { q: `Miller–Rabin writes n − 1 = 2^s · d with d odd. What is s for n = ${n}?`, a: s, why: `${n - 1} = 2^${s} · ${d}, and ${d} is odd.` };
  },
  'sieve-of-eratosthenes': () => {
    const n = rnd(20, 80);
    const ps = Array.from({ length: n }, (_, i) => i + 1).filter(isPrime);
    return { q: `How many primes are there up to ${n}?`, a: ps.length, why: `The sieve leaves ${fmt(ps)}: ${ps.length} primes.` };
  },
  kadane: () => {
    const arr = Array.from({ length: 8 }, () => rnd(-9, 9));
    if (!arr.some((x) => x > 0)) arr[3] = 5;
    let best = -Infinity;
    let cur = 0;
    for (const x of arr) {
      cur = Math.max(x, cur + x);
      best = Math.max(best, cur);
    }
    return { q: `What is the largest sum of a contiguous subarray of [${fmt(arr)}]?`, a: best, why: `Kadane keeps the best run ending at each position; the overall best is ${best}.` };
  },
  'prefix-sums': () => {
    const arr = Array.from({ length: 9 }, () => rnd(1, 9));
    const l = rnd(0, 5);
    const r = rnd(l + 1, 8);
    const P = [0];
    arr.forEach((x) => P.push(P[P.length - 1] + x));
    return { q: `For a = [${fmt(arr)}] (positions from 0), what is a[${l}] + … + a[${r}]?`, a: P[r + 1] - P[l], why: `With prefix sums, P[${r + 1}] − P[${l}] = ${P[r + 1]} − ${P[l]} = ${P[r + 1] - P[l]}.` };
  },
  'longest-increasing-subsequence': () => {
    const arr = [...new Set(Array.from({ length: 9 }, () => rnd(1, 30)))].slice(0, 8);
    const tails = [];
    for (const x of arr) {
      let i = tails.findIndex((t) => t >= x);
      if (i < 0) tails.push(x);
      else tails[i] = x;
    }
    return { q: `How long is the longest strictly increasing subsequence of [${fmt(arr)}]?`, a: tails.length, why: `Patience sorting ends with ${tails.length} piles, tails ${fmt(tails)}, so the answer is ${tails.length}.` };
  },
  'longest-common-subsequence': () => {
    const s = Array.from({ length: 6 }, () => pick(['A', 'B', 'C'])).join('');
    const t = Array.from({ length: 5 }, () => pick(['A', 'B', 'C'])).join('');
    const L = Array.from({ length: s.length + 1 }, () => Array(t.length + 1).fill(0));
    for (let i = 1; i <= s.length; i++) for (let j = 1; j <= t.length; j++) L[i][j] = s[i - 1] === t[j - 1] ? L[i - 1][j - 1] + 1 : Math.max(L[i - 1][j], L[i][j - 1]);
    const a = L[s.length][t.length];
    return { q: `How long is the longest common subsequence of ${s} and ${t}?`, a, why: `Filling the ${s.length + 1} × ${t.length + 1} table gives L[${s.length}][${t.length}] = ${a}.` };
  },
  'edit-distance': () => {
    const [x, y, d] = pick([['kitten', 'sitting', 3], ['flaw', 'lawn', 2], ['sunday', 'saturday', 3], ['cat', 'cut', 1], ['book', 'back', 2], ['horse', 'ros', 3], ['intention', 'execution', 5], ['algorithm', 'altruistic', 6], ['abc', 'yabd', 2], ['table', 'cable', 1]]);
    return { q: `What is the edit distance between ${x} and ${y}, counting insertions, deletions and substitutions?`, a: d, why: `The table's bottom-right cell is ${d}: that many single-character edits turn ${x} into ${y}.` };
  },
  'knapsack-01': () => {
    const items = Array.from({ length: 4 }, () => [rnd(1, 7), rnd(2, 20)]);
    const W = rnd(6, 14);
    let best = 0;
    for (let mask = 0; mask < 16; mask++) {
      let w = 0;
      let v = 0;
      items.forEach(([wi, vi], i) => mask & (1 << i) && ((w += wi), (v += vi)));
      if (w <= W) best = Math.max(best, v);
    }
    return { q: `Items (weight, value): ${items.map(([w, v]) => `(${w}, ${v})`).join(', ')}. What is the largest total value that fits in capacity ${W}?`, a: best, why: `Checking the combinations that fit (or filling the DP table) gives ${best}.` };
  },
  'coin-change': () => {
    const c1 = rnd(3, 6);
    const c2 = rnd(c1 + 2, 12);
    const A = rnd(12, 40);
    const best = Array(A + 1).fill(Infinity);
    best[0] = 0;
    for (let x = 1; x <= A; x++) for (const c of [1, c1, c2]) if (c <= x) best[x] = Math.min(best[x], best[x - c] + 1);
    return { q: `With coins of 1, ${c1} and ${c2}, what is the fewest number of coins that make ${A}?`, a: best[A], why: `The DP table over amounts 0 to ${A} gives ${best[A]} coins.` };
  },
  'matrix-chain': () => {
    const p = Array.from({ length: 4 }, () => rnd(2, 20));
    const left = p[0] * p[1] * p[2] + p[0] * p[2] * p[3];
    const right = p[1] * p[2] * p[3] + p[0] * p[1] * p[3];
    return { q: `Matrices of sizes ${p[0]}×${p[1]}, ${p[1]}×${p[2]} and ${p[2]}×${p[3]} are multiplied. What is the fewest number of scalar multiplications?`, a: Math.min(left, right), why: `(AB)C costs ${left} and A(BC) costs ${right}; the better order costs ${Math.min(left, right)}.` };
  },
  'interval-scheduling': () => {
    const iv = Array.from({ length: 7 }, () => {
      const s = rnd(0, 14);
      return [s, s + rnd(1, 5)];
    });
    const sorted = [...iv].sort((a, b) => a[1] - b[1]);
    let last = -Infinity;
    let k = 0;
    for (const [s, e] of sorted) if (s >= last) (k++, (last = e));
    return { q: `What is the largest number of non-overlapping intervals among ${iv.map(([s, e]) => `${s}–${e}`).join(', ')}? (Intervals that only touch do not overlap.)`, a: k, why: `Take the interval that finishes first, then repeatedly the next one that starts after it: ${k} intervals.` };
  },
  'fibonacci-recursive': () => {
    const n = rnd(5, 20);
    const a = 2 * fib(n + 1) - 1;
    return { q: `The naive recursive fib(n) calls fib(n − 1) and fib(n − 2) until n < 2. How many calls in total does fib(${n}) make?`, a, why: `Calls satisfy C(n) = 1 + C(n − 1) + C(n − 2) with C(0) = C(1) = 1, which is 2F(n + 1) − 1 = ${a}.` };
  },
  'fibonacci-iterative': () => {
    const n = rnd(10, 40);
    return { q: `With F(0) = 0 and F(1) = 1, what is F(${n})?`, a: fib(n), why: `Adding the last two values ${n} times gives F(${n}) = ${fib(n)}.` };
  },
  'tower-of-hanoi': () => {
    const n = rnd(3, 20);
    return { q: `How many moves does the Tower of Hanoi need for ${n} discs?`, a: 2 ** n - 1, why: `M(n) = 2M(n − 1) + 1, so M(${n}) = 2^${n} − 1 = ${2 ** n - 1}.` };
  },
  'power-set': () => {
    const n = rnd(3, 20);
    return { q: `How many subsets does a set of ${n} elements have, counting the empty set?`, a: 2 ** n, why: `Each element is in or out: 2^${n} = ${2 ** n}.` };
  },
  'permutations-heap': () => {
    const n = rnd(3, 10);
    return { q: `How many orderings of ${n} distinct items does Heap's algorithm generate?`, a: fact(n), why: `${n}! = ${fact(n)}.` };
  },
  'tsp-brute-force': () => {
    const n = rnd(4, 11);
    return { q: `Brute force fixes the starting city and tries every order of the others. How many tours does it check for ${n} cities?`, a: fact(n - 1), why: `(n − 1)! = ${n - 1}! = ${fact(n - 1)}.` };
  },
  karatsuba: () => {
    const k = rnd(2, 8);
    return { q: `Karatsuba multiplies two ${2 ** k}-digit numbers, splitting down to single digits. How many single-digit multiplications does it make?`, a: 3 ** k, why: `Three half-size products at each of ${k} levels: 3^${k} = ${3 ** k}, against 4^${k} = ${4 ** k} for the schoolbook method.` };
  },
  strassen: () => {
    const k = rnd(1, 6);
    return { q: `Strassen's algorithm multiplies two ${2 ** k} × ${2 ** k} matrices, recursing down to 1 × 1. How many scalar multiplications is that?`, a: 7 ** k, why: `Seven half-size products at each of ${k} levels: 7^${k} = ${7 ** k}, against 8^${k} = ${8 ** k}.` };
  },
  'matrix-multiplication': () => {
    const n = rnd(3, 40);
    return { q: `How many scalar multiplications does the schoolbook method need for two ${n} × ${n} matrices?`, a: n ** 3, why: `n² entries, each a sum of n products: ${n}³ = ${n ** 3}.` };
  },
  'floyd-warshall': () => {
    const v = rnd(4, 60);
    return { q: `How many times does Floyd–Warshall run its inner update on a graph with ${v} nodes?`, a: v ** 3, why: `Three nested loops over the ${v} nodes: ${v}³ = ${v ** 3}.` };
  },
  'bellman-ford': () => {
    const v = rnd(4, 50);
    const e = rnd(v, v * 4);
    return { q: `Without the early exit, how many edge relaxations does Bellman–Ford make on a graph with ${v} nodes and ${e} edges?`, a: (v - 1) * e, why: `V − 1 rounds over all E edges: ${v - 1} · ${e} = ${(v - 1) * e}.` };
  },
  'breadth-first-search': () => {
    const v = rnd(5, 200);
    const e = rnd(v, v * 3);
    return { q: `BFS runs on a connected undirected graph with ${v} nodes and ${e} edges stored as adjacency lists. How many adjacency-list entries does it read?`, a: 2 * e, why: `Each undirected edge appears in two lists: 2E = ${2 * e}.` };
  },
  'avl-tree': () => {
    const h = rnd(3, 12);
    const N = [0, 1];
    for (let i = 2; i <= h; i++) N.push(N[i - 1] + N[i - 2] + 1);
    return { q: `What is the fewest number of nodes in an AVL tree of height ${h} (counting levels)?`, a: N[h], why: `N(h) = N(h − 1) + N(h − 2) + 1 with N(0) = 0, N(1) = 1 gives N(${h}) = ${N[h]}.` };
  },
  'red-black-tree': () => {
    const n = rnd(10, 100000);
    const a = Math.floor(2 * lg(n + 1));
    return { q: `What is the largest possible height of a red-black tree with ${n} keys, from the bound h ≤ 2 log₂(n + 1)?`, a, why: `⌊2 log₂ ${n + 1}⌋ = ${a}.` };
  },
  'dynamic-array': () => {
    const n = rnd(5, 2000);
    const a = 2 ** Math.ceil(lg(n)) - 1;
    return { q: `A dynamic array starts with capacity 1 and doubles when full. How many element copies do ${n} appends cause?`, a, why: `Copies happen at sizes 1, 2, 4, …, up to the last power of two below ${n}: their sum is ${a}.` };
  },
  'ski-rental': () => {
    const B = rnd(4, 20);
    const D = rnd(1, 40);
    const a = D < B ? D : 2 * B - 1;
    return { q: `Skis rent for 1 a day or cost ${B} to buy. The break-even rule rents until the rent paid would reach ${B}, then buys. What does it pay for a ${D}-day season?`, a, why: D < B ? `The season ends before day ${B}: ${D} days of rent.` : `${B - 1} days of rent, then buying for ${B}: ${a}.` };
  },
  'count-min': () => {
    const eps = pick([0.1, 0.05, 0.02, 0.01, 0.005]);
    const a = Math.ceil(Math.E / eps);
    return { q: `How many columns w does a Count-Min sketch need for an error of at most ε n with ε = ${eps}?`, a, why: `w = ⌈e / ε⌉ = ⌈2.718 / ${eps}⌉ = ${a}.` };
  },
  hyperloglog: () => {
    const m = pick([16, 64, 256, 1024, 4096, 16384]);
    return { q: `What is the standard error of HyperLogLog with ${m} registers, in percent? (1 decimal)`, a: r2(104 / Math.sqrt(m), 1), dp: 1, why: `1.04 / √${m} ≈ ${r2(104 / Math.sqrt(m), 1)}%.` };
  },
  'morris-counter': () => {
    const x = rnd(3, 20);
    return { q: `A Morris counter has reached X = ${x}. What count does it estimate?`, a: 2 ** x - 1, why: `2^X − 1 = 2^${x} − 1 = ${2 ** x - 1}.` };
  },
  'van-emde-boas': () => {
    const k = rnd(2, 6);
    return { q: `For a universe of U = 2^${2 ** k} keys, how many levels does a van Emde Boas tree have, log₂ log₂ U?`, a: k, why: `log₂ U = ${2 ** k}, and log₂ ${2 ** k} = ${k}.` };
  },
};
