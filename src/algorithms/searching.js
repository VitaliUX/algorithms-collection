import { createTrace, grid, bars, range } from '../lib/trace.js';
import { arrayField, randInts, uniqueSorted, pick, rand } from './util.js';

const row = (a, states, pointers, extra = {}) =>
  grid([a], { colLabels: a.map((_, i) => String(i)), states, pointers, ...extra });
const cell = (i) => `0,${i}`;
const cells = (from, to, state) => Object.fromEntries(range(Math.max(0, to - from + 1)).map((d) => [cell(from + d), state]));
const outside = (n, lo, hi) => {
  const s = {};
  for (let k = 0; k < n; k++) if (k < lo || k > hi) s[cell(k)] = 'dim';
  return s;
};

const sortedInput = (n, lo, hi) => {
  const a = uniqueSorted(n, lo, hi);
  return { a, target: Math.random() < 0.8 ? pick(a) : rand(lo, hi) };
};
const sortedFields = (maxLen = 20) => [
  arrayField({ sorted: true, unique: true, maxLen, label: 'Sorted array' }),
  { key: 'target', label: 'Target', type: 'number', min: -999, max: 999 },
];

export const linearSearch = {
  id: 'linear-search',
  name: 'Linear search',
  category: 'Searching',
  cls: 'linear',
  summary: 'Checks every element in turn until it finds the target.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(n)', worst: '\\Theta(n)', space: 'O(1)' },
  description: [
    'Linear search compares the target with each element from left to right and stops at the first match. It needs no preprocessing and works on unsorted data, linked lists and streams.',
    'If the target is present at a uniformly random position, the search inspects $(n + 1)/2$ elements on average. A miss always costs all $n$.',
  ],
  formulas: [
    { label: 'Expected comparisons for a hit at a uniform position', tex: '\\mathbb{E}[C] = \\frac{1}{n}\\sum_{i=1}^{n} i = \\frac{n + 1}{2}' },
    { label: 'A miss', tex: 'C_{\\text{miss}} = n' },
  ],
  python: `
def linear_search(a, target):
    for i, x in enumerate(a):        #@loop
        if x == target:              #@check
            return i                 #@found
    return -1                        #@missing
`,
  input: {
    fields: [arrayField(), { key: 'target', label: 'Target', type: 'number', min: -999, max: 999 }],
    initial: (() => {
      const a = randInts(12, 1, 60);
      return { a, target: a[7] };
    })(),
    generate: () => {
      const a = randInts(12, 1, 60);
      return { a, target: Math.random() < 0.8 ? pick(a) : rand(1, 60) };
    },
  },
  run({ a, target }) {
    const t = createTrace();
    for (let i = 0; i < a.length; i++) {
      const seen = cells(0, i - 1, 'dim');
      t.step({ views: [row(a, { ...seen, [cell(i)]: 'compare' }, { i })], note: `Is a[${i}] = ${a[i]} equal to ${target}?`, line: 'check', vars: { i, target } });
      if (a[i] === target) {
        t.step({ views: [row(a, { ...seen, [cell(i)]: 'found' }, { i })], note: i ? `Found ${target} at index ${i} after ${i + 1} comparisons.` : `Found ${target} at index ${i} with the first comparison.`, line: 'found', vars: { i, target } });
        return t.finish();
      }
    }
    t.step({ views: [row(a, cells(0, a.length - 1, 'dim'))], note: `${target} is not in the array.`, line: 'missing', vars: { target } });
    return t.finish();
  },
};

export const binarySearch = {
  id: 'binary-search',
  name: 'Binary search',
  category: 'Searching',
  cls: 'log',
  summary: 'Halves a sorted range at each step by comparing the target with the middle element.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(\\log n)', worst: '\\Theta(\\log n)', space: 'O(1)' },
  description: [
    'Binary search keeps an interval `[lo, hi]` that must contain the target if it is present. It compares the target with the middle element: equal means done, smaller means the right half can be discarded, larger means the left half can.',
    'Each comparison halves the interval, so a million sorted elements need at most 20 comparisons. The same idea, searching a monotone predicate for its first true value, appears everywhere from `bisect` to "binary search on the answer".',
  ],
  formulas: [
    { label: 'Recurrence', tex: 'T(n) = T\\!\\left(\\left\\lfloor \\tfrac{n}{2} \\right\\rfloor\\right) + O(1) = O(\\log n)' },
    { label: 'Worst-case comparisons', tex: 'C_{\\max}(n) = \\lfloor \\log_2 n \\rfloor + 1' },
    { label: 'Midpoint without overflow', tex: '\\text{mid} = \\text{lo} + \\left\\lfloor \\frac{\\text{hi} - \\text{lo}}{2} \\right\\rfloor' },
  ],
  python: `
def binary_search(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi:                  #@loop
        mid = (lo + hi) // 2         #@mid
        if a[mid] == target:
            return mid               #@found
        if a[mid] < target:
            lo = mid + 1             #@right
        else:
            hi = mid - 1             #@left
    return -1                        #@missing
`,
  input: { fields: sortedFields(24), initial: sortedInput(16, 1, 99), generate: () => sortedInput(16, 1, 99) },
  run({ a, target }) {
    const t = createTrace();
    let lo = 0;
    let hi = a.length - 1;
    let steps = 0;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      steps++;
      t.step({ views: [row(a, { ...outside(a.length, lo, hi), [cell(mid)]: 'compare' }, { lo, mid, hi })], note: `Middle of [${lo}, ${hi}] is index ${mid}, holding ${a[mid]}.`, line: 'mid', vars: { lo, mid, hi, target, comparisons: steps } });
      if (a[mid] === target) {
        t.step({ views: [row(a, { ...outside(a.length, mid, mid), [cell(mid)]: 'found' }, { mid })], note: steps > 1 ? `Found ${target} at index ${mid} after ${steps} comparisons.` : `Found ${target} at index ${mid} with the first comparison.`, line: 'found', vars: { mid, comparisons: steps } });
        return t.finish();
      }
      if (a[mid] < target) {
        lo = mid + 1;
        t.step({ views: [row(a, outside(a.length, lo, hi), { lo, hi })], note: `${a[mid]} < ${target}: discard the left half.`, line: 'right', vars: { lo, hi, comparisons: steps } });
      } else {
        hi = mid - 1;
        t.step({ views: [row(a, outside(a.length, lo, hi), { lo, hi })], note: `${a[mid]} > ${target}: discard the right half.`, line: 'left', vars: { lo, hi, comparisons: steps } });
      }
    }
    t.step({ views: [row(a, cells(0, a.length - 1, 'dim'))], note: `The interval is empty: ${target} is not present.`, line: 'missing', vars: { comparisons: steps } });
    return t.finish();
  },
};

export const exponentialSearch = {
  id: 'exponential-search',
  name: 'Exponential search',
  category: 'Searching',
  cls: 'log',
  summary: 'Doubles a bound until it passes the target, then binary-searches the last interval.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(\\log i)', worst: '\\Theta(\\log n)', space: 'O(1)' },
  description: [
    'Exponential (galloping) search probes indices $1, 2, 4, 8, \\dots$ until it finds a value at least as large as the target. The target must then lie between the previous probe and this one, and a binary search over that range finishes the job.',
    'Its cost depends on the position $i$ of the target, not on $n$. That suits unbounded or very long sorted sequences and the merge step of Timsort, where matches are expected near the front.',
  ],
  formulas: [
    { label: 'Doubling probes until $a[2^j] \\ge x$', tex: 'j^* = \\lceil \\log_2 (i + 1) \\rceil' },
    { label: 'Total comparisons', tex: 'C(i) \\le 2\\lfloor \\log_2 i \\rfloor + 1 = O(\\log i)' },
  ],
  python: `
def exponential_search(a, target):
    if a[0] == target:
        return 0
    bound = 1
    while bound < len(a) and a[bound] < target:     #@grow
        bound *= 2
    lo, hi = bound // 2, min(bound, len(a) - 1)     #@range
    while lo <= hi:
        mid = (lo + hi) // 2                        #@mid
        if a[mid] == target:
            return mid                              #@found
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1                                       #@missing
`,
  input: { fields: sortedFields(32), initial: sortedInput(24, 1, 99), generate: () => sortedInput(24, 1, 99) },
  run({ a, target }) {
    const t = createTrace();
    const n = a.length;
    if (a[0] === target) {
      t.step({ views: [row(a, { [cell(0)]: 'found' })], note: `${target} is the first element.`, line: 'found' });
      return t.finish();
    }
    let bound = 1;
    while (bound < n) {
      t.step({ views: [row(a, { ...cells(0, bound - 1, 'range'), [cell(bound)]: 'compare' }, { bound })], note: `Probe index ${bound}: is ${a[bound]} < ${target}?`, line: 'grow', vars: { bound } });
      if (a[bound] >= target) break;
      bound *= 2;
    }
    let lo = Math.floor(bound / 2);
    let hi = Math.min(bound, n - 1);
    t.step({ views: [row(a, outside(n, lo, hi), { lo, hi })], note: `The target must be in [${lo}, ${hi}]. Binary search there.`, line: 'range', vars: { lo, hi } });
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      t.step({ views: [row(a, { ...outside(n, lo, hi), [cell(mid)]: 'compare' }, { lo, mid, hi })], note: `Compare with a[${mid}] = ${a[mid]}.`, line: 'mid', vars: { lo, mid, hi } });
      if (a[mid] === target) {
        t.step({ views: [row(a, { ...outside(n, mid, mid), [cell(mid)]: 'found' }, { mid })], note: `Found ${target} at index ${mid}.`, line: 'found', vars: { mid } });
        return t.finish();
      }
      if (a[mid] < target) lo = mid + 1;
      else hi = mid - 1;
    }
    t.step({ views: [row(a, cells(0, n - 1, 'dim'))], note: `${target} is not present.`, line: 'missing' });
    return t.finish();
  },
};

export const jumpSearch = {
  id: 'jump-search',
  name: 'Jump search',
  category: 'Searching',
  cls: 'sqrt',
  summary: 'Jumps ahead in blocks of √n, then scans linearly inside the block that must hold the target.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(\\sqrt{n})', worst: '\\Theta(\\sqrt{n})', space: 'O(1)' },
  description: [
    'Jump search on a sorted array checks the last element of each block of size $m$. Once a block\'s last element is at least the target, it scans that block from the left.',
    'The worst case costs $n/m$ jumps plus $m - 1$ steps inside the block. That sum is minimised at $m = \\sqrt{n}$. It beats binary search only when stepping backwards is expensive, as on tape or in some linked structures, because it only ever moves forward.',
  ],
  formulas: [
    { label: 'Worst-case cost for block size $m$', tex: 'f(m) = \\frac{n}{m} + m - 1' },
    { label: 'Optimal block size', tex: "f'(m) = -\\frac{n}{m^2} + 1 = 0 \\;\\Rightarrow\\; m = \\sqrt{n},\\quad f(\\sqrt{n}) = 2\\sqrt{n} - 1" },
  ],
  python: `
import math

def jump_search(a, target):
    n = len(a)
    step = max(1, int(math.sqrt(n)))               #@step
    prev, cur = 0, step
    while cur < n and a[cur - 1] < target:         #@jump
        prev, cur = cur, cur + step
    for i in range(prev, min(cur, n)):             #@scan
        if a[i] == target:
            return i                               #@found
    return -1                                      #@missing
`,
  input: { fields: sortedFields(36), initial: sortedInput(25, 1, 99), generate: () => sortedInput(25, 1, 99) },
  run({ a, target }) {
    const t = createTrace();
    const n = a.length;
    const step = Math.max(1, Math.floor(Math.sqrt(n)));
    let prev = 0;
    let cur = step;
    t.step({ views: [row(a, {})], note: `n = ${n}, so jump in blocks of ⌊√${n}⌋ = ${step}.`, line: 'step', vars: { n, step } });
    while (cur < n) {
      t.step({ views: [row(a, { ...cells(0, prev - 1, 'dim'), ...cells(prev, cur - 2, 'range'), [cell(cur - 1)]: 'compare' }, { prev, end: cur - 1 })], note: `Is the block end a[${cur - 1}] = ${a[cur - 1]} smaller than ${target}?`, line: 'jump', vars: { prev, cur, step } });
      if (a[cur - 1] >= target) break;
      prev = cur;
      cur += step;
    }
    const end = Math.min(cur, n);
    for (let i = prev; i < end; i++) {
      t.step({ views: [row(a, { ...outside(n, prev, end - 1), ...cells(prev, i - 1, 'range'), [cell(i)]: 'compare' }, { i })], note: `Scan the block: is a[${i}] = ${a[i]} the target?`, line: 'scan', vars: { prev, i } });
      if (a[i] === target) {
        t.step({ views: [row(a, { ...outside(n, i, i), [cell(i)]: 'found' }, { i })], note: `Found ${target} at index ${i}.`, line: 'found', vars: { i } });
        return t.finish();
      }
    }
    t.step({ views: [row(a, cells(0, n - 1, 'dim'))], note: `${target} is not present.`, line: 'missing' });
    return t.finish();
  },
};

export const quickselect = {
  id: 'quickselect',
  name: 'Quickselect',
  category: 'Searching',
  cls: 'linear',
  summary: 'Finds the k-th smallest element by partitioning and recursing into only one side.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n)', worst: '\\Theta(n^2)', space: 'O(1)' },
  description: [
    'Quickselect is quicksort that only follows the side containing the answer. After partitioning around a pivot, the pivot\'s index $p$ is its rank. If $p = k$ the pivot is the answer, otherwise the search continues on the left or right part alone.',
    'Because only one side is kept, the expected work is a geometric series $n + n/2 + n/4 + \\dots$ rather than quicksort\'s $n \\log n$. A bad pivot sequence still costs $\\Theta(n^2)$. The median-of-medians pivot rule guarantees linear time in the worst case.',
  ],
  formulas: [
    { label: 'Expected work with balanced pivots', tex: 'T(n) = T\\!\\left(\\tfrac{n}{2}\\right) + \\Theta(n) = \\Theta(n)\\sum_{i \\ge 0} 2^{-i} = \\Theta(n)' },
    { label: 'Median of medians, worst case', tex: 'T(n) \\le T\\!\\left(\\tfrac{n}{5}\\right) + T\\!\\left(\\tfrac{7n}{10}\\right) + O(n) = O(n)' },
  ],
  python: `
def quickselect(a, k):
    lo, hi = 0, len(a) - 1
    while True:
        pivot = a[hi]                         #@pivot
        i = lo
        for j in range(lo, hi):
            if a[j] < pivot:                  #@compare
                a[i], a[j] = a[j], a[i]       #@swap
                i += 1
        a[i], a[hi] = a[hi], a[i]             #@place
        if i == k:
            return a[i]                       #@found
        if i < k:
            lo = i + 1                        #@right
        else:
            hi = i - 1                        #@left
`,
  input: {
    fields: [arrayField({ maxLen: 18 }), { key: 'k', label: 'k (0 = smallest)', type: 'number', min: 0, max: 17 }],
    initial: { a: randInts(12, 5, 99), k: 5 },
    generate: () => ({ a: randInts(12, 5, 99), k: rand(0, 11) }),
  },
  run({ a, k }) {
    a = [...a];
    const t = createTrace();
    const n = a.length;
    k = Math.min(k, n - 1);
    let lo = 0;
    let hi = n - 1;
    const dimOut = () => {
      const s = {};
      for (let x = 0; x < n; x++) if (x < lo || x > hi) s[x] = 'dim';
      return s;
    };
    for (;;) {
      const pivot = a[hi];
      t.step({ views: [bars(a, { ...dimOut(), [hi]: 'pivot' }, { lo, hi, k })], note: `Look for rank ${k} in [${lo}, ${hi}]. Pivot is ${pivot}.`, line: 'pivot', vars: { lo, hi, k, pivot } });
      let i = lo;
      for (let j = lo; j < hi; j++) {
        t.step({ views: [bars(a, { ...dimOut(), [hi]: 'pivot', [j]: 'compare' }, { i, j })], note: `Is ${a[j]} smaller than ${pivot}?`, line: 'compare', vars: { lo, hi, i, j, pivot } });
        if (a[j] < pivot) {
          [a[i], a[j]] = [a[j], a[i]];
          t.step({ views: [bars(a, { ...dimOut(), [hi]: 'pivot', [i]: 'swap', [j]: 'swap' }, { i, j })], note: `Move ${a[i]} to the left part.`, line: 'swap', vars: { lo, hi, i, j, pivot } });
          i++;
        }
      }
      [a[i], a[hi]] = [a[hi], a[i]];
      t.step({ views: [bars(a, { ...dimOut(), [i]: 'pivot' }, { p: i, k })], note: `Pivot ${pivot} has rank ${i}.`, line: 'place', vars: { p: i, k } });
      if (i === k) {
        t.step({ views: [bars(a, { ...Object.fromEntries(range(n).map((x) => [x, 'dim'])), [i]: 'found' }, { k })], note: `Rank ${k} found: the answer is ${a[i]}.`, line: 'found', vars: { answer: a[i] } });
        return t.finish();
      }
      if (i < k) lo = i + 1;
      else hi = i - 1;
      t.step({ views: [bars(a, dimOut(), { lo, hi, k })], note: i < k ? `${i} < ${k}: keep only the right part.` : `${i} > ${k}: keep only the left part.`, line: i < k ? 'right' : 'left', vars: { lo, hi, k } });
    }
  },
};

export const twoPointers = {
  id: 'two-pointer-sum',
  name: 'Two-pointer pair sum',
  category: 'Searching',
  cls: 'linear',
  summary: 'Finds two elements of a sorted array that add up to a target by moving pointers inwards from both ends.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(n)', worst: '\\Theta(n)', space: 'O(1)' },
  description: [
    'Start with one pointer at each end of a sorted array. If the pair sums to less than the target, the only way to increase the sum is to move the left pointer right. If it is too large, move the right pointer left.',
    'Each step discards one element for good, so at most $n - 1$ steps are needed. The same pattern solves 3-sum in $O(n^2)$, container-with-most-water, and merging sorted sequences.',
  ],
  formulas: [
    { label: 'Invariant: no valid pair uses a discarded index', tex: 'a_i + a_j < x \\;\\Rightarrow\\; a_i + a_{j\'} < x \\quad \\forall\\, j\' \\le j' },
    { label: 'Steps', tex: 'C(n) \\le n - 1' },
  ],
  python: `
def two_sum_sorted(a, target):
    i, j = 0, len(a) - 1
    while i < j:                     #@loop
        s = a[i] + a[j]              #@sum
        if s == target:
            return i, j              #@found
        if s < target:
            i += 1                   #@inc
        else:
            j -= 1                   #@dec
    return None                      #@missing
`,
  input: {
    fields: [arrayField({ sorted: true, label: 'Sorted array' }), { key: 'target', label: 'Target sum', type: 'number', min: -999, max: 999 }],
    initial: (() => {
      const a = uniqueSorted(14, 1, 60);
      return { a, target: a[3] + a[10] };
    })(),
    generate: () => {
      const a = uniqueSorted(14, 1, 60);
      return { a, target: a[rand(0, 6)] + a[rand(7, 13)] };
    },
  },
  run({ a, target }) {
    const t = createTrace();
    let i = 0;
    let j = a.length - 1;
    while (i < j) {
      const s = a[i] + a[j];
      const st = { ...outside(a.length, i, j), [cell(i)]: 'compare', [cell(j)]: 'compare' };
      t.step({ views: [row(a, st, { i, j })], note: `${a[i]} + ${a[j]} = ${s}.`, line: 'sum', vars: { i, j, sum: s, target } });
      if (s === target) {
        t.step({ views: [row(a, { ...outside(a.length, i, j), [cell(i)]: 'found', [cell(j)]: 'found' }, { i, j })], note: `Found: ${a[i]} + ${a[j]} = ${target}.`, line: 'found', vars: { i, j } });
        return t.finish();
      }
      if (s < target) i++;
      else j--;
      t.step({ views: [row(a, outside(a.length, i, j), { i, j })], note: s < target ? `${s} is too small: move i right.` : `${s} is too large: move j left.`, line: s < target ? 'inc' : 'dec', vars: { i, j, target } });
    }
    t.step({ views: [row(a, cells(0, a.length - 1, 'dim'))], note: `No pair adds up to ${target}.`, line: 'missing' });
    return t.finish();
  },
};

export const interpolationSearch = {
  id: 'interpolation-search',
  name: 'Interpolation search',
  category: 'Searching',
  cls: 'loglog',
  summary: 'Guesses where the target should be from its value, like opening a phone book near "S" for Smith.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(\\log \\log n)', worst: '\\Theta(n)', space: 'O(1)' },
  description: [
    'Binary search always probes the middle. Interpolation search assumes the values are spread roughly evenly and probes where the target would sit on a straight line between `a[lo]` and `a[hi]`. A target close to `a[hi]` gets probed near the right end straight away.',
    'On uniformly distributed keys the expected number of probes is only $\\log_2 \\log_2 n$: about 5 for a billion elements. On skewed data, for example values that grow exponentially, the estimate keeps landing next to one end and the search degrades to linear time.',
  ],
  formulas: [
    { label: 'Probe position', tex: '\\text{pos} = \\text{lo} + \\left\\lfloor \\frac{(x - a_{\\text{lo}})(\\text{hi} - \\text{lo})}{a_{\\text{hi}} - a_{\\text{lo}}} \\right\\rfloor' },
    { label: 'Expected probes on uniform keys (Yao and Yao, 1976)', tex: '\\mathbb{E}[C(n)] \\le \\log_2 \\log_2 n + O(1)' },
    { label: 'Why log log: the remaining range shrinks to about its square root', tex: 'n \\to \\sqrt{n} \\to n^{1/4} \\to \\cdots \\to 2 \\quad \\text{after } \\log_2 \\log_2 n \\text{ steps}' },
  ],
  python: `
def interpolation_search(a, target):
    lo, hi = 0, len(a) - 1
    while lo <= hi and a[lo] <= target <= a[hi]:          #@loop
        if a[hi] == a[lo]:
            pos = lo
        else:
            pos = lo + (target - a[lo]) * (hi - lo) // (a[hi] - a[lo])   #@probe
        if a[pos] == target:
            return pos                                    #@found
        if a[pos] < target:
            lo = pos + 1                                  #@right
        else:
            hi = pos - 1                                  #@left
    return -1                                             #@missing
`,
  input: {
    fields: sortedFields(32),
    initial: (() => {
      const a = range(24).map((i) => 3 + i * 4 + rand(0, 2));
      return { a, target: a[17] };
    })(),
    generate: () => {
      const a = range(24).map((i) => 3 + i * 4 + rand(0, 2));
      return { a, target: Math.random() < 0.8 ? pick(a) : rand(1, 99) };
    },
  },
  run({ a, target }) {
    const t = createTrace();
    const n = a.length;
    let lo = 0;
    let hi = n - 1;
    let probes = 0;
    while (lo <= hi && a[lo] <= target && target <= a[hi]) {
      const pos = a[hi] === a[lo] ? lo : lo + Math.floor(((target - a[lo]) * (hi - lo)) / (a[hi] - a[lo]));
      probes++;
      t.step({ views: [row(a, { ...outside(n, lo, hi), [cell(pos)]: 'compare' }, { lo, pos, hi })], note: `${target} sits ${Math.round(((target - a[lo]) / Math.max(1, a[hi] - a[lo])) * 100)}% of the way from ${a[lo]} to ${a[hi]}, so probe index ${pos}.`, line: 'probe', vars: { lo, hi, pos, probes } });
      if (a[pos] === target) {
        t.step({ views: [row(a, { ...outside(n, pos, pos), [cell(pos)]: 'found' }, { pos })], note: probes > 1 ? `Found ${target} at index ${pos} after ${probes} probes. Binary search would need up to ${Math.floor(Math.log2(n)) + 1}.` : `Found ${target} at index ${pos} with the first probe. Binary search would need up to ${Math.floor(Math.log2(n)) + 1}.`, line: 'found', vars: { pos, probes } });
        return t.finish();
      }
      if (a[pos] < target) lo = pos + 1;
      else hi = pos - 1;
      t.step({ views: [row(a, outside(n, lo, hi), { lo, hi })], note: a[pos] < target ? `${a[pos]} < ${target}: keep the right part.` : `${a[pos]} > ${target}: keep the left part.`, line: a[pos] < target ? 'right' : 'left', vars: { lo, hi, probes } });
    }
    t.step({ views: [row(a, cells(0, n - 1, 'dim'))], note: `${target} is outside the remaining range: not present.`, line: 'missing', vars: { probes } });
    return t.finish();
  },
};
