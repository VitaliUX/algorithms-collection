import { createTrace, bars, grid, graph, fill, range } from '../lib/trace.js';
import { heapLayout } from '../lib/layout.js';
import { arrayField, randInts, shuffle, rand } from './util.js';

const sortInput = (n = 12, lo = 5, hi = 99, over = {}) => ({
  fields: [arrayField(over)],
  initial: { a: randInts(n, lo, hi) },
  generate: () => ({ a: randInts(n, lo, hi) }),
});

export const bubbleSort = {
  id: 'bubble-sort',
  name: 'Bubble sort',
  category: 'Sorting',
  cls: 'quad',
  summary: 'Repeatedly swaps adjacent out-of-order pairs until a pass makes no swaps.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n^2)', worst: '\\Theta(n^2)', space: 'O(1)' },
  description: [
    'Bubble sort walks the array comparing neighbours and swapping any pair that is in the wrong order. After pass $i$ the largest $i$ elements have "bubbled" to the end, so each pass can stop one position earlier.',
    'If a full pass makes no swaps the array is already sorted and the loop exits early. That is what gives the $O(n)$ best case on sorted input. It is stable and sorts in place, but the quadratic number of swaps makes it a teaching tool rather than a practical choice.',
  ],
  formulas: [
    { label: 'Comparisons in the worst case', tex: 'C(n) = \\sum_{i=1}^{n-1} (n - i) = \\frac{n(n-1)}{2}' },
    { label: 'Swaps equal the number of inversions', tex: 'S = \\#\\{(i, j) : i < j,\\ a_i > a_j\\},\\qquad \\mathbb{E}[S] = \\frac{n(n-1)}{4}' },
  ],
  python: `
def bubble_sort(a):
    n = len(a)
    for i in range(n - 1):                      #@outer
        swapped = False
        for j in range(n - 1 - i):
            if a[j] > a[j + 1]:                 #@compare
                a[j], a[j + 1] = a[j + 1], a[j] #@swap
                swapped = True
        if not swapped:                         #@early
            break
    return a                                    #@done
`,
  input: sortInput(),
  run({ a }) {
    a = [...a];
    const t = createTrace();
    const n = a.length;
    const done = {};
    const snap = (states, note, line, vars) =>
      t.step({ views: [bars(a, { ...done, ...states })], note, line, vars });
    snap({}, 'Start with the unsorted array.', 'outer', { n });
    for (let i = 0; i < n - 1; i++) {
      let swapped = false;
      for (let j = 0; j < n - 1 - i; j++) {
        snap({ [j]: 'compare', [j + 1]: 'compare' }, `Compare ${a[j]} and ${a[j + 1]}.`, 'compare', { i, j, swapped });
        if (a[j] > a[j + 1]) {
          [a[j], a[j + 1]] = [a[j + 1], a[j]];
          swapped = true;
          snap({ [j]: 'swap', [j + 1]: 'swap' }, `${a[j + 1]} is larger, so it moves right.`, 'swap', { i, j, swapped });
        }
      }
      done[n - 1 - i] = 'done';
      if (!swapped) {
        Object.assign(done, fill(n, 'done'));
        snap({}, 'A full pass without swaps: the array is sorted.', 'early', { i, swapped });
        return t.finish();
      }
    }
    Object.assign(done, fill(n, 'done'));
    snap({}, 'Sorted.', 'done', {});
    return t.finish();
  },
};

export const selectionSort = {
  id: 'selection-sort',
  name: 'Selection sort',
  category: 'Sorting',
  cls: 'quad',
  summary: 'Finds the smallest remaining element and swaps it into the next position.',
  complexity: { best: '\\Theta(n^2)', average: '\\Theta(n^2)', worst: '\\Theta(n^2)', space: 'O(1)' },
  description: [
    'Selection sort grows a sorted prefix one element at a time. For each position $i$ it scans the unsorted suffix for its minimum and swaps that minimum into place.',
    'It always performs the same number of comparisons regardless of input order, but at most $n - 1$ swaps. That makes it useful when writes are far more expensive than reads. The long-distance swap makes it unstable.',
  ],
  formulas: [
    { label: 'Comparisons, always', tex: 'C(n) = \\sum_{i=0}^{n-2} (n - 1 - i) = \\frac{n(n-1)}{2}' },
    { label: 'Swaps', tex: 'S(n) \\le n - 1' },
  ],
  python: `
def selection_sort(a):
    n = len(a)
    for i in range(n - 1):              #@outer
        m = i
        for j in range(i + 1, n):
            if a[j] < a[m]:             #@compare
                m = j                   #@newmin
        a[i], a[m] = a[m], a[i]         #@swap
    return a                            #@done
`,
  input: sortInput(),
  run({ a }) {
    a = [...a];
    const t = createTrace();
    const n = a.length;
    const done = {};
    const snap = (states, note, line, vars, ptr = {}) =>
      t.step({ views: [bars(a, { ...done, ...states }, ptr)], note, line, vars });
    for (let i = 0; i < n - 1; i++) {
      let m = i;
      snap({ [i]: 'active' }, `Find the smallest element from position ${i} on.`, 'outer', { i, m }, { i });
      for (let j = i + 1; j < n; j++) {
        snap({ [m]: 'pivot', [j]: 'compare' }, `Is ${a[j]} smaller than the current minimum ${a[m]}?`, 'compare', { i, j, m }, { i, j, min: m });
        if (a[j] < a[m]) {
          m = j;
          snap({ [m]: 'pivot' }, `New minimum: ${a[m]}.`, 'newmin', { i, j, m }, { i, min: m });
        }
      }
      [a[i], a[m]] = [a[m], a[i]];
      done[i] = 'done';
      snap({ [m]: 'swap', [i]: 'swap' }, `Swap the minimum ${a[i]} into position ${i}.`, 'swap', { i, m }, { i });
    }
    Object.assign(done, fill(n, 'done'));
    snap({}, 'Sorted.', 'done', {});
    return t.finish();
  },
};

export const insertionSort = {
  id: 'insertion-sort',
  name: 'Insertion sort',
  category: 'Sorting',
  cls: 'quad',
  summary: 'Takes each element in turn and shifts it left into its place in the sorted prefix.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n^2)', worst: '\\Theta(n^2)', space: 'O(1)' },
  description: [
    'Insertion sort keeps the prefix `a[0:i]` sorted. It lifts out `a[i]` as the key, shifts every larger prefix element one place right, and drops the key into the gap.',
    'The work is proportional to the number of inversions, so nearly sorted data is handled in almost linear time. That, plus its tiny constant factor, is why production sorts such as Timsort and introsort switch to insertion sort for short runs.',
  ],
  formulas: [
    { label: 'Running time in terms of inversions $I$', tex: 'T(n) = \\Theta(n + I),\\qquad 0 \\le I \\le \\binom{n}{2}' },
    { label: 'Expected inversions of a random permutation', tex: '\\mathbb{E}[I] = \\frac{1}{2}\\binom{n}{2} = \\frac{n(n-1)}{4}' },
  ],
  python: `
def insertion_sort(a):
    for i in range(1, len(a)):          #@outer
        key = a[i]                      #@key
        j = i - 1
        while j >= 0 and a[j] > key:    #@compare
            a[j + 1] = a[j]             #@shift
            j -= 1
        a[j + 1] = key                  #@insert
    return a                            #@done
`,
  input: sortInput(),
  run({ a }) {
    a = [...a];
    const t = createTrace();
    const n = a.length;
    const snap = (states, note, line, vars, ptr = {}) => {
      const sorted = {};
      for (let k = 0; k < Math.min(vars.i ?? n, n); k++) sorted[k] = 'range';
      t.step({ views: [bars(a, { ...sorted, ...states }, ptr)], note, line, vars });
    };
    for (let i = 1; i < n; i++) {
      const key = a[i];
      snap({ [i]: 'active' }, `Take ${key} as the key.`, 'key', { i, key }, { i });
      let j = i - 1;
      while (j >= 0) {
        snap({ [j]: 'compare', [j + 1]: 'active' }, `Is ${a[j]} greater than ${key}?`, 'compare', { i, j, key }, { j });
        if (a[j] <= key) break;
        a[j + 1] = a[j];
        snap({ [j + 1]: 'swap' }, `Shift ${a[j]} right.`, 'shift', { i, j, key }, { j });
        j--;
      }
      a[j + 1] = key;
      snap({ [j + 1]: 'found' }, `Insert ${key} at position ${j + 1}.`, 'insert', { i: i + 1, key }, {});
    }
    t.step({ views: [bars(a, fill(n, 'done'))], note: 'Sorted.', line: 'done' });
    return t.finish();
  },
};

export const shellSort = {
  id: 'shell-sort',
  name: 'Shell sort',
  category: 'Sorting',
  cls: 'quad',
  summary: 'Insertion sort over elements a gap apart, with the gap shrinking to 1.',
  complexity: { best: '\\Theta(n \\log n)', average: 'O(n^{3/2})', worst: '\\Theta(n^2)', space: 'O(1)' },
  description: [
    'Shell sort runs insertion sort on interleaved subsequences of elements that are `gap` positions apart, then shrinks the gap. Early passes move elements long distances cheaply. By the time the gap reaches 1 the array is nearly sorted, and the final ordinary insertion sort finishes quickly.',
    'Its running time depends on the gap sequence. Shell\'s original halving sequence, used here, has a $\\Theta(n^2)$ worst case. Better sequences such as Pratt\'s $2^p3^q$ reach $\\Theta(n \\log^2 n)$.',
  ],
  formulas: [
    { label: 'Shell\'s gap sequence', tex: 'h_0 = \\left\\lfloor \\tfrac{n}{2} \\right\\rfloor,\\qquad h_{k+1} = \\left\\lfloor \\tfrac{h_k}{2} \\right\\rfloor' },
    { label: 'Knuth\'s sequence, worst case $O(n^{3/2})$', tex: 'h_k = \\frac{3^k - 1}{2} = 1, 4, 13, 40, \\dots' },
  ],
  python: `
def shell_sort(a):
    gap = len(a) // 2
    while gap > 0:                                   #@gap
        for i in range(gap, len(a)):
            temp = a[i]                              #@key
            j = i
            while j >= gap and a[j - gap] > temp:    #@compare
                a[j] = a[j - gap]                    #@shift
                j -= gap
            a[j] = temp                              #@insert
        gap //= 2
    return a                                         #@done
`,
  input: sortInput(14),
  run({ a }) {
    a = [...a];
    const t = createTrace();
    const n = a.length;
    let gap = Math.floor(n / 2);
    const chain = (i, g) => {
      const s = {};
      for (let k = i % g; k < n; k += g) s[k] = 'range';
      return s;
    };
    while (gap > 0) {
      t.step({ views: [bars(a)], note: `Gap ${gap}: sort the elements that are ${gap} apart.`, line: 'gap', vars: { gap } });
      for (let i = gap; i < n; i++) {
        const temp = a[i];
        let j = i;
        t.step({ views: [bars(a, { ...chain(i, gap), [i]: 'active' })], note: `Take ${temp} at position ${i}.`, line: 'key', vars: { gap, i, temp } });
        while (j >= gap) {
          t.step({ views: [bars(a, { ...chain(i, gap), [j - gap]: 'compare', [j]: 'active' }, { j })], note: `Compare ${a[j - gap]} with ${temp}.`, line: 'compare', vars: { gap, i, j, temp } });
          if (a[j - gap] <= temp) break;
          a[j] = a[j - gap];
          t.step({ views: [bars(a, { ...chain(i, gap), [j]: 'swap' }, { j })], note: `Shift ${a[j]} forward by ${gap}.`, line: 'shift', vars: { gap, i, j, temp } });
          j -= gap;
        }
        a[j] = temp;
        t.step({ views: [bars(a, { ...chain(i, gap), [j]: 'found' })], note: `Place ${temp} at position ${j}.`, line: 'insert', vars: { gap, i, j, temp } });
      }
      gap = Math.floor(gap / 2);
    }
    t.step({ views: [bars(a, fill(n, 'done'))], note: 'Sorted.', line: 'done' });
    return t.finish();
  },
};

export const mergeSort = {
  id: 'merge-sort',
  name: 'Merge sort',
  category: 'Sorting',
  cls: 'nlogn',
  summary: 'Splits the array in half, sorts each half recursively, then merges the two sorted halves.',
  complexity: { best: '\\Theta(n \\log n)', average: '\\Theta(n \\log n)', worst: '\\Theta(n \\log n)', space: 'O(n)' },
  description: [
    'Merge sort is the textbook divide-and-conquer algorithm. Split the range at its midpoint, sort both halves recursively, and merge them by repeatedly taking the smaller front element. A merge of $k$ elements costs $O(k)$.',
    'The recursion is $\\log_2 n$ levels deep and every level merges $n$ elements in total, which gives $\\Theta(n \\log n)$ on every input. It is stable and suits linked lists and external (on-disk) sorting. Its cost is the $O(n)$ auxiliary buffer.',
  ],
  formulas: [
    { label: 'Recurrence', tex: 'T(n) = 2\\,T\\!\\left(\\tfrac{n}{2}\\right) + \\Theta(n)' },
    { label: 'Master theorem, case 2 ($a = 2$, $b = 2$, $f(n) = \\Theta(n^{\\log_b a})$)', tex: 'T(n) = \\Theta(n^{\\log_2 2} \\log n) = \\Theta(n \\log n)' },
    { label: 'Exact comparisons in the worst case', tex: 'C(n) = n\\lceil \\log_2 n \\rceil - 2^{\\lceil \\log_2 n \\rceil} + 1' },
  ],
  python: `
def merge_sort(a, lo=0, hi=None):
    if hi is None:
        hi = len(a)
    if hi - lo <= 1:                         #@base
        return a
    mid = (lo + hi) // 2                     #@split
    merge_sort(a, lo, mid)
    merge_sort(a, mid, hi)
    merge(a, lo, mid, hi)                    #@merge
    return a

def merge(a, lo, mid, hi):
    left, right = a[lo:mid], a[mid:hi]
    i = j = 0
    for k in range(lo, hi):
        if j >= len(right) or (i < len(left) and left[i] <= right[j]):   #@compare
            a[k] = left[i]                   #@takeleft
            i += 1
        else:
            a[k] = right[j]                  #@takeright
            j += 1
`,
  input: sortInput(12),
  run({ a }) {
    a = [...a];
    const t = createTrace();
    const n = a.length;
    const region = (lo, hi) => {
      const s = {};
      for (let k = 0; k < n; k++) if (k < lo || k >= hi) s[k] = 'dim';
      return s;
    };
    const rec = (lo, hi, depth) => {
      if (hi - lo <= 1) return;
      const mid = Math.floor((lo + hi) / 2);
      t.step({ views: [bars(a, region(lo, hi), { lo, mid, hi: hi - 1 })], note: `Split [${lo}, ${hi}) at ${mid}.`, line: 'split', vars: { lo, mid, hi, depth } });
      rec(lo, mid, depth + 1);
      rec(mid, hi, depth + 1);
      const left = a.slice(lo, mid);
      const right = a.slice(mid, hi);
      let i = 0;
      let j = 0;
      for (let k = lo; k < hi; k++) {
        const aux = grid([left, right], {
          title: 'Halves being merged',
          rowLabels: ['left half', 'right half'],
          states: { [`0,${i}`]: i < left.length ? 'compare' : undefined, [`1,${j}`]: j < right.length ? 'compare' : undefined },
        });
        const takeLeft = j >= right.length || (i < left.length && left[i] <= right[j]);
        const v = takeLeft ? left[i] : right[j];
        a[k] = v;
        const sts = region(lo, hi);
        sts[k] = 'swap';
        t.step({
          views: [bars(a, sts, { k }), aux],
          note: takeLeft ? `Take ${v} from the left half.` : `Take ${v} from the right half.`,
          line: ['compare', takeLeft ? 'takeleft' : 'takeright'],
          vars: { lo, mid, hi, i, j, k },
        });
        if (takeLeft) i++;
        else j++;
      }
      t.step({ views: [bars(a, { ...region(lo, hi), ...Object.fromEntries(range(hi - lo).map((d) => [lo + d, 'range'])) })], note: `[${lo}, ${hi}) is now sorted.`, line: 'merge', vars: { lo, mid, hi } });
    };
    t.step({ views: [bars(a)], note: 'Start with the whole array.', line: 'base' });
    rec(0, n, 0);
    t.step({ views: [bars(a, fill(n, 'done'))], note: 'Sorted.', line: 'merge' });
    return t.finish();
  },
};

export const quickSort = {
  id: 'quick-sort',
  name: 'Quicksort',
  category: 'Sorting',
  cls: 'nlogn',
  summary: 'Partitions around a pivot so smaller elements go left and larger go right, then recurses.',
  complexity: { best: '\\Theta(n \\log n)', average: '\\Theta(n \\log n)', worst: '\\Theta(n^2)', space: 'O(\\log n)' },
  description: [
    'Quicksort picks a pivot (here the last element, Lomuto\'s scheme) and partitions the range so every element smaller than the pivot comes before it. The pivot then sits at its final position, and both sides are sorted recursively.',
    'With balanced splits the recursion depth is $\\log n$. A random pivot gives an expected $1.39\\, n \\log_2 n$ comparisons. Always picking the extreme element, for example on already sorted input with a last-element pivot, degrades it to $\\Theta(n^2)$. Its cache-friendly in-place partition usually makes it the fastest comparison sort in practice.',
  ],
  formulas: [
    { label: 'Balanced split', tex: 'T(n) = 2\\,T\\!\\left(\\tfrac{n}{2}\\right) + \\Theta(n) = \\Theta(n \\log n)' },
    { label: 'Worst split', tex: 'T(n) = T(n - 1) + \\Theta(n) = \\Theta(n^2)' },
    { label: 'Expected comparisons with a random pivot', tex: '\\mathbb{E}[C_n] = 2(n+1)H_n - 4n \\approx 1.39\\, n \\log_2 n' },
  ],
  python: `
def quick_sort(a, lo=0, hi=None):
    if hi is None:
        hi = len(a) - 1
    if lo < hi:                              #@check
        p = partition(a, lo, hi)
        quick_sort(a, lo, p - 1)             #@recurse
        quick_sort(a, p + 1, hi)
    return a

def partition(a, lo, hi):
    pivot = a[hi]                            #@pivot
    i = lo
    for j in range(lo, hi):
        if a[j] < pivot:                     #@compare
            a[i], a[j] = a[j], a[i]          #@swap
            i += 1
    a[i], a[hi] = a[hi], a[i]                #@place
    return i
`,
  input: sortInput(12),
  run({ a }) {
    a = [...a];
    const t = createTrace();
    const n = a.length;
    const done = {};
    const view = (lo, hi, extra, ptr) => {
      const s = { ...done };
      for (let k = 0; k < n; k++) if ((k < lo || k > hi) && !done[k]) s[k] = 'dim';
      return bars(a, { ...s, ...extra }, ptr);
    };
    const rec = (lo, hi) => {
      if (lo > hi) return;
      if (lo === hi) {
        done[lo] = 'done';
        t.step({ views: [view(lo, hi)], note: `A single element is already in place.`, line: 'check', vars: { lo, hi } });
        return;
      }
      const pivot = a[hi];
      let i = lo;
      t.step({ views: [view(lo, hi, { [hi]: 'pivot' }, { lo, hi })], note: `Partition [${lo}, ${hi}] around pivot ${pivot}.`, line: 'pivot', vars: { lo, hi, pivot } });
      for (let j = lo; j < hi; j++) {
        t.step({ views: [view(lo, hi, { [hi]: 'pivot', [j]: 'compare' }, { i, j })], note: `Is ${a[j]} smaller than ${pivot}?`, line: 'compare', vars: { lo, hi, pivot, i, j } });
        if (a[j] < pivot) {
          [a[i], a[j]] = [a[j], a[i]];
          t.step({ views: [view(lo, hi, { [hi]: 'pivot', [i]: 'swap', [j]: 'swap' }, { i, j })], note: `Yes: move ${a[i]} into the left part.`, line: 'swap', vars: { lo, hi, pivot, i, j } });
          i++;
        }
      }
      [a[i], a[hi]] = [a[hi], a[i]];
      done[i] = 'done';
      t.step({ views: [view(lo, hi, { [i]: 'done' }, { p: i })], note: `Pivot ${pivot} lands at its final position ${i}.`, line: 'place', vars: { lo, hi, pivot, p: i } });
      rec(lo, i - 1);
      rec(i + 1, hi);
    };
    rec(0, n - 1);
    t.step({ views: [bars(a, fill(n, 'done'))], note: 'Sorted.', line: 'recurse' });
    return t.finish();
  },
};

export const heapSort = {
  id: 'heap-sort',
  name: 'Heapsort',
  category: 'Sorting',
  cls: 'nlogn',
  summary: 'Builds a max-heap in place, then repeatedly moves the maximum to the end.',
  complexity: { best: 'O(n \\log n)', average: '\\Theta(n \\log n)', worst: '\\Theta(n \\log n)', space: 'O(1)' },
  description: [
    'Heapsort views the array as a complete binary tree where node $i$ has children $2i+1$ and $2i+2$. First it turns the array into a max-heap by sifting down every internal node, starting from the last. Then it swaps the root, which is the maximum, with the last heap element, shrinks the heap by one, and sifts the new root down.',
    'Building the heap takes only $O(n)$ because most nodes are near the bottom. Each of the $n - 1$ extractions costs $O(\\log n)$. Heapsort guarantees $O(n \\log n)$ with $O(1)$ extra space, but it is not stable and its jumps around memory are cache-unfriendly.',
  ],
  formulas: [
    { label: 'Children and parent of node $i$', tex: '\\text{left}(i) = 2i + 1,\\quad \\text{right}(i) = 2i + 2,\\quad \\text{parent}(i) = \\left\\lfloor \\tfrac{i-1}{2} \\right\\rfloor' },
    { label: 'Heap construction is linear', tex: '\\sum_{h=0}^{\\lfloor \\log n \\rfloor} \\left\\lceil \\frac{n}{2^{h+1}} \\right\\rceil O(h) = O\\!\\left(n \\sum_{h \\ge 0} \\frac{h}{2^h}\\right) = O(n)' },
    { label: 'Extraction phase', tex: '\\sum_{k=2}^{n} O(\\log k) = O(\\log n!) = O(n \\log n)' },
  ],
  python: `
def heap_sort(a):
    n = len(a)
    for i in range(n // 2 - 1, -1, -1):      #@build
        sift_down(a, i, n)
    for end in range(n - 1, 0, -1):
        a[0], a[end] = a[end], a[0]          #@extract
        sift_down(a, 0, end)
    return a

def sift_down(a, i, n):
    while True:
        largest = i
        l, r = 2 * i + 1, 2 * i + 2
        if l < n and a[l] > a[largest]:      #@compare
            largest = l
        if r < n and a[r] > a[largest]:
            largest = r
        if largest == i:                     #@stop
            return
        a[i], a[largest] = a[largest], a[i]  #@sift
        i = largest
`,
  input: sortInput(10, 5, 99, { maxLen: 15 }),
  run({ a }) {
    a = [...a];
    const t = createTrace();
    const n = a.length;
    let size = n;
    const snap = (states, note, line, vars) => {
      const s = {};
      for (let k = size; k < n; k++) s[k] = 'done';
      const all = { ...s, ...states };
      const tree = heapLayout(a);
      t.step({ views: [graph(tree, { nodeStates: all }), bars(a, all)], note, line, vars });
    };
    const sift = (i, line) => {
      for (;;) {
        let largest = i;
        const l = 2 * i + 1;
        const r = 2 * i + 2;
        const kids = {};
        if (l < size) kids[l] = 'compare';
        if (r < size) kids[r] = 'compare';
        if (!Object.keys(kids).length) return;
        snap({ [i]: 'active', ...kids }, `Compare ${a[i]} with its children.`, 'compare', { i, size, phase: line });
        if (l < size && a[l] > a[largest]) largest = l;
        if (r < size && a[r] > a[largest]) largest = r;
        if (largest === i) {
          snap({ [i]: 'found' }, `${a[i]} is at least as large as its children: stop.`, 'stop', { i, size });
          return;
        }
        [a[i], a[largest]] = [a[largest], a[i]];
        snap({ [i]: 'swap', [largest]: 'swap' }, `Sift ${a[largest]} down.`, 'sift', { i, largest, size });
        i = largest;
      }
    };
    snap({}, 'The array viewed as a complete binary tree.', 'build', {});
    for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
      snap({ [i]: 'active' }, `Heapify the subtree rooted at index ${i}.`, 'build', { i });
      sift(i, 'build');
    }
    snap({}, 'Max-heap built: the root holds the maximum.', 'build', {});
    for (let end = n - 1; end > 0; end--) {
      [a[0], a[end]] = [a[end], a[0]];
      size = end;
      snap({ [0]: 'swap' }, `Move the maximum ${a[end]} to position ${end}.`, 'extract', { end, size });
      sift(0, 'extract');
    }
    size = 0;
    snap({}, 'Sorted.', 'extract', {});
    return t.finish();
  },
};

export const countingSort = {
  id: 'counting-sort',
  name: 'Counting sort',
  category: 'Sorting',
  cls: 'linear',
  summary: 'Counts how many times each value occurs, then writes the values out in order.',
  complexity: { best: '\\Theta(n + k)', average: '\\Theta(n + k)', worst: '\\Theta(n + k)', space: 'O(k)' },
  description: [
    'When the keys are small integers in $[0, k]$, there is no need to compare them. Counting sort tallies each value in an array of $k + 1$ counters, then reads the counters back in order.',
    'It sidesteps the $\\Omega(n \\log n)$ lower bound because it never compares two elements. It is only worthwhile when $k = O(n)$. The stable variant turns the counts into prefix sums that give each value\'s final position, and it is the building block of radix sort.',
  ],
  formulas: [
    { label: 'Running time', tex: 'T(n, k) = \\Theta(n) + \\Theta(k) = \\Theta(n + k)' },
    { label: 'Stable variant: starting position of value $v$', tex: '\\text{pos}(v) = \\sum_{u < v} \\text{count}[u]' },
  ],
  python: `
def counting_sort(a):
    k = max(a)
    count = [0] * (k + 1)                #@init
    for x in a:
        count[x] += 1                    #@count
    out = []
    for v in range(k + 1):
        out.extend([v] * count[v])       #@emit
    return out                           #@done
`,
  input: {
    fields: [arrayField({ min: 0, max: 12, maxLen: 20, label: 'Array (values 0–12)' })],
    initial: { a: randInts(14, 0, 9) },
    generate: () => ({ a: randInts(14, 0, 9) }),
  },
  run({ a }) {
    const t = createTrace();
    const k = Math.max(...a);
    const count = new Array(k + 1).fill(0);
    const out = [];
    const cols = range(k + 1).map(String);
    const snap = (aStates, cStates, note, line, vars) =>
      t.step({
        views: [
          grid([a], { title: 'Input', states: aStates, colLabels: a.map((_, i) => String(i)) }),
          grid([count], { title: 'Counts per value', colLabels: cols, states: cStates }),
          grid([out.length ? out : [null]], { title: 'Output' }),
        ],
        note,
        line,
        vars,
      });
    snap({}, {}, `Make ${k + 1} counters for the values 0 to ${k}.`, 'init', { k });
    a.forEach((x, i) => {
      count[x]++;
      snap({ [`0,${i}`]: 'active' }, { [`0,${x}`]: 'swap' }, count[x] > 1 ? `Count ${x}: it has now been seen ${count[x]} times.` : `Count ${x}: seen for the first time.`, 'count', { x });
    });
    for (let v = 0; v <= k; v++) {
      if (!count[v]) continue;
      for (let c = 0; c < count[v]; c++) out.push(v);
      snap({}, { [`0,${v}`]: 'compare' }, `Write ${count[v]} × ${v}.`, 'emit', { v, 'count[v]': count[v] });
    }
    t.step({ views: [grid([out], { title: 'Sorted output', states: Object.fromEntries(out.map((_, i) => [`0,${i}`, 'done'])) })], note: 'Sorted.', line: 'done' });
    return t.finish();
  },
};

export const radixSort = {
  id: 'radix-sort',
  name: 'Radix sort (LSD)',
  category: 'Sorting',
  cls: 'linear',
  summary: 'Sorts by the last digit, then the next, using a stable bucket pass for each digit.',
  complexity: { best: '\\Theta(d(n + b))', average: '\\Theta(d(n + b))', worst: '\\Theta(d(n + b))', space: 'O(n + b)' },
  description: [
    'Least-significant-digit radix sort distributes the numbers into $b = 10$ buckets by their last digit, then collects the buckets in order. It repeats for the tens digit, the hundreds digit, and so on.',
    'Every pass is stable, so after the pass on digit $i$ the numbers are sorted by their last $i$ digits. With $d$ digits the total cost is $d$ linear passes. For fixed-width keys this is linear in $n$.',
  ],
  formulas: [
    { label: 'Digit $i$ of $x$ in base $b$', tex: '\\text{digit}_i(x) = \\left\\lfloor \\frac{x}{b^{i}} \\right\\rfloor \\bmod b' },
    { label: 'Total time for $d$-digit keys', tex: 'T = \\Theta\\big(d\\,(n + b)\\big),\\qquad d = \\lfloor \\log_b \\max a \\rfloor + 1' },
  ],
  python: `
def radix_sort(a):
    exp = 1
    while max(a) // exp > 0:                      #@pass
        buckets = [[] for _ in range(10)]
        for x in a:
            buckets[(x // exp) % 10].append(x)    #@bucket
        a = [x for b in buckets for x in b]       #@collect
        exp *= 10
    return a                                      #@done
`,
  input: {
    fields: [arrayField({ max: 999, maxLen: 14 })],
    initial: { a: randInts(10, 1, 999) },
    generate: () => ({ a: randInts(10, 1, 999) }),
  },
  run({ a }) {
    a = [...a];
    const t = createTrace();
    let exp = 1;
    const labels = range(10).map(String);
    const show = (buckets, aStates, bStates, note, line, vars) =>
      t.step({
        views: [
          grid([a], { title: 'Array', states: aStates }),
          grid(buckets.map((b) => (b.length ? b : [null])), { title: 'Buckets by digit', rowLabels: labels, states: bStates, cellSize: 'sm' }),
        ],
        note,
        line,
        vars,
      });
    while (Math.floor(Math.max(...a) / exp) > 0) {
      const buckets = range(10).map(() => []);
      const place = ['ones', 'tens', 'hundreds', 'thousands'][Math.log10(exp)] ?? `10^${Math.log10(exp)}`;
      show(buckets, {}, {}, `Pass on the ${place} digit.`, 'pass', { exp });
      a.forEach((x, i) => {
        const d = Math.floor(x / exp) % 10;
        buckets[d].push(x);
        show(buckets, { [`0,${i}`]: 'active' }, { [`${d},${buckets[d].length - 1}`]: 'swap' }, `${x} has ${place} digit ${d}.`, 'bucket', { exp, x, digit: d });
      });
      a = buckets.flat();
      show(buckets, Object.fromEntries(a.map((_, i) => [`0,${i}`, 'range'])), {}, 'Collect the buckets in order.', 'collect', { exp });
      exp *= 10;
    }
    t.step({ views: [grid([a], { title: 'Array', states: Object.fromEntries(a.map((_, i) => [`0,${i}`, 'done'])) })], note: 'Sorted.', line: 'done' });
    return t.finish();
  },
};

export const bucketSort = {
  id: 'bucket-sort',
  name: 'Bucket sort',
  category: 'Sorting',
  cls: 'linear',
  summary: 'Scatters values into range buckets, sorts each small bucket, and concatenates them.',
  complexity: { best: '\\Theta(n + k)', average: '\\Theta(n + k)', worst: '\\Theta(n^2)', space: 'O(n + k)' },
  description: [
    'Bucket sort splits the value range into $k$ equal intervals and drops each element into its interval\'s bucket. Each bucket is sorted on its own, typically with insertion sort, and the buckets are concatenated.',
    'If the input is spread roughly uniformly, each bucket holds $O(1)$ elements in expectation and the total is linear. If everything lands in one bucket it degrades to the cost of the inner sort.',
  ],
  formulas: [
    { label: 'Bucket for value $x$ when values lie in $[0, M)$', tex: 'b(x) = \\left\\lfloor \\frac{k \\cdot x}{M} \\right\\rfloor' },
    { label: 'Expected cost with uniform input and insertion sort per bucket', tex: '\\mathbb{E}[T] = \\Theta(n) + \\sum_{i=0}^{k-1} O\\big(\\mathbb{E}[n_i^2]\\big) = \\Theta\\!\\left(n + \\frac{n^2}{k}\\right)' },
  ],
  python: `
def bucket_sort(a, k=5):
    hi = max(a) + 1
    buckets = [[] for _ in range(k)]           #@init
    for x in a:
        buckets[x * k // hi].append(x)         #@scatter
    for b in buckets:
        b.sort()                               #@sortbucket
    return [x for b in buckets for x in b]     #@gather
`,
  input: sortInput(14, 1, 99, { maxLen: 20 }),
  run({ a }) {
    const t = createTrace();
    const k = 5;
    const hi = Math.max(...a) + 1;
    const buckets = range(k).map(() => []);
    const labels = range(k).map((i) => `[${Math.ceil((i * hi) / k)}, ${Math.ceil(((i + 1) * hi) / k)})`);
    const show = (aStates, bStates, note, line, vars) =>
      t.step({
        views: [
          grid([a], { title: 'Input', states: aStates }),
          grid(buckets.map((b) => (b.length ? b : [null])), { title: 'Buckets', rowLabels: labels, states: bStates }),
        ],
        note,
        line,
        vars,
      });
    show({}, {}, `Make ${k} buckets that each cover a fifth of the range.`, 'init', { k, hi });
    a.forEach((x, i) => {
      const b = Math.floor((x * k) / hi);
      buckets[b].push(x);
      show({ [`0,${i}`]: 'active' }, { [`${b},${buckets[b].length - 1}`]: 'swap' }, `${x} goes into bucket ${b}.`, 'scatter', { x, bucket: b });
    });
    buckets.forEach((b, i) => {
      b.sort((x, y) => x - y);
      show({}, Object.fromEntries(b.map((_, j) => [`${i},${j}`, 'range'])), `Sort bucket ${i}.`, 'sortbucket', { bucket: i });
    });
    const out = buckets.flat();
    t.step({ views: [grid([out], { title: 'Sorted output', states: Object.fromEntries(out.map((_, i) => [`0,${i}`, 'done'])) })], note: 'Concatenate the buckets.', line: 'gather' });
    return t.finish();
  },
};

export const bogosort = {
  id: 'bogosort',
  name: 'Bogosort',
  category: 'Sorting',
  cls: 'fact',
  summary: 'Shuffles the array at random until it happens to come out sorted.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n \\cdot n!)', worst: '\\text{unbounded}', space: 'O(1)' },
  description: [
    'Bogosort checks whether the array is sorted and, if not, shuffles it uniformly at random and tries again. Each shuffle is sorted with probability $1/n!$ (for distinct values), so the number of attempts follows a geometric distribution.',
    'It is here as the reference point for factorial growth: five elements need about 120 shuffles on average, ten need about 3.6 million. It is not guaranteed to terminate at all.',
  ],
  formulas: [
    { label: 'Probability that one shuffle is sorted', tex: 'p = \\frac{1}{n!}' },
    { label: 'Expected shuffles (geometric distribution)', tex: '\\mathbb{E}[\\text{shuffles}] = \\frac{1}{p} = n!' },
    { label: 'Expected comparisons', tex: '\\mathbb{E}[C] \\approx (e - 1)\\, n! \\;\\Rightarrow\\; \\Theta(n \\cdot n!) \\text{ work including shuffles}' },
  ],
  python: `
import random

def is_sorted(a):
    return all(a[i] <= a[i + 1] for i in range(len(a) - 1))   #@check

def bogosort(a):
    while not is_sorted(a):          #@loop
        random.shuffle(a)            #@shuffle
    return a                         #@done
`,
  input: {
    fields: [arrayField({ maxLen: 6, label: 'Array (up to 6)' })],
    initial: { a: shuffle([12, 27, 41, 58, 73]) },
    generate: () => ({ a: randInts(5, 5, 99) }),
  },
  run({ a }) {
    a = [...a];
    const t = createTrace(5000);
    const sorted = () => a.every((x, i) => i === 0 || a[i - 1] <= x);
    let tries = 0;
    while (!sorted() && !t.full) {
      t.step({ views: [bars(a)], note: `Attempt ${tries + 1}: not sorted, shuffle.`, line: 'shuffle', vars: { shuffles: tries } });
      for (let i = a.length - 1; i > 0; i--) {
        const j = rand(0, i);
        [a[i], a[j]] = [a[j], a[i]];
      }
      tries++;
    }
    t.step({ views: [bars(a, sorted() ? fill(a.length, 'done') : {})], note: sorted() ? tries === 1 ? 'Sorted after the first shuffle.' : `Sorted after ${tries} shuffles.` : 'Still not sorted.', line: 'done', vars: { shuffles: tries } });
    return t.finish();
  },
};
