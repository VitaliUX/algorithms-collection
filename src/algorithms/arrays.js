import { createTrace, grid, bars, range } from '../lib/trace.js';
import { arrayField, randInts, rand, shuffle } from './util.js';

const cell = (r, c) => `${r},${c}`;

export const kadane = {
  id: 'kadane',
  name: 'Maximum subarray (Kadane)',
  category: 'Arrays',
  cls: 'linear',
  summary: 'Finds the contiguous run with the largest sum in a single pass.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n)', worst: '\\Theta(n)', space: 'O(1)' },
  description: [
    'Kadane\'s algorithm tracks the best sum of a subarray that ends exactly at position $i$. That run either extends the best run ending at $i - 1$ or starts fresh at $i$, whichever is larger. The answer is the largest of these values over all $i$.',
    'This is dynamic programming with only the previous state kept, so it needs constant memory. The same recurrence appears in maximum-profit stock problems and, in two dimensions, in maximum-sum rectangle search.',
  ],
  formulas: [
    { label: 'Best sum ending at $i$', tex: 'E_i = \\max(a_i,\\; E_{i-1} + a_i),\\qquad E_0 = a_0' },
    { label: 'Answer', tex: '\\max_{0 \\le l \\le r < n} \\sum_{k=l}^{r} a_k = \\max_i E_i' },
  ],
  python: `
def max_subarray(a):
    best = cur = a[0]
    start = best_l = best_r = 0
    for i in range(1, len(a)):
        if cur + a[i] < a[i]:                  #@restart
            cur, start = a[i], i
        else:
            cur += a[i]                        #@extend
        if cur > best:                         #@better
            best, best_l, best_r = cur, start, i
    return best, best_l, best_r                #@done
`,
  input: {
    fields: [arrayField({ min: -20, max: 20, label: 'Array (−20 to 20)' })],
    initial: { a: [4, -6, 3, 5, -2, 6, -9, 2, 4, -1, -7, 5] },
    generate: () => ({ a: randInts(12, -12, 12) }),
  },
  run({ a }) {
    const t = createTrace();
    let best = a[0];
    let cur = a[0];
    let start = 0;
    let bl = 0;
    let br = 0;
    const view = (i) => {
      const s = {};
      for (let k = start; k <= i; k++) s[k] = 'range';
      for (let k = bl; k <= br; k++) s[k] = 'found';
      s[i] = 'active';
      return bars(a, s, { start, i });
    };
    t.step({ views: [view(0)], note: `Start with the first element: best = current = ${a[0]}.`, line: 'restart', vars: { cur, best } });
    for (let i = 1; i < a.length; i++) {
      if (cur + a[i] < a[i]) {
        cur = a[i];
        start = i;
        t.step({ views: [view(i)], note: `The run so far is negative: restart at ${a[i]}.`, line: 'restart', vars: { i, cur, best } });
      } else {
        cur += a[i];
        t.step({ views: [view(i)], note: `Extend the run with ${a[i]}: current sum ${cur}.`, line: 'extend', vars: { i, cur, best } });
      }
      if (cur > best) {
        best = cur;
        bl = start;
        br = i;
        t.step({ views: [view(i)], note: `New best: ${best}, from index ${bl} to ${br}.`, line: 'better', vars: { i, cur, best } });
      }
    }
    const s = Object.fromEntries(range(a.length).map((k) => [k, k >= bl && k <= br ? 'found' : 'dim']));
    t.step({ views: [bars(a, s)], note: `Maximum subarray sum is ${best}, from index ${bl} to ${br}.`, line: 'done', vars: { best, l: bl, r: br } });
    return t.finish();
  },
};

export const prefixSums = {
  id: 'prefix-sums',
  name: 'Prefix sums',
  category: 'Arrays',
  cls: 'linear',
  summary: 'One linear pass of preprocessing answers any range-sum query in constant time.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n)', worst: '\\Theta(n)', space: 'O(n)' },
  description: [
    'The prefix-sum array stores $P_i$, the sum of the first $i$ elements. Building it is a single pass. Afterwards the sum of any range `a[l..r]` is just $P_{r+1} - P_l$, one subtraction however long the range.',
    'Prefix sums turn many quadratic problems linear: counting subarrays with a given sum (combined with a hash map), 2D range sums via an integral image, and difference arrays for range updates.',
  ],
  formulas: [
    { label: 'Definition', tex: 'P_0 = 0,\\qquad P_{i+1} = P_i + a_i = \\sum_{k=0}^{i} a_k' },
    { label: 'Range query', tex: '\\sum_{k=l}^{r} a_k = P_{r+1} - P_l' },
    { label: '2D integral image', tex: 'S(x_1..x_2, y_1..y_2) = P_{x_2+1,y_2+1} - P_{x_1,y_2+1} - P_{x_2+1,y_1} + P_{x_1,y_1}' },
  ],
  python: `
def prefix_sums(a):
    p = [0] * (len(a) + 1)
    for i, x in enumerate(a):
        p[i + 1] = p[i] + x            #@build
    return p

def range_sum(p, l, r):
    return p[r + 1] - p[l]             #@query
`,
  input: {
    fields: [
      arrayField({ min: -50, max: 50, maxLen: 14 }),
      { key: 'l', label: 'Query from l', type: 'number', min: 0, max: 13 },
      { key: 'r', label: 'to r', type: 'number', min: 0, max: 13 },
    ],
    initial: { a: [3, 1, 4, 1, 5, 9, 2, 6, 5, 3], l: 2, r: 6 },
    generate: () => {
      const a = randInts(10, 1, 9);
      const l = rand(0, 5);
      return { a, l, r: rand(l, 9) };
    },
  },
  run({ a, l, r }) {
    const t = createTrace();
    const n = a.length;
    r = Math.min(r, n - 1);
    l = Math.min(l, r);
    const p = [0];
    const view = (aS, pS) => [
      grid([a], { title: 'a', colLabels: a.map((_, i) => String(i)), states: aS }),
      grid([[...p, ...Array(n + 1 - p.length).fill(null)]], { title: 'P', colLabels: range(n + 1).map(String), states: pS }),
    ];
    t.step({ views: view({}, { [cell(0, 0)]: 'done' }), note: 'P[0] = 0, the empty prefix.', line: 'build', vars: {} });
    for (let i = 0; i < n; i++) {
      p.push(p[i] + a[i]);
      t.step({ views: view({ [cell(0, i)]: 'active' }, { [cell(0, i)]: 'compare', [cell(0, i + 1)]: 'swap' }), note: `P[${i + 1}] = P[${i}] + a[${i}] = ${p[i]} + ${a[i]} = ${p[i + 1]}.`, line: 'build', vars: { i } });
    }
    const aS = Object.fromEntries(range(r - l + 1).map((d) => [cell(0, l + d), 'range']));
    t.step({
      views: view(aS, { [cell(0, r + 1)]: 'found', [cell(0, l)]: 'pivot' }),
      note: `Sum of a[${l}..${r}] = P[${r + 1}] − P[${l}] = ${p[r + 1]} − ${p[l]} = ${p[r + 1] - p[l]}.`,
      line: 'query',
      vars: { l, r, sum: p[r + 1] - p[l] },
    });
    return t.finish();
  },
};

export const slidingWindowMax = {
  id: 'sliding-window-max',
  name: 'Sliding window maximum',
  category: 'Arrays',
  cls: 'linear',
  summary: 'Reports the maximum of every window of size k using a monotonic deque.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n)', worst: '\\Theta(n)', space: 'O(k)' },
  description: [
    'A deque holds indices whose values decrease from front to back. Before pushing index $i$, every index with a value no larger than `a[i]` is popped from the back: those elements can never be a window maximum again while `a[i]` is in the window. The front is dropped once it falls out of the window.',
    'The front of the deque is always the current window\'s maximum. Each index is pushed once and popped at most once, so the whole scan is linear, rather than the $O(nk)$ of recomputing every window.',
  ],
  formulas: [
    { label: 'Output for each window ending at $i \\ge k - 1$', tex: 'M_i = \\max_{i-k < j \\le i} a_j' },
    { label: 'Amortised cost', tex: '\\sum_i (\\text{pushes}_i + \\text{pops}_i) \\le 2n' },
  ],
  python: `
from collections import deque

def sliding_max(a, k):
    dq, out = deque(), []
    for i, x in enumerate(a):
        while dq and a[dq[-1]] <= x:     #@pop
            dq.pop()
        dq.append(i)                     #@push
        if dq[0] <= i - k:               #@expire
            dq.popleft()
        if i >= k - 1:
            out.append(a[dq[0]])         #@emit
    return out
`,
  input: {
    fields: [arrayField({ maxLen: 18 }), { key: 'k', label: 'Window size k', type: 'number', min: 1, max: 10 }],
    initial: { a: [12, 45, 23, 8, 31, 56, 14, 9, 40, 27, 18, 52], k: 3 },
    generate: () => ({ a: randInts(12, 5, 60), k: rand(2, 4) }),
  },
  run({ a, k }) {
    const t = createTrace();
    k = Math.min(k, a.length);
    const dq = [];
    const out = [];
    const view = (i, extra = {}) => {
      const s = {};
      for (let j = Math.max(0, i - k + 1); j <= i; j++) s[j] = 'range';
      dq.forEach((j) => (s[j] = 'pivot'));
      return [
        bars(a, { ...s, ...extra }, { i }),
        grid([dq.length ? dq.map((j) => `${a[j]}`) : [null]], { title: 'Deque (values, front first)' }),
        grid([out.length ? out : [null]], { title: 'Window maxima' }),
      ];
    };
    a.forEach((x, i) => {
      while (dq.length && a[dq[dq.length - 1]] <= x) {
        const j = dq.pop();
        t.step({ views: view(i, { [j]: 'swap', [i]: 'active' }), note: `${a[j]} ≤ ${x}, so ${a[j]} can never be a maximum again: pop it.`, line: 'pop', vars: { i, x } });
      }
      dq.push(i);
      t.step({ views: view(i, { [i]: 'active' }), note: `Push index ${i} (value ${x}).`, line: 'push', vars: { i, x } });
      if (dq[0] <= i - k) {
        const j = dq.shift();
        t.step({ views: view(i, { [j]: 'dim' }), note: `Index ${j} has left the window: drop it from the front.`, line: 'expire', vars: { i } });
      }
      if (i >= k - 1) {
        out.push(a[dq[0]]);
        t.step({ views: view(i, { [dq[0]]: 'found' }), note: `Maximum of window [${i - k + 1}, ${i}] is ${a[dq[0]]}.`, line: 'emit', vars: { i, max: a[dq[0]] } });
      }
    });
    return t.finish();
  },
};

const FLAG = ['k0', 'k5', 'k1'];

export const dutchFlag = {
  id: 'dutch-national-flag',
  name: 'Dutch national flag',
  category: 'Arrays',
  cls: 'linear',
  summary: 'Sorts an array of 0s, 1s and 2s in one pass with three pointers.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n)', worst: '\\Theta(n)', space: 'O(1)' },
  description: [
    'Dijkstra\'s three-way partition keeps four regions: 0s in `a[:lo]`, 1s in `a[lo:mid]`, unknown elements in `a[mid:hi+1]`, and 2s after `hi`. Each step classifies `a[mid]` and shrinks the unknown region by one.',
    'It is the partition step of three-way quicksort, which handles arrays with many duplicate keys in linear time per level instead of degrading to quadratic.',
  ],
  formulas: [
    { label: 'Invariant', tex: 'a[0..lo) = 0,\\quad a[lo..mid) = 1,\\quad a(hi..n) = 2' },
    { label: 'Each iteration shrinks the unknown region', tex: '(hi - mid + 1) \\text{ decreases by exactly } 1 \\;\\Rightarrow\\; n \\text{ iterations}' },
  ],
  python: `
def dutch_flag(a):
    lo, mid, hi = 0, 0, len(a) - 1
    while mid <= hi:                       #@loop
        if a[mid] == 0:
            a[lo], a[mid] = a[mid], a[lo]  #@zero
            lo += 1
            mid += 1
        elif a[mid] == 1:
            mid += 1                       #@one
        else:
            a[mid], a[hi] = a[hi], a[mid]  #@two
            hi -= 1
    return a
`,
  input: {
    fields: [arrayField({ min: 0, max: 2, maxLen: 20, label: 'Array of 0, 1 and 2' })],
    initial: { a: shuffle([0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 0]) },
    generate: () => ({ a: randInts(14, 0, 2) }),
  },
  run({ a }) {
    a = [...a];
    const t = createTrace();
    let lo = 0;
    let mid = 0;
    let hi = a.length - 1;
    const view = (extra = {}) => {
      const s = Object.fromEntries(a.map((v, i) => [cell(0, i), FLAG[v]]));
      for (let i = mid; i <= hi; i++) s[cell(0, i)] = 'dim';
      return [grid([a], { colLabels: a.map((_, i) => String(i)), states: { ...s, ...extra }, pointers: { lo, mid, hi } })];
    };
    t.step({ views: view(), note: 'Everything starts in the unknown region.', line: 'loop', vars: { lo, mid, hi } });
    while (mid <= hi) {
      const v = a[mid];
      if (v === 0) {
        [a[lo], a[mid]] = [a[mid], a[lo]];
        lo++;
        mid++;
        t.step({ views: view(), note: 'A 0: swap it to the front region.', line: 'zero', vars: { lo, mid, hi } });
      } else if (v === 1) {
        mid++;
        t.step({ views: view(), note: 'A 1: it is already in the middle region.', line: 'one', vars: { lo, mid, hi } });
      } else {
        [a[mid], a[hi]] = [a[hi], a[mid]];
        hi--;
        t.step({ views: view(), note: 'A 2: swap it to the back region.', line: 'two', vars: { lo, mid, hi } });
      }
    }
    t.step({ views: view(), note: 'The unknown region is empty: the array is partitioned.', line: 'loop', vars: { lo, mid, hi } });
    return t.finish();
  },
};

export const majorityVote = {
  id: 'boyer-moore-majority',
  name: 'Boyer–Moore majority vote',
  category: 'Arrays',
  cls: 'linear',
  summary: 'Finds the element that occurs more than n/2 times, using one candidate and one counter.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n)', worst: '\\Theta(n)', space: 'O(1)' },
  description: [
    'Keep a candidate and a counter. A matching element adds a vote and a different element cancels one. When the counter reaches zero, the next element becomes the new candidate.',
    'Every cancellation removes one majority and one non-majority element at most, so a true majority (more than $n/2$ occurrences) always survives as the final candidate. If no majority is guaranteed, a second pass verifies the count.',
  ],
  formulas: [
    { label: 'Majority element', tex: 'm \\text{ such that } \\#\\{i : a_i = m\\} > \\left\\lfloor \\tfrac{n}{2} \\right\\rfloor' },
    { label: 'Why it survives', tex: '\\text{count}_m - \\text{count}_{\\neq m} > 0 \\;\\Rightarrow\\; \\text{the last candidate is } m' },
  ],
  python: `
def majority(a):
    cand, count = None, 0
    for x in a:
        if count == 0:
            cand = x                         #@pick
        count += 1 if x == cand else -1      #@vote
    if a.count(cand) > len(a) // 2:          #@verify
        return cand
    return None
`,
  input: {
    fields: [arrayField({ min: 0, max: 9, label: 'Array (values 0–9)' })],
    initial: { a: [3, 1, 3, 3, 2, 3, 1, 3, 2, 3, 3, 1, 3] },
    generate: () => {
      const m = rand(0, 9);
      const others = randInts(6, 0, 9);
      return { a: shuffle([...Array(7).fill(m), ...others]) };
    },
  },
  run({ a }) {
    const t = createTrace();
    let cand = null;
    let count = 0;
    const view = (i, s) => [grid([a], { colLabels: a.map((_, j) => String(j)), states: { ...Object.fromEntries(range(i).map((j) => [cell(0, j), 'dim'])), ...s }, pointers: { i } })];
    a.forEach((x, i) => {
      if (count === 0) {
        cand = x;
        t.step({ views: view(i, { [cell(0, i)]: 'pivot' }), note: `The counter is 0, so ${x} becomes the candidate.`, line: 'pick', vars: { i, cand, count } });
      }
      count += x === cand ? 1 : -1;
      t.step({ views: view(i, { [cell(0, i)]: x === cand ? 'found' : 'swap' }), note: x === cand ? `${x} matches the candidate: +1.` : `${x} differs from ${cand}: −1.`, line: 'vote', vars: { i, cand, count } });
    });
    const occ = a.filter((x) => x === cand).length;
    const ok = occ > Math.floor(a.length / 2);
    t.step({
      views: [grid([a], { colLabels: a.map((_, j) => String(j)), states: Object.fromEntries(a.map((x, j) => [cell(0, j), x === cand ? (ok ? 'found' : 'compare') : 'dim'])) })],
      note: ok ? `${cand} appears ${occ} times out of ${a.length}: it is the majority.` : `${cand} appears only ${occ} times out of ${a.length}: there is no majority.`,
      line: 'verify',
      vars: { cand, occurrences: occ },
    });
    return t.finish();
  },
};

export const reservoirSampling = {
  id: 'reservoir-sampling',
  name: 'Reservoir sampling',
  category: 'Arrays',
  cls: 'linear',
  summary: 'Keeps a uniform random sample of k items from a stream whose length is unknown, in one pass.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n)', worst: '\\Theta(n)', space: 'O(k)' },
  description: [
    'Fill the reservoir with the first $k$ items. For item number $i$ (counting from 0), draw a random index $j$ from $0$ to $i$. If $j < k$, item $i$ replaces reservoir slot $j$. So the new item gets in with probability $k / (i + 1)$.',
    'A short induction shows every item seen so far is in the reservoir with the same probability $k / (i + 1)$. The stream never needs to be stored or even counted in advance, which is why log samplers and database `TABLESAMPLE` clauses use this method.',
  ],
  formulas: [
    { label: 'Item $i$ enters with probability', tex: 'P(\\text{enter}_i) = \\frac{k}{i + 1}' },
    { label: 'An item already in the reservoir survives step $i$ with probability', tex: '1 - \\frac{k}{i + 1} \\cdot \\frac{1}{k} = \\frac{i}{i + 1}' },
    { label: 'So after $n$ items every item is kept with probability', tex: '\\frac{k}{m + 1} \\prod_{i=m+1}^{n-1} \\frac{i}{i+1} = \\frac{k}{n}' },
  ],
  python: `
import random

def reservoir_sample(stream, k):
    sample = []
    for i, x in enumerate(stream):
        if i < k:
            sample.append(x)                     #@fill
        else:
            j = random.randint(0, i)             #@draw
            if j < k:
                sample[j] = x                    #@replace
    return sample
`,
  input: {
    fields: [arrayField({ label: 'Stream', maxLen: 20 }), { key: 'k', label: 'Sample size k', type: 'number', min: 1, max: 6 }],
    initial: { a: range(16).map((i) => (i + 1) * 3), k: 4 },
    generate: () => ({ a: randInts(16, 1, 99), k: rand(2, 5) }),
  },
  run({ a, k }) {
    const t = createTrace();
    k = Math.min(k, a.length);
    const sample = [];
    const view = (i, aS, sS) => [
      grid([a], { title: 'Stream', colLabels: a.map((_, j) => String(j)), states: { ...Object.fromEntries(range(i).map((j) => [cell(0, j), 'dim'])), ...aS }, pointers: { i } }),
      grid([sample.length ? sample : [null]], { title: `Reservoir (k = ${k})`, colLabels: sample.map((_, j) => `slot ${j}`), states: sS }),
    ];
    a.forEach((x, i) => {
      if (i < k) {
        sample.push(x);
        t.step({ views: view(i, { [cell(0, i)]: 'active' }, { [cell(0, i)]: 'swap' }), note: `The reservoir is not full yet: keep ${x}.`, line: 'fill', vars: { i, k } });
        return;
      }
      const j = rand(0, i);
      const p = `${k}/${i + 1}`;
      if (j < k) {
        const old = sample[j];
        sample[j] = x;
        t.step({ views: view(i, { [cell(0, i)]: 'found' }, { [cell(0, j)]: 'swap' }), note: `Drew j = ${j} < ${k}: ${x} replaces ${old} in slot ${j}. (Chance to enter: ${p}.)`, line: 'replace', vars: { i, j, 'P(enter)': p } });
      } else t.step({ views: view(i, { [cell(0, i)]: 'compare' }, {}), note: `Drew j = ${j} ≥ ${k}: skip ${x}. (Chance to enter was ${p}.)`, line: 'draw', vars: { i, j, 'P(enter)': p } });
    });
    t.step({ views: view(a.length, {}, Object.fromEntries(sample.map((_, j) => [cell(0, j), 'done']))), note: `Every one of the ${a.length} items had the same ${k}/${a.length} chance to end up here.`, line: 'replace', vars: { sample: sample.join(', ') } });
    return t.finish();
  },
};
