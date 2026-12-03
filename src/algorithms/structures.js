import { createTrace, grid, graph, range } from '../lib/trace.js';
import { binaryTreeLayout, forestLayout, heapLayout } from '../lib/layout.js';
import { arrayField, randInts, rand, pick, shuffle, uniqueSorted } from './util.js';

const cell = (r, c) => `${r},${c}`;

const nextPrime = (x) => {
  for (let p = x; ; p++) {
    let ok = p > 1;
    for (let d = 2; d * d <= p && ok; d++) if (p % d === 0) ok = false;
    if (ok) return p;
  }
};

export const hashTable = {
  id: 'hash-table',
  name: 'Hash table lookup',
  category: 'Data structures',
  cls: 'const',
  summary: 'Hashes a key straight to its bucket, so lookups take expected constant time.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(1)', worst: '\\Theta(n)', space: 'O(n)' },
  description: [
    'A hash function maps each key to one of $m$ buckets. With separate chaining each bucket is a short list. Insertion appends to the key\'s bucket and lookup scans only that bucket, never the whole table.',
    'With a good hash and load factor $\\alpha = n/m$ kept bounded, which means resizing when it grows, a bucket holds $1 + \\alpha$ entries on average and operations take expected $O(1)$. If every key collides into one bucket, lookups degrade to $O(n)$. This example uses Python\'s integer hash, $h(k) = k \\bmod m$.',
  ],
  formulas: [
    { label: 'Bucket index', tex: 'h(k) = k \\bmod m' },
    { label: 'Load factor', tex: '\\alpha = \\frac{n}{m}' },
    { label: 'Expected probes under simple uniform hashing', tex: '\\mathbb{E}[\\text{miss}] = \\alpha,\\qquad \\mathbb{E}[\\text{hit}] = 1 + \\frac{\\alpha}{2} - \\frac{\\alpha}{2n}' },
  ],
  python: `
class HashTable:
    def __init__(self, size=7):
        self.buckets = [[] for _ in range(size)]

    def _index(self, key):
        return hash(key) % len(self.buckets)        #@hash

    def put(self, key, value):
        bucket = self.buckets[self._index(key)]
        for i, (k, _) in enumerate(bucket):
            if k == key:
                bucket[i] = (key, value)
                return
        bucket.append((key, value))                 #@insert

    def get(self, key):
        for k, v in self.buckets[self._index(key)]:  #@scan
            if k == key:
                return v                            #@found
        return None                                 #@missing
`,
  input: {
    fields: [arrayField({ key: 'keys', label: 'Keys to insert', min: 0, max: 999, maxLen: 16, unique: true }), { key: 'lookup', label: 'Look up', type: 'number', min: 0, max: 999 }],
    initial: { keys: [15, 11, 27, 8, 12, 42, 33, 20, 6, 49], lookup: 20 },
    generate: () => {
      const keys = shuffle(uniqueSorted(10, 1, 99));
      return { keys, lookup: Math.random() < 0.8 ? pick(keys) : rand(1, 99) };
    },
  },
  run({ keys, lookup }) {
    const t = createTrace();
    // Real tables grow with n to keep the load factor bounded; start at 7 buckets.
    const m = nextPrime(Math.max(7, Math.ceil(keys.length * 0.75)));
    const buckets = range(m).map(() => []);
    const labels = range(m).map(String);
    const view = (st) => [grid(buckets.map((b) => (b.length ? b : [null])), { title: `${m} buckets`, rowLabels: labels, states: st })];
    keys.forEach((k) => {
      const h = k % m;
      buckets[h].push(k);
      t.step({ views: view({ [cell(h, buckets[h].length - 1)]: 'swap' }), note: `Insert ${k}: ${k} mod ${m} = ${h}.`, line: 'insert', vars: { key: k, bucket: h, 'load factor': (keys.indexOf(k) + 1) / m } });
    });
    const h = lookup % m;
    t.step({ views: view(Object.fromEntries(buckets[h].map((_, i) => [cell(h, i), 'range']))), note: `Look up ${lookup}: hash to bucket ${lookup} mod ${m} = ${h}.`, line: 'hash', vars: { key: lookup, bucket: h } });
    for (let i = 0; i < buckets[h].length; i++) {
      const hit = buckets[h][i] === lookup;
      t.step({ views: view({ [cell(h, i)]: hit ? 'found' : 'compare' }), note: hit ? (i ? `Found ${lookup} after ${i + 1} comparisons.` : `Found ${lookup} with the first comparison.`) : `${buckets[h][i]} is not ${lookup}.`, line: hit ? 'found' : 'scan', vars: { key: lookup, bucket: h, probes: i + 1 } });
      if (hit) return t.finish();
    }
    t.step({ views: view({}), note: `${lookup} is not in the table. Only bucket ${h} was searched.`, line: 'missing', vars: { key: lookup } });
    return t.finish();
  },
};

export const bstSearch = {
  id: 'binary-search-tree',
  name: 'Binary search tree',
  category: 'Data structures',
  cls: 'log',
  summary: 'Each node keeps smaller keys on its left and larger on its right, so a search follows one root-to-leaf path.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(\\log n)', worst: '\\Theta(n)', space: 'O(n)' },
  description: [
    'In a binary search tree every key in a node\'s left subtree is smaller than the node and every key in its right subtree is larger. Searching compares with the root and continues into one subtree, discarding the other. Insertion runs the same search and attaches the new key where it falls off the tree.',
    'The cost is the height $h$ of the tree. Random insertion order gives an expected height of about $2.99 \\ln n$, but sorted insertion produces a linked list of height $n$. Self-balancing variants (AVL, red–black, B-trees) keep $h = O(\\log n)$ in the worst case.',
  ],
  formulas: [
    { label: 'Search-tree property', tex: '\\forall\\, x \\in \\text{left}(v):\\ x < v.\\text{key},\\qquad \\forall\\, y \\in \\text{right}(v):\\ y > v.\\text{key}' },
    { label: 'Height bounds', tex: '\\lfloor \\log_2 n \\rfloor \\le h \\le n - 1' },
    { label: 'Expected height for random insertions', tex: '\\mathbb{E}[h] \\sim 4.311 \\ln n,\\qquad \\mathbb{E}[\\text{depth of a node}] \\sim 2 \\ln n' },
  ],
  python: `
class Node:
    def __init__(self, key):
        self.key, self.left, self.right = key, None, None

def insert(root, key):
    if root is None:
        return Node(key)                  #@new
    if key < root.key:
        root.left = insert(root.left, key)
    else:
        root.right = insert(root.right, key)
    return root

def search(root, key):
    while root is not None:
        if key == root.key:
            return root                   #@found
        root = root.left if key < root.key else root.right   #@step
    return None                           #@missing
`,
  input: {
    fields: [arrayField({ key: 'keys', label: 'Keys in insertion order', maxLen: 15, unique: true }), { key: 'target', label: 'Search for', type: 'number', min: 0, max: 999 }],
    initial: { keys: [50, 30, 70, 20, 40, 60, 80, 35, 45, 65], target: 45 },
    generate: () => {
      const keys = shuffle(uniqueSorted(11, 1, 99));
      return { keys, target: Math.random() < 0.8 ? pick(keys) : rand(1, 99) };
    },
  },
  run({ keys, target }) {
    const t = createTrace();
    let root = null;
    const nodes = [];
    const insert = (key) => {
      const node = { id: key, label: String(key), key, left: null, right: null };
      nodes.push(node);
      if (!root) return (root = node);
      let cur = root;
      for (;;) {
        if (key < cur.key) {
          if (!cur.left) return (cur.left = node);
          cur = cur.left;
        } else {
          if (!cur.right) return (cur.right = node);
          cur = cur.right;
        }
      }
    };
    const height = (n) => (n ? 1 + Math.max(height(n.left), height(n.right)) : 0);
    keys.forEach((k) => {
      insert(k);
      t.step({ views: [graph(binaryTreeLayout(root), { nodeStates: { [k]: 'swap' } })], note: `Insert ${k}.`, line: 'new', vars: { nodes: nodes.length, height: height(root) - 1 } });
    });
    const layout = binaryTreeLayout(root);
    const path = {};
    let cur = root;
    let steps = 0;
    while (cur) {
      steps++;
      if (cur.key === target) {
        t.step({ views: [graph(layout, { nodeStates: { ...path, [cur.key]: 'found' } })], note: steps > 1 ? `Found ${target} after ${steps} comparisons.` : `Found ${target} with the first comparison.`, line: 'found', vars: { comparisons: steps } });
        return t.finish();
      }
      const dir = target < cur.key ? 'left' : 'right';
      t.step({ views: [graph(layout, { nodeStates: { ...path, [cur.key]: 'compare' } })], note: `${target} ${target < cur.key ? '<' : '>'} ${cur.key}: go ${dir}.`, line: 'step', vars: { node: cur.key, comparisons: steps } });
      path[cur.key] = 'visited';
      cur = cur[dir];
    }
    t.step({ views: [graph(layout, { nodeStates: path })], note: `Fell off the tree: ${target} is not present.`, line: 'missing', vars: { comparisons: steps } });
    return t.finish();
  },
};

const heapify = (a) => {
  a = [...a];
  const n = a.length;
  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    let j = i;
    for (;;) {
      let s = j;
      const l = 2 * j + 1;
      const r = 2 * j + 2;
      if (l < n && a[l] < a[s]) s = l;
      if (r < n && a[r] < a[s]) s = r;
      if (s === j) break;
      [a[j], a[s]] = [a[s], a[j]];
      j = s;
    }
  }
  return a;
};

export const heapPush = {
  id: 'binary-heap-insert',
  name: 'Binary heap insert',
  category: 'Data structures',
  cls: 'log',
  summary: 'Appends a value to a min-heap and sifts it up until its parent is no larger.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(1)', worst: '\\Theta(\\log n)', space: 'O(1)' },
  description: [
    'A binary min-heap is a complete binary tree stored in an array, where every parent is at most its children. To insert, place the value in the next free slot, then repeatedly swap it with its parent while the parent is larger.',
    'The tree has height $\\lfloor \\log_2 n \\rfloor$, which bounds the swaps. For random insertions the expected number of swaps is constant, about 1.6, because most values belong near the bottom. Heaps power priority queues, Dijkstra, Prim, heapsort and event simulation. Python\'s `heapq` module implements exactly this.',
  ],
  formulas: [
    { label: 'Heap property', tex: 'a_{\\lfloor (i-1)/2 \\rfloor} \\le a_i \\quad \\forall\\, i > 0' },
    { label: 'Height', tex: 'h = \\lfloor \\log_2 n \\rfloor' },
  ],
  python: `
def heap_push(heap, x):
    heap.append(x)                               #@append
    i = len(heap) - 1
    while i > 0:
        parent = (i - 1) // 2
        if heap[parent] <= heap[i]:              #@compare
            break
        heap[i], heap[parent] = heap[parent], heap[i]   #@swap
        i = parent
    return heap                                  #@done
`,
  input: {
    fields: [arrayField({ key: 'heap', label: 'Heap contents', maxLen: 14 }), { key: 'x', label: 'Insert', type: 'number', min: 0, max: 999 }],
    initial: { heap: [4, 9, 7, 15, 12, 10, 20, 30, 18, 25, 16], x: 5 },
    generate: () => ({ heap: randInts(11, 5, 60), x: rand(1, 40) }),
  },
  run({ heap, x }) {
    const t = createTrace();
    const a = heapify(heap);
    const snap = (st, note, line, vars) => t.step({ views: [graph(heapLayout(a), { nodeStates: st }), grid([a], { colLabels: a.map((_, i) => String(i)), states: Object.fromEntries(Object.entries(st).map(([k, v]) => [cell(0, k), v])) })], note, line, vars });
    snap({}, 'A valid min-heap: every parent is at most its children.', 'append', {});
    a.push(x);
    let i = a.length - 1;
    snap({ [i]: 'swap' }, `Append ${x} at index ${i}, the next free leaf.`, 'append', { i });
    let swaps = 0;
    while (i > 0) {
      const p = Math.floor((i - 1) / 2);
      snap({ [i]: 'active', [p]: 'compare' }, `Compare ${a[i]} with its parent ${a[p]}.`, 'compare', { i, parent: p, swaps });
      if (a[p] <= a[i]) break;
      [a[i], a[p]] = [a[p], a[i]];
      swaps++;
      snap({ [i]: 'swap', [p]: 'swap' }, `${a[p]} is smaller: swap it up.`, 'swap', { i: p, swaps });
      i = p;
    }
    snap({ [i]: 'found' }, swaps === 1 ? `${x} is in place after 1 swap.` : `${x} is in place after ${swaps} swaps.`, 'done', { swaps });
    return t.finish();
  },
};

const parsePairs = (raw) => {
  const pairs = String(raw)
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map((p) => {
      const m = p.match(/^(\d+)-(\d+)$/);
      if (!m) throw new Error('Write each union as two numbers joined by a dash, for example 1-2.');
      const a = Number(m[1]);
      const b = Number(m[2]);
      if (a > 9 || b > 9) throw new Error('Use elements 0 to 9.');
      return [a, b];
    });
  if (!pairs.length) throw new Error('Enter at least one union, for example 1-2.');
  if (pairs.length > 14) throw new Error('Enter at most 14 unions.');
  return pairs;
};

export const unionFind = {
  id: 'union-find',
  name: 'Union–find (disjoint sets)',
  category: 'Data structures',
  cls: 'linear',
  summary: 'Merges sets and answers "same set?" in near-constant amortised time with union by rank and path compression.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(\\alpha(n))', worst: '\\Theta(\\log n)', space: 'O(n)' },
  description: [
    'Every set is a tree and its root is the set\'s name. `find` follows parent pointers to the root. `union` links the root of the shorter tree under the root of the taller one (union by rank), so trees stay shallow.',
    'Path compression makes every node on a `find` path point straight at the root. Together the two tricks give an amortised cost of $O(\\alpha(n))$ per operation, where the inverse Ackermann function $\\alpha$ is at most 4 for any $n$ that fits in the universe. A sequence of $m$ operations is therefore effectively linear, which is why it is grouped here.',
  ],
  formulas: [
    { label: 'Amortised cost of $m$ operations on $n$ elements', tex: 'O\\big(m \\, \\alpha(n)\\big)' },
    { label: 'Inverse Ackermann', tex: '\\alpha(n) = \\min\\{k : A(k, k) \\ge n\\},\\qquad \\alpha(n) \\le 4 \\text{ for } n < 2^{2^{2^{65536}}}' },
    { label: 'Union by rank alone', tex: '\\text{rank}(x) = r \\;\\Rightarrow\\; |\\text{subtree}(x)| \\ge 2^r \\;\\Rightarrow\\; h = O(\\log n)' },
  ],
  python: `
def find(parent, x):
    if parent[x] != x:
        parent[x] = find(parent, parent[x])    #@compress
    return parent[x]

def union(parent, rank, a, b):
    ra, rb = find(parent, a), find(parent, b)  #@find
    if ra == rb:
        return False                           #@same
    if rank[ra] < rank[rb]:
        ra, rb = rb, ra
    parent[rb] = ra                            #@link
    if rank[ra] == rank[rb]:
        rank[ra] += 1
    return True
`,
  input: {
    fields: [{ key: 'pairs', label: 'Unions (elements 0–9)', type: 'pairs', parse: parsePairs, format: (p) => p.map(([a, b]) => `${a}-${b}`).join(', ') }],
    initial: { pairs: [[1, 2], [3, 4], [2, 4], [5, 6], [7, 8], [6, 8], [0, 9], [4, 8], [9, 1], [3, 7]] },
    generate: () => ({ pairs: range(9).map(() => [rand(0, 9), rand(0, 9)]) }),
  },
  run({ pairs }) {
    const t = createTrace();
    const n = Math.max(10, ...pairs.flat().map((x) => x + 1));
    const parent = range(n);
    const rank = Array(n).fill(0);
    const forest = () => {
      const kids = range(n).map(() => []);
      range(n).forEach((x) => parent[x] !== x && kids[parent[x]].push(x));
      const build = (x) => ({ id: x, label: String(x), children: kids[x].map(build) });
      const g = forestLayout(range(n).filter((x) => parent[x] === x).map(build));
      g.r = 3.8;
      return g;
    };
    const snap = (st, note, line, vars) => t.step({ views: [graph(forest(), { nodeStates: st })], note, line, vars: { ...vars, sets: range(n).filter((x) => parent[x] === x).length } });
    const find = (x, st) => {
      const path = [];
      while (parent[x] !== x) {
        path.push(x);
        x = parent[x];
      }
      path.forEach((p) => (st[p] = 'visited'));
      st[x] = 'pivot';
      const compressed = path.filter((p) => parent[p] !== x);
      path.forEach((p) => (parent[p] = x));
      return [x, compressed];
    };
    snap({}, 'Ten singleton sets.', 'find', {});
    for (const [a, b] of pairs) {
      const st = {};
      const [ra, ca] = find(a, st);
      const [rb, cb] = find(b, st);
      const comp = [...ca, ...cb];
      st[a] = 'active';
      st[b] = 'active';
      if (comp.length) snap(st, comp.length === 1 ? `Path compression: ${comp[0]} now points straight at the root.` : `Path compression: ${comp.join(', ')} now point straight at the root.`, 'compress', { a, b });
      snap(st, `union(${a}, ${b}): roots are ${ra} and ${rb}.`, 'find', { a, b, 'root(a)': ra, 'root(b)': rb });
      if (ra === rb) {
        snap({ ...st, [ra]: 'compare' }, `${a} and ${b} are already in the same set.`, 'same', { a, b });
        continue;
      }
      let hi = ra;
      let lo = rb;
      if (rank[hi] < rank[lo]) [hi, lo] = [lo, hi];
      parent[lo] = hi;
      if (rank[hi] === rank[lo]) rank[hi]++;
      snap({ [hi]: 'found', [lo]: 'swap' }, `Link root ${lo} under root ${hi} (rank ${rank[hi]}).`, 'link', { a, b });
    }
    return t.finish();
  },
};

const rhoGraph = (tail, cyc) => {
  const nodes = [];
  const edges = [];
  const cx = 30 + tail * 12;
  const R = Math.max(10, cyc * 3.2);
  for (let i = 0; i < tail; i++) nodes.push({ id: i, label: String(i), x: 8 + i * 12, y: 32 });
  for (let j = 0; j < cyc; j++) {
    const ang = Math.PI + (2 * Math.PI * j) / cyc;
    nodes.push({ id: tail + j, label: String(tail + j), x: cx + R + R * Math.cos(ang), y: 32 + R * Math.sin(ang) });
  }
  const next = (i) => (i + 1 < tail + cyc ? i + 1 : tail);
  for (let i = 0; i < tail + cyc; i++) edges.push({ u: i, v: next(i) });
  const xs = nodes.map((n) => n.x);
  return { nodes, edges, directed: true, box: [Math.max(100, Math.max(...xs) + 10), 64], next };
};

export const floydCycle = {
  id: 'floyd-cycle-detection',
  name: 'Cycle detection (tortoise and hare)',
  category: 'Data structures',
  cls: 'linear',
  summary: 'Two pointers, one moving twice as fast, meet inside any cycle. The start of the cycle can then be found too.',
  complexity: { best: '\\Theta(\\mu + \\lambda)', average: '\\Theta(\\mu + \\lambda)', worst: '\\Theta(\\mu + \\lambda)', space: 'O(1)' },
  description: [
    'Walk the list with a slow pointer that moves one step at a time and a fast pointer that moves two. If there is a cycle, the fast pointer enters it and gains one position per step, so the two must meet within one lap. If there is no cycle, the fast pointer simply reaches the end.',
    'After they meet, moving one pointer back to the head and stepping both one at a time makes them meet again exactly at the first node of the cycle. That falls out of the distance algebra below. The same idea factors integers in Pollard\'s rho algorithm.',
  ],
  formulas: [
    { label: 'Tail length $\\mu$, cycle length $\\lambda$. At the meeting after $i$ steps', tex: '2i - i = i \\equiv 0 \\pmod{\\lambda},\\qquad i \\ge \\mu' },
    { label: 'Second phase meets at the cycle start', tex: '\\mu + i \\equiv \\mu \\pmod{\\lambda}' },
  ],
  python: `
def find_cycle_start(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next                 #@move
        fast = fast.next.next
        if slow is fast:
            break                        #@meet
    else:
        return None                      #@nocycle
    slow = head                          #@reset
    while slow is not fast:
        slow = slow.next                 #@walk
        fast = fast.next
    return slow                          #@start
`,
  input: {
    fields: [
      { key: 'tail', label: 'Tail length μ', type: 'number', min: 0, max: 6 },
      { key: 'cyc', label: 'Cycle length λ', type: 'number', min: 1, max: 9 },
    ],
    initial: { tail: 3, cyc: 6 },
    generate: () => ({ tail: rand(1, 5), cyc: rand(3, 8) }),
  },
  run({ tail, cyc }) {
    const t = createTrace();
    const g = rhoGraph(tail, cyc);
    const snap = (s, f, note, line, vars) => {
      const st = s === f ? { [s]: 'found' } : { [s]: 'active', [f]: 'compare' };
      const badges = s === f ? { [s]: 'S F' } : { [s]: 'S', [f]: 'F' };
      t.step({ views: [graph(g, { nodeStates: st, badges })], note, line, vars });
    };
    let s = 0;
    let f = 0;
    let steps = 0;
    snap(s, f, 'Both pointers start at the head. S moves 1 step, F moves 2.', 'move', {});
    do {
      s = g.next(s);
      f = g.next(g.next(f));
      steps++;
      snap(s, f, s === f ? `They meet at node ${s} after ${steps} steps.` : `S → ${s}, F → ${f}.`, s === f ? 'meet' : 'move', { steps });
    } while (s !== f);
    s = 0;
    snap(s, f, 'Move S back to the head. Now both move one step at a time.', 'reset', {});
    while (s !== f) {
      s = g.next(s);
      f = g.next(f);
      snap(s, f, s === f ? `They meet at node ${s}: the cycle starts here (μ = ${tail}).` : `S → ${s}, F → ${f}.`, s === f ? 'start' : 'walk', {});
    }
    return t.finish();
  },
};

export const huffman = {
  id: 'huffman-coding',
  name: 'Huffman coding',
  category: 'Data structures',
  cls: 'nlogn',
  summary: 'Builds an optimal prefix code by repeatedly merging the two least frequent symbols.',
  complexity: { best: '\\Theta(k \\log k)', average: '\\Theta(k \\log k)', worst: '\\Theta(k \\log k)', space: 'O(k)' },
  description: [
    'Start with one leaf per distinct symbol, weighted by its frequency, in a min-priority queue. Repeatedly remove the two lightest trees and join them under a new parent whose weight is their sum. When one tree remains, the path to each leaf spells its code: left is 0, right is 1.',
    'Frequent symbols end up near the root and get short codes. No code is a prefix of another, so the bit stream decodes unambiguously. Among all prefix codes, Huffman\'s minimises the total encoded length. DEFLATE (zip, PNG) and JPEG use it.',
  ],
  formulas: [
    { label: 'Encoded length to minimise', tex: 'L = \\sum_{s} f(s)\\, \\ell(s)' },
    { label: 'Entropy bound per symbol', tex: 'H \\le \\frac{L}{N} < H + 1,\\qquad H = -\\sum_s p_s \\log_2 p_s' },
    { label: 'Kraft inequality for prefix codes', tex: '\\sum_s 2^{-\\ell(s)} \\le 1' },
  ],
  python: `
import heapq
from collections import Counter

def huffman(text):
    heap = [(f, i, ch) for i, (ch, f) in enumerate(Counter(text).items())]   #@count
    heapq.heapify(heap)
    nxt = len(heap)
    while len(heap) > 1:
        f1, _, a = heapq.heappop(heap)            #@pop
        f2, _, b = heapq.heappop(heap)
        heapq.heappush(heap, (f1 + f2, nxt, (a, b)))   #@merge
        nxt += 1
    codes = {}
    def walk(node, code):
        if isinstance(node, str):
            codes[node] = code or '0'             #@code
            return
        walk(node[0], code + '0')
        walk(node[1], code + '1')
    walk(heap[0][2], '')
    return codes
`,
  input: {
    fields: [{ key: 'text', label: 'Text', type: 'string', minLen: 2, maxLen: 40 }],
    initial: { text: 'ABRACADABRA ALAKAZAM' },
    generate: () => ({ text: pick(['MISSISSIPPI RIVER', 'ABRACADABRA ALAKAZAM', 'BANANA BANDANA', 'PEPPER PICKER PETER', 'AAAAABBBBCCCDDE']) }),
  },
  run({ text }) {
    const t = createTrace();
    const freq = {};
    for (const ch of text) freq[ch] = (freq[ch] || 0) + 1;
    let id = 0;
    const show = (ch) => (ch === ' ' ? '␣' : ch);
    let heap = Object.entries(freq).map(([ch, f]) => ({ id: id++, f, label: `${show(ch)}`, ch, order: id, children: [] }));
    const sortHeap = () => heap.sort((a, b) => a.f - b.f || a.order - b.order);
    const view = (st) => {
      sortHeap();
      const g = forestLayout(heap);
      g.r = 3.6;
      const badges = {};
      const walk = (n) => {
        badges[n.id] = String(n.f);
        n.children.forEach(walk);
      };
      heap.forEach(walk);
      return graph(g, { nodeStates: st, badges });
    };
    t.step({ views: [view({})], note: `${heap.length} distinct symbols, each a leaf weighted by its count.`, line: 'count', vars: { symbols: heap.length } });
    while (heap.length > 1) {
      sortHeap();
      const [a, b] = heap;
      t.step({ views: [view({ [a.id]: 'compare', [b.id]: 'compare' })], note: `The two lightest trees weigh ${a.f} and ${b.f}.`, line: 'pop', vars: { trees: heap.length } });
      heap = heap.slice(2);
      const node = { id: id++, f: a.f + b.f, label: '', order: id, children: [a, b] };
      heap.push(node);
      t.step({ views: [view({ [node.id]: 'swap' })], note: `Merge them under a node of weight ${node.f}.`, line: 'merge', vars: { trees: heap.length } });
    }
    const codes = {};
    const walk = (n, code) => {
      if (!n.children.length) codes[n.ch] = code || '0';
      else {
        walk(n.children[0], `${code}0`);
        walk(n.children[1], `${code}1`);
      }
    };
    walk(heap[0], '');
    const entries = Object.entries(codes).sort((x, y) => x[1].length - y[1].length || x[0].localeCompare(y[0]));
    const bitsUsed = [...text].reduce((s, ch) => s + codes[ch].length, 0);
    t.step({
      views: [view({}), grid([entries.map(([ch]) => show(ch)), entries.map(([, c]) => c), entries.map(([ch]) => freq[ch])], { title: 'Codes', rowLabels: ['symbol', 'code', 'count'], cellSize: 'wide' })],
      note: `${bitsUsed} bits instead of ${text.length * 8} in 8-bit ASCII.`,
      line: 'code',
      vars: { bits: bitsUsed, 'bits per symbol': Math.round((bitsUsed / text.length) * 100) / 100 },
    });
    return t.finish();
  },
};
