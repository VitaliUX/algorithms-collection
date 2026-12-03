// Algorithms that every algorithms course teaches and that complete the
// collection: red-black trees, deterministic selection, interval scheduling,
// amortized dynamic arrays, Tarjan's SCC and Boyer–Moore.
import { createTrace, bars, grid, graph, range, wrapRows, wrapKey } from '../lib/trace.js';
import { binaryTreeLayout } from '../lib/layout.js';
import { arrayField, rand, randInts, pick, shuffle, uniqueSorted } from './util.js';
import { SCC_G } from './graphs2.js';

const cell = (r, c) => `${r},${c}`;
const listRow = (items, title, states = {}) => grid([items.length ? items : [null]], { title, states });

/* ---------- Red-black tree ---------- */

export const redBlack = {
  id: 'red-black-tree',
  name: 'Red-black tree insertion',
  category: 'Data structures',
  cls: 'log',
  summary: 'A binary search tree that colours every node red or black and recolours or rotates after each insertion, so no path is more than twice as long as another.',
  complexity: { best: '\\Theta(\\log n)', average: '\\Theta(\\log n)', worst: '\\Theta(\\log n)', space: 'O(n)' },
  description: [
    'A red-black tree keeps four rules: every node is red or black, the root is black, a red node has no red child, and every path from a node down to an empty subtree passes the same number of black nodes, its black height. A path cannot have two reds in a row, so the longest path is at most twice the shortest, and the height stays below $2 \\log_2(n + 1)$.',
    'A new key goes in as a red leaf, which can only break the "no red child" rule. If the new node\'s uncle is red, the parent and uncle turn black and the grandparent turns red, and the check moves two levels up. If the uncle is black, one or two rotations finish the job, so an insertion makes at most two rotations. That cheap repair is why C++\'s `std::map`, Java\'s `TreeMap` and the Linux kernel use red-black trees rather than AVL trees.',
  ],
  formulas: [
    { label: 'Height bound', tex: 'h \\le 2 \\log_2(n + 1)' },
    { label: 'A subtree with black height $bh$ holds at least', tex: 'n \\ge 2^{\\,bh} - 1' },
    { label: 'Repairs per insertion', tex: '\\text{rotations} \\le 2, \\qquad \\text{recolourings} = O(\\log n)' },
  ],
  python: `
class Node:
    def __init__(self, key, parent=None):
        self.key, self.parent, self.red = key, parent, True
        self.left = self.right = None

class RedBlackTree:
    def __init__(self):
        self.root = None

    def rotate(self, x, d):
        o = 'right' if d == 'left' else 'left'
        y = getattr(x, o)
        setattr(x, o, getattr(y, d))
        if getattr(y, d):
            getattr(y, d).parent = x
        y.parent = x.parent
        if x.parent is None:
            self.root = y
        elif x is x.parent.left:
            x.parent.left = y
        else:
            x.parent.right = y
        setattr(y, d, x)                                 #@rotate
        x.parent = y

    def insert(self, key):
        parent, cur = None, self.root
        while cur:
            parent, cur = cur, cur.left if key < cur.key else cur.right
        z = Node(key, parent)                            #@new
        if parent is None:
            self.root = z
        elif key < parent.key:
            parent.left = z
        else:
            parent.right = z
        while z.parent and z.parent.red:
            p, g = z.parent, z.parent.parent
            side = 'left' if p is g.left else 'right'
            other = 'right' if side == 'left' else 'left'
            u = getattr(g, other)
            if u and u.red:                              #@uncle
                p.red = u.red = False                    #@recolor
                g.red = True
                z = g
            else:
                if z is getattr(p, other):               #@inner
                    z = p
                    self.rotate(z, side)
                    p = z.parent
                p.red, g.red = False, True               #@outer
                self.rotate(g, other)
        self.root.red = False                            #@root
`,
  input: {
    fields: [arrayField({ key: 'keys', label: 'Keys in insertion order', maxLen: 15, unique: true })],
    initial: { keys: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
    generate: () => ({ keys: Math.random() < 0.5 ? range(rand(8, 12)).map((i) => i + 1) : shuffle(uniqueSorted(11, 1, 99)) }),
  },
  run({ keys }) {
    const t = createTrace();
    let root = null;
    let rotations = 0;
    let recolourings = 0;
    let count = 0;
    const isRed = (n) => !!n && n.red;
    const height = (n) => (n ? 1 + Math.max(height(n.left), height(n.right)) : 0);
    const colours = () => {
      const s = {};
      const walk = (n) => {
        if (!n) return;
        s[n.id] = n.red ? 'red' : 'black';
        walk(n.left);
        walk(n.right);
      };
      walk(root);
      return s;
    };
    const show = (badges, note, line) =>
      t.step({ views: [graph(binaryTreeLayout(root), { nodeStates: colours(), badges })], note, line, vars: { nodes: count, height: height(root), rotations, recolourings } });
    const rotate = (x, d) => {
      const o = d === 'left' ? 'right' : 'left';
      const y = x[o];
      x[o] = y[d];
      if (y[d]) y[d].parent = x;
      y.parent = x.parent;
      if (!x.parent) root = y;
      else if (x === x.parent.left) x.parent.left = y;
      else x.parent.right = y;
      y[d] = x;
      x.parent = y;
      rotations++;
    };
    for (const key of keys) {
      const z = { id: key, key, label: String(key), red: true, left: null, right: null, parent: null };
      let parent = null;
      let cur = root;
      while (cur) {
        parent = cur;
        cur = key < cur.key ? cur.left : cur.right;
      }
      z.parent = parent;
      if (!parent) root = z;
      else if (key < parent.key) parent.left = z;
      else parent.right = z;
      count++;
      show({ [z.id]: 'z' }, `Insert ${key} as a red leaf.`, 'new');
      let x = z;
      while (isRed(x.parent)) {
        const p = x.parent;
        const g = p.parent;
        const side = p === g.left ? 'left' : 'right';
        const other = side === 'left' ? 'right' : 'left';
        const u = g[other];
        const roles = { [x.id]: 'z', [p.id]: 'p', [g.id]: 'g', ...(u ? { [u.id]: 'u' } : {}) };
        if (isRed(u)) {
          show(roles, `Parent ${p.key} and uncle ${u.key} are both red.`, 'uncle');
          p.red = false;
          u.red = false;
          g.red = true;
          recolourings += 3;
          show(roles, `Recolour: ${p.key} and ${u.key} turn black, ${g.key} turns red. Check again from ${g.key}.`, 'recolor');
          x = g;
          continue;
        }
        show(roles, u ? `Parent ${p.key} is red but uncle ${u.key} is black, so rotations are needed.` : `Parent ${p.key} is red and the uncle is empty, which counts as black, so rotations are needed.`, 'uncle');
        let top = p;
        if (x === p[other]) {
          rotate(p, side);
          x = p;
          top = x.parent;
          show({ [x.id]: 'z', [top.id]: 'p', [g.id]: 'g' }, side === 'left' ? `${top.key} is an inner child: rotate left at ${p.key} to straighten the path.` : `${top.key} is an inner child: rotate right at ${p.key} to straighten the path.`, ['inner', 'rotate']);
        }
        top.red = false;
        g.red = true;
        recolourings += 2;
        rotate(g, other);
        show({ [top.id]: 'p', [g.id]: 'g' }, other === 'left' ? `Colour ${top.key} black and ${g.key} red, then rotate left at ${g.key}. The tree is valid again.` : `Colour ${top.key} black and ${g.key} red, then rotate right at ${g.key}. The tree is valid again.`, ['outer', 'rotate']);
      }
      if (root.red) {
        root.red = false;
        recolourings++;
        show({ [root.id]: 'z' }, `The root ${root.key} must be black: recolour it.`, 'root');
      }
    }
    const n = keys.length;
    show({}, `${n} keys, height ${height(root)}. The red-black rules allow at most ${Math.floor(2 * Math.log2(n + 1))}.`, 'root');
    return t.finish();
  },
};

/* ---------- Median of medians ---------- */

export const medianOfMedians = {
  id: 'median-of-medians',
  name: 'Median of medians (deterministic selection)',
  category: 'Searching',
  cls: 'linear',
  summary: 'Finds the k-th smallest value in guaranteed linear time by choosing a pivot from the medians of groups of five.',
  complexity: { best: '\\Theta(n)', average: '\\Theta(n)', worst: '\\Theta(n)', space: 'O(n)' },
  description: [
    'Quickselect is fast on average, but a run of bad pivots costs $\\Theta(n^2)$. Median of medians (Blum, Floyd, Pratt, Rivest and Tarjan, 1973) chooses a pivot that is guaranteed to be good: split the values into groups of five, take the median of each group, and find the median of those medians recursively.',
    'Half of the group medians are at most the pivot, and each of those groups has at least three values at most its median, so roughly $3n/10$ values lie on each side of the pivot. The recursion costs $T(n) \\le T(n/5) + T(7n/10) + O(n)$, and because $\\tfrac{1}{5} + \\tfrac{7}{10} < 1$ that is $O(n)$ even in the worst case. The constant factor is large, so libraries use it only as a fallback, as introselect does when quickselect goes badly.',
  ],
  formulas: [
    { label: 'Values guaranteed on each side of the pivot', tex: '\\ge 3\\left(\\left\\lceil \\tfrac{1}{2} \\left\\lceil \\tfrac{n}{5} \\right\\rceil \\right\\rceil - 2\\right) \\ge \\tfrac{3n}{10} - 6' },
    { label: 'Worst-case recurrence', tex: 'T(n) \\le T\\!\\left(\\left\\lceil \\tfrac{n}{5} \\right\\rceil\\right) + T\\!\\left(\\tfrac{7n}{10} + 6\\right) + O(n) = O(n)' },
    { label: 'Why groups of five work', tex: '\\tfrac{1}{5} + \\tfrac{7}{10} = \\tfrac{9}{10} < 1' },
  ],
  python: `
def select(a, k):
    if len(a) <= 5:
        return sorted(a)[k]                              #@base
    groups = [a[i:i + 5] for i in range(0, len(a), 5)]
    medians = [sorted(g)[len(g) // 2] for g in groups]   #@medians
    pivot = select(medians, len(medians) // 2)           #@pivot
    lows = [x for x in a if x < pivot]                   #@partition
    highs = [x for x in a if x > pivot]
    equal = len(a) - len(lows) - len(highs)
    if k < len(lows):
        return select(lows, k)                           #@left
    if k < len(lows) + equal:
        return pivot                                     #@found
    return select(highs, k - len(lows) - equal)          #@right
`,
  input: {
    fields: [arrayField({ maxLen: 25 }), { key: 'k', label: 'k (0 = smallest)', type: 'number', min: 0, max: 24 }],
    initial: { a: [53, 12, 87, 34, 9, 71, 46, 25, 90, 18, 64, 37, 5, 79, 58, 41, 22, 96, 30, 67, 14, 83, 49], k: 11 },
    generate: () => ({ a: randInts(rand(16, 25), 1, 99), k: rand(0, 15) }),
  },
  run({ a, k }) {
    const t = createTrace();
    let work = 0;
    let depth = 0;
    const groupStates = (arr) => Object.fromEntries(arr.map((_, i) => [i, Math.floor(i / 5) % 2 ? 'k1' : 'k0']));
    const select = (arr, kk) => {
      depth++;
      const vars = () => ({ n: arr.length, k: kk, depth, 'values scanned': work });
      if (arr.length <= 5) {
        const s = [...arr].sort((x, y) => x - y);
        work += arr.length;
        const at = arr.indexOf(s[kk]);
        t.step({ views: [bars(arr, { [at]: 'found' })], note: `Only ${arr.length} values: sort them and take rank ${kk}, which is ${s[kk]}.`, line: 'base', vars: vars() });
        depth--;
        return s[kk];
      }
      const groups = Math.ceil(arr.length / 5);
      t.step({ views: [bars(arr, groupStates(arr))], note: `Split the ${arr.length} values into ${groups} groups of five, coloured alternately.`, line: 'medians', vars: vars() });
      const medIdx = [];
      for (let g = 0; g < arr.length; g += 5) {
        const idx = range(Math.min(5, arr.length - g)).map((q) => g + q).sort((x, y) => arr[x] - arr[y]);
        medIdx.push(idx[idx.length >> 1]);
      }
      work += arr.length;
      const meds = medIdx.map((i) => arr[i]);
      t.step({ views: [bars(arr, { ...groupStates(arr), ...Object.fromEntries(medIdx.map((i) => [i, 'compare'])) })], note: `The median of each group: ${meds.join(', ')}.`, line: 'medians', vars: vars() });
      t.step({ views: [bars(meds, {})], note: `Recurse to find the median of these ${meds.length} medians; it becomes the pivot.`, line: 'pivot', vars: vars() });
      const pivot = select(meds, meds.length >> 1);
      const lows = arr.filter((x) => x < pivot);
      const highs = arr.filter((x) => x > pivot);
      const equal = arr.length - lows.length - highs.length;
      work += arr.length;
      const part = Object.fromEntries(arr.map((x, i) => [i, x < pivot ? 'k2' : x > pivot ? 'k3' : 'pivot']));
      t.step({ views: [bars(arr, part)], note: `Pivot ${pivot}: ${lows.length} values are smaller and ${highs.length} are larger.`, line: 'partition', vars: vars() });
      let ans;
      if (kk < lows.length) {
        t.step({ views: [bars(lows, {})], note: `Rank ${kk} is among the smaller values: recurse on those ${lows.length}.`, line: 'left', vars: vars() });
        ans = select(lows, kk);
      } else if (kk < lows.length + equal) {
        t.step({ views: [bars(arr, { [arr.indexOf(pivot)]: 'found' })], note: `Rank ${kk} is the pivot itself: ${pivot}.`, line: 'found', vars: vars() });
        ans = pivot;
      } else {
        const k2 = kk - lows.length - equal;
        t.step({ views: [bars(highs, {})], note: `Rank ${kk} is among the larger values: recurse on those ${highs.length} with rank ${k2}.`, line: 'right', vars: vars() });
        ans = select(highs, k2);
      }
      depth--;
      return ans;
    };
    const kk = Math.max(0, Math.min(k, a.length - 1));
    const ans = select([...a], kk);
    const sorted = [...a].sort((x, y) => x - y);
    t.step({ views: [bars(sorted, { [kk]: 'found' })], note: `The value of rank ${kk} is ${ans}. Sorted, the array confirms it.`, line: 'found', vars: { k: kk, answer: ans, 'values scanned': work } });
    return t.finish();
  },
};

/* ---------- Interval scheduling ---------- */

const parseIntervals = (raw) => {
  const list = String(raw)
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map((p) => {
      const m = p.match(/^(\d+)-(\d+)$/);
      if (!m) throw new Error('Write each interval as start-end, for example 1-4.');
      const s = Number(m[1]);
      const e = Number(m[2]);
      if (e <= s) throw new Error('Each interval must end after it starts.');
      if (e > 24) throw new Error('Use times from 0 to 24.');
      return [s, e];
    });
  if (!list.length) throw new Error('Enter at least one interval, for example 1-4.');
  if (list.length > 14) throw new Error('Enter at most 14 intervals.');
  return list;
};

// CLRS's activity-selection example.
const CLRS_ACTIVITIES = [[1, 4], [3, 5], [0, 6], [5, 7], [3, 9], [5, 9], [6, 10], [8, 11], [8, 12], [2, 14], [12, 16]];
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export const intervalScheduling = {
  id: 'interval-scheduling',
  name: 'Interval scheduling (greedy)',
  category: 'Scheduling',
  cls: 'nlogn',
  summary: 'Chooses as many non-overlapping intervals as possible by always taking the one that finishes first.',
  complexity: { best: 'O(n \\log n)', average: '\\Theta(n \\log n)', worst: '\\Theta(n \\log n)', space: 'O(n)' },
  description: [
    'Given talks, jobs or bookings with start and finish times, interval scheduling picks as many as possible that do not overlap. The greedy rule: sort the intervals by finish time, then scan them and take every interval that starts no earlier than the last one taken ended.',
    'Finishing first is safe: an optimal schedule can always swap its first interval for the one that finishes earliest, because that one ends no later and so leaves at least as much room. Repeating the argument shows that greedy "stays ahead" of any other schedule. Other natural rules fail: the earliest start or the shortest interval can both pick too few. Once the intervals carry weights, greedy no longer works and dynamic programming is needed.',
  ],
  formulas: [
    { label: 'The greedy choice', tex: 'i_1 = \\arg\\min_i f_i, \\qquad i_{k+1} = \\arg\\min \\{\\, f_i : s_i \\ge f_{i_k} \\,\\}' },
    { label: 'Greedy stays ahead of any schedule $o$', tex: 'f_{g_r} \\le f_{o_r} \\quad \\text{for every } r' },
    { label: 'Work', tex: 'T(n) = \\underbrace{O(n \\log n)}_{\\text{sort}} + \\underbrace{O(n)}_{\\text{scan}}' },
  ],
  python: `
def schedule(intervals):
    intervals = sorted(intervals, key=lambda iv: iv[1])  #@sort
    chosen, last_end = [], float('-inf')
    for start, end in intervals:
        if start < last_end:                             #@check
            continue                                     #@skip
        chosen.append((start, end))                      #@take
        last_end = end
    return chosen
`,
  input: {
    fields: [{ key: 'intervals', label: 'Intervals (start-end)', type: 'intervals', parse: parseIntervals, format: (l) => l.map(([s, e]) => `${s}-${e}`).join(', ') }],
    initial: { intervals: CLRS_ACTIVITIES },
    generate: () =>
      range(rand(8, 12)).map(() => {
        const s = rand(0, 20);
        return [s, Math.min(24, s + rand(1, 6))];
      }),
  },
  run({ intervals }) {
    const t = createTrace();
    const items = intervals.map(([s, e], i) => ({ s, e, name: LETTERS[i % 26] }));
    const T = Math.max(...items.map((x) => x.e));
    const view = (list, states) =>
      grid(
        list.map((x) => range(T).map((c) => (c >= x.s && c < x.e ? '' : null))),
        { rowLabels: list.map((x) => `${x.name} ${x.s}–${x.e}`), colLabels: range(T).map(String), gaps: true, cellSize: 'sm', states },
      );
    const rowState = (list, r, state) => Object.fromEntries(range(list[r].e - list[r].s).map((q) => [cell(r, list[r].s + q), state]));
    t.step({ views: [view(items, Object.assign({}, ...items.map((_, r) => rowState(items, r, 'range'))))], note: `${items.length} intervals in the order given.`, line: 'sort', vars: { n: items.length } });
    const sorted = [...items].sort((x, y) => x.e - y.e);
    const st = sorted.map(() => 'range');
    const states = () => Object.assign({}, ...sorted.map((_, r) => rowState(sorted, r, st[r])));
    t.step({ views: [view(sorted, states())], note: 'Sort by finish time, earliest first.', line: 'sort', vars: { n: items.length } });
    let last = -Infinity;
    const chosen = [];
    sorted.forEach((x, r) => {
      st[r] = 'compare';
      t.step({ views: [view(sorted, states())], note: last === -Infinity ? `${x.name} (${x.s}–${x.e}) is the first to finish.` : `Does ${x.name} (${x.s}–${x.e}) start at or after ${last}?`, line: 'check', vars: { 'last end': last === -Infinity ? '—' : last, chosen: chosen.length } });
      if (x.s < last) {
        st[r] = 'bad';
        t.step({ views: [view(sorted, states())], note: `No: ${x.name} starts at ${x.s}, before ${last}. Skip it.`, line: 'skip', vars: { 'last end': last, chosen: chosen.length } });
      } else {
        st[r] = 'found';
        chosen.push(x.name);
        last = x.e;
        t.step({ views: [view(sorted, states())], note: `Take ${x.name}. The schedule is now free from ${last}.`, line: 'take', vars: { 'last end': last, chosen: chosen.length } });
      }
    });
    t.step({ views: [view(sorted, states())], note: `${chosen.length} intervals chosen: ${chosen.join(', ')}. No schedule can fit more.`, line: 'take', vars: { chosen: chosen.length } });
    return t.finish();
  },
};

/* ---------- Dynamic array ---------- */

const GROW = {
  double: (c) => 2 * c,
  half: (c) => Math.max(c + 1, Math.floor((c * 3) / 2)),
  plus4: (c) => c + 4,
};

export const dynamicArray = {
  id: 'dynamic-array',
  name: 'Dynamic array append (amortized)',
  category: 'Data structures',
  cls: 'const',
  summary: 'Appends into spare capacity and doubles the array when it is full, so n appends cost O(n) in total: O(1) amortized each.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(1)', worst: '\\Theta(n)', space: 'O(n)' },
  description: [
    'Python lists, Java\'s `ArrayList` and C++\'s `std::vector` all grow by a constant factor. The array keeps spare capacity, and an append normally writes into the next free slot. When the array is full, it allocates a bigger block, copies everything across and then writes. That one append costs $\\Theta(n)$, so a single append is linear in the worst case.',
    'Amortized analysis looks at a whole sequence instead. With doubling, the copies happen at sizes 1, 2, 4, 8, …, which add up to less than $2n$, so $n$ appends cost less than $3n$ in total: $O(1)$ amortized per append, the "average case" in the table. The potential method gets the same answer by saving two units on every cheap append to pay for the next copy. Growing by a fixed number of slots makes the copies add up to $\\Theta(n^2)$ instead; try it with the growth setting.',
  ],
  formulas: [
    { label: 'Copies over $n$ appends with doubling', tex: '\\sum_{j=0}^{\\lceil \\log_2 n \\rceil - 1} 2^j < 2n' },
    { label: 'Amortized cost per append', tex: '\\frac{n + 2n}{n} \\le 3 = O(1)' },
    { label: 'Potential method', tex: '\\Phi = 2\\,\\text{size} - \\text{capacity}, \\qquad \\hat c_i = c_i + \\Delta\\Phi = 3' },
    { label: 'Growing by a constant $c$ instead', tex: '\\sum_{j=1}^{n/c} jc = \\Theta\\!\\left(\\tfrac{n^2}{c}\\right)' },
  ],
  python: `
class DynamicArray:
    def __init__(self, grow=lambda c: 2 * c):
        self.cap, self.n, self.data, self.grow = 1, 0, [None], grow
        self.copies = 0

    def append(self, x):
        if self.n == self.cap:                           #@full
            self.cap = self.grow(self.cap)
            new = [None] * self.cap                      #@grow
            for i in range(self.n):
                new[i] = self.data[i]                    #@copy
            self.copies += self.n
            self.data = new
        self.data[self.n] = x                            #@write
        self.n += 1
`,
  input: {
    fields: [
      { key: 'n', label: 'Appends n', type: 'number', min: 1, max: 40 },
      { key: 'growth', label: 'Growth when full', type: 'select', options: [{ value: 'double', label: 'Double (×2)' }, { value: 'half', label: 'Grow by half (×1.5)' }, { value: 'plus4', label: 'Add 4 slots' }] },
    ],
    initial: { n: 17, growth: 'double' },
    generate: () => ({ n: rand(9, 33), growth: pick(Object.keys(GROW)) }),
  },
  run({ n, growth = 'double' }) {
    const t = createTrace();
    const grow = GROW[growth] || GROW.double;
    let cap = 1;
    let data = [null];
    let size = 0;
    let copies = 0;
    let total = 0;
    const costs = [];
    const W = 16;
    const slots = (states) => grid(wrapRows(data, W), { title: 'Array slots', states });
    // One bar per append, future ones flat, so the scale stays put as costs arrive.
    const costBars = (states = {}) => bars([...costs, ...Array(Math.max(0, n - costs.length)).fill(0)], { ...Object.fromEntries(range(Math.max(0, n - costs.length)).map((q) => [costs.length + q, 'dim'])), ...states });
    const filled = (state = 'done') => Object.fromEntries(range(size).map((i) => [wrapKey(i, W), state]));
    const vars = () => ({ appends: size, capacity: cap, copies, 'total work': total, 'work per append': size ? Number((total / size).toFixed(2)) : 0 });
    for (let i = 0; i < n; i++) {
      const value = i + 1;
      let copied = 0;
      if (size === cap) {
        const next = grow(cap);
        if (!t.full) t.step({ views: [slots(filled()), costBars()], note: `Full at capacity ${cap}: allocate ${next} slots.`, line: ['full', 'grow'], vars: vars() });
        const old = data;
        cap = next;
        data = Array(cap).fill(null);
        for (let q = 0; q < size; q++) data[q] = old[q];
        copied = size;
        copies += size;
        total += size;
        if (!t.full) t.step({ views: [slots(filled('swap')), costBars()], note: `Copy all ${size} values into the new array.`, line: 'copy', vars: vars() });
      }
      data[size] = value;
      size++;
      total++;
      costs.push(copied + 1);
      t.step({
        views: [slots({ ...filled(), [wrapKey(size - 1, W)]: 'found' }), costBars({ [costs.length - 1]: copied ? 'swap' : 'found' })],
        note: copied ? `Append ${value}: ${copied} copies plus one write, cost ${copied + 1}.` : `Append ${value}: one write into a free slot.`,
        line: 'write',
        vars: vars(),
      });
    }
    t.step({ views: [slots(filled()), costBars()], note: `${n} appends did ${total} units of work: ${(total / n).toFixed(2)} per append on average, against a worst single append of ${Math.max(...costs)}.`, line: 'write', vars: vars() });
    return t.finish();
  },
};

/* ---------- Tarjan's strongly connected components ---------- */

export const tarjan = {
  id: 'tarjan-scc',
  name: 'Strongly connected components (Tarjan)',
  category: 'Graphs',
  cls: 'linear',
  summary: 'One depth-first search with a stack and low-link values splits a directed graph into its strongly connected components.',
  complexity: { best: '\\Theta(V + E)', average: '\\Theta(V + E)', worst: '\\Theta(V + E)', space: 'O(V)' },
  description: [
    'Tarjan\'s algorithm (1972) finds the strongly connected components in a single depth-first search, where Kosaraju\'s needs two and a reversed graph. Each node gets an index, the order in which it was discovered, and a low-link: the smallest index it can reach from its subtree through an edge to a node that is still on the stack. Every discovered node is pushed on that stack and stays there until its component is complete.',
    'When the search finishes a node whose low-link equals its own index, nothing below it reaches higher, so the node is the root of a component: pop the stack down to it, and the popped nodes are the component. Components come out in reverse topological order. The same low-link idea on undirected graphs finds bridges, edges whose removal disconnects the graph, and articulation points, the weak spots of a network.',
  ],
  formulas: [
    { label: 'Low-link of $u$', tex: '\\text{low}(u) = \\min\\Big(\\text{index}(u),\\ \\min_{v \\text{ child}} \\text{low}(v),\\ \\min_{u \\to v,\\ v \\text{ on stack}} \\text{index}(v)\\Big)' },
    { label: 'Root of a component', tex: '\\text{low}(u) = \\text{index}(u)' },
    { label: 'Bridge in an undirected graph', tex: '(u, v) \\text{ is a bridge} \\iff \\text{low}(v) > \\text{index}(u)' },
    { label: 'Articulation point (not the root)', tex: '\\exists \\text{ child } v : \\ \\text{low}(v) \\ge \\text{index}(u)' },
  ],
  python: `
def tarjan(graph):
    index, low, on_stack, stack, comps = {}, {}, set(), [], []
    def visit(u):
        index[u] = low[u] = len(index)                   #@discover
        stack.append(u)
        on_stack.add(u)
        for v in graph[u]:
            if v not in index:
                visit(v)
                low[u] = min(low[u], low[v])             #@tree
            elif v in on_stack:
                low[u] = min(low[u], index[v])           #@back
        if low[u] == index[u]:                           #@root
            comp = []
            while True:
                v = stack.pop()
                on_stack.discard(v)
                comp.append(v)                           #@pop
                if v == u:
                    break
            comps.append(comp)
    for u in graph:
        if u not in index:
            visit(u)
    return comps
`,
  input: { fields: [], initial: {} },
  run({ graph: custom }) {
    const t = createTrace();
    const g = custom || SCC_G;
    const ids = g.nodes.map((n) => n.id);
    const adj = Object.fromEntries(ids.map((u) => [u, []]));
    g.edges.forEach(({ u, v }) => adj[u].push(v));
    const index = {};
    const low = {};
    const onStack = new Set();
    const stack = [];
    const comps = [];
    const tokens = ['k0', 'k1', 'k2', 'k3', 'k4', 'k6', 'k7'];
    const view = (cur, note, line) => {
      const ns = {};
      comps.forEach((c, i) => c.forEach((x) => (ns[x] = tokens[i % tokens.length])));
      stack.forEach((x) => (ns[x] = 'frontier'));
      if (cur) ns[cur] = 'active';
      const badges = Object.fromEntries(Object.keys(index).map((x) => [x, `${index[x]}/${low[x]}`]));
      t.step({ views: [graph(g, { nodeStates: ns, badges }), listRow(stack, 'Stack')], note, line, vars: { discovered: Object.keys(index).length, stack: stack.length, components: comps.length } });
    };
    const visit = (u) => {
      index[u] = low[u] = Object.keys(index).length;
      stack.push(u);
      onStack.add(u);
      view(u, `Discover ${u}: index ${index[u]}, low-link ${low[u]}. Push it on the stack.`, 'discover');
      for (const v of adj[u]) {
        if (!(v in index)) {
          visit(v);
          low[u] = Math.min(low[u], low[v]);
          view(u, `Back at ${u} from ${v}: low-link of ${u} is now ${low[u]}.`, 'tree');
        } else if (onStack.has(v)) {
          low[u] = Math.min(low[u], index[v]);
          view(u, `${u} → ${v} reaches a node on the stack: low-link of ${u} is now ${low[u]}.`, 'back');
        }
      }
      if (low[u] === index[u]) {
        const comp = [];
        let v;
        do {
          v = stack.pop();
          onStack.delete(v);
          comp.push(v);
        } while (v !== u);
        comps.push(comp);
        view(null, `Low-link of ${u} equals its index, so ${u} is the root of a component. Pop ${comp.join(', ')}.`, ['root', 'pop']);
      }
    };
    ids.forEach((u) => !(u in index) && visit(u));
    view(null, `${comps.length} strongly connected components from a single search.`, 'pop');
    return t.finish();
  },
};

/* ---------- Boyer–Moore ---------- */

const SAMPLES = [
  { text: 'HERE IS A SIMPLE EXAMPLE', pattern: 'EXAMPLE' },
  { text: 'FIND A NEEDLE IN A HAYSTACK', pattern: 'NEEDLE' },
  { text: 'ABABDABACDABABCABAB', pattern: 'ABABCABAB' },
  { text: 'GCATCGCAGAGAGTATACAGTACG', pattern: 'GCAGAGAG' },
];

const aligned = (text, pattern, s, states) =>
  grid(
    [text.split(''), [...Array(Math.max(0, s)).fill(null), ...pattern.split(''), ...Array(Math.max(0, text.length - s - pattern.length)).fill(null)]],
    { colLabels: range(text.length).map(String), rowLabels: ['text', 'pattern'], states, gaps: true, cellSize: text.length > 14 ? 'sm' : 'md' },
  );

export const boyerMoore = {
  id: 'boyer-moore',
  name: 'Boyer–Moore string search',
  category: 'Strings',
  cls: 'linear',
  summary: 'Compares the pattern from its last character backwards and, on a mismatch, jumps ahead using the mismatched text character.',
  complexity: { best: '\\Theta(n/m)', average: 'O(n)', worst: '\\Theta(nm)', space: 'O(\\sigma)' },
  description: [
    'Boyer–Moore lines the pattern up against the text but compares from the pattern\'s last character backwards. On a mismatch it looks at the text character that caused it. If that character does not occur in the pattern at all, the whole pattern can jump past it; otherwise the pattern shifts so that the character\'s last occurrence in the pattern lines up with it. This is the bad-character rule, and $\\sigma$ is the size of the alphabet its table covers.',
    'With a long pattern over a large alphabet the pattern often moves $m$ places at a time, so the search reads only about $n/m$ characters of the text: it gets faster as the pattern gets longer. With the bad-character rule alone the worst case is still $\\Theta(nm)$; the full algorithm adds a good-suffix rule that makes it linear. Variants of Boyer–Moore drive `grep` and the find function of many editors.',
  ],
  formulas: [
    { label: 'Last occurrence of each character', tex: '\\text{right}(c) = \\max\\{\\, j : p_j = c \\,\\}, \\text{ or } -1' },
    { label: 'Shift after a mismatch at pattern position $j$', tex: '\\Delta = \\max\\big(1,\\ j - \\text{right}(t_{i+j})\\big)' },
    { label: 'Characters read', tex: '\\approx \\tfrac{n}{m} \\text{ at best}, \\qquad \\Theta(nm) \\text{ at worst}' },
  ],
  python: `
def boyer_moore(text, pattern):
    n, m = len(text), len(pattern)
    right = {c: j for j, c in enumerate(pattern)}       #@table
    matches, i = [], 0
    while i <= n - m:
        j = m - 1
        while j >= 0 and pattern[j] == text[i + j]:      #@compare
            j -= 1
        if j < 0:
            matches.append(i)                            #@match
            i += 1
        else:
            i += max(1, j - right.get(text[i + j], -1))  #@shift
    return matches
`,
  input: {
    fields: [
      { key: 'text', label: 'Text', type: 'string', maxLen: 28 },
      { key: 'pattern', label: 'Pattern', type: 'string', maxLen: 10 },
    ],
    initial: { text: 'HERE IS A SIMPLE EXAMPLE', pattern: 'EXAMPLE' },
    generate: () => pick(SAMPLES),
  },
  run({ text, pattern }) {
    const t = createTrace();
    const n = text.length;
    const m = pattern.length;
    const right = {};
    [...pattern].forEach((c, j) => (right[c] = j));
    const letters = Object.keys(right);
    const table = grid([letters.map((c) => (c === ' ' ? '␣' : c)), letters.map((c) => right[c])], { title: 'Last occurrence in the pattern', rowLabels: ['letter', 'position'] });
    let comparisons = 0;
    const matches = [];
    if (m === 0 || m > n) {
      t.step({ views: [aligned(text, pattern, 0, {})], note: 'The pattern is empty or longer than the text.', line: 'table' });
      return t.finish();
    }
    t.step({ views: [aligned(text, pattern, 0, {}), table], note: 'Record where each letter last occurs in the pattern.', line: 'table', vars: { i: 0 } });
    let i = 0;
    while (i <= n - m) {
      let j = m - 1;
      const ok = {};
      for (;;) {
        comparisons++;
        const same = pattern[j] === text[i + j];
        t.step({
          views: [aligned(text, pattern, i, { ...ok, [cell(0, i + j)]: 'compare', [cell(1, i + j)]: 'compare' }), table],
          note: same ? `'${text[i + j]}' matches at position ${j} of the pattern.` : `'${text[i + j]}' ≠ '${pattern[j]}' at position ${j} of the pattern.`,
          line: 'compare',
          vars: { i, j, comparisons, matches: matches.length },
        });
        if (!same) break;
        ok[cell(0, i + j)] = 'found';
        ok[cell(1, i + j)] = 'found';
        j--;
        if (j < 0) break;
      }
      if (j < 0) {
        matches.push(i);
        t.step({ views: [aligned(text, pattern, i, ok), table], note: `Match at ${i}. Move one place on.`, line: 'match', vars: { i, comparisons, matches: matches.length } });
        i += 1;
        continue;
      }
      const c = text[i + j];
      const r = c in right ? right[c] : -1;
      const shift = Math.max(1, j - r);
      const shown = c === ' ' ? 'space' : `'${c}'`;
      t.step({
        views: [aligned(text, pattern, i, { ...ok, [cell(0, i + j)]: 'bad' }), table],
        note: r < 0 ? `${shown} does not occur in the pattern: jump past it, ${shift} places.` : r > j ? `${shown} last occurs further right in the pattern, so move just one place.` : `${shown} last occurs at position ${r} of the pattern: shift ${shift} places to line it up.`,
        line: 'shift',
        vars: { i, j, shift, comparisons, matches: matches.length },
      });
      i += shift;
    }
    const all = Object.fromEntries(matches.flatMap((x) => range(m).map((q) => [cell(0, x + q), 'found'])));
    t.step({ views: [aligned(text, pattern, -1, all), table], note: matches.length ? `Matches at ${matches.join(', ')} after ${comparisons} character comparisons.` : `No match, after ${comparisons} character comparisons.`, line: 'match', vars: { comparisons, matches: matches.length } });
    return t.finish();
  },
};
