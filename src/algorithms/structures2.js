import { createTrace, grid, graph, range } from '../lib/trace.js';
import { binaryTreeLayout, forestLayout } from '../lib/layout.js';
import { arrayField, randInts, rand, pick, shuffle, uniqueSorted } from './util.js';

const cell = (r, c) => `${r},${c}`;

const parseWords = (raw) => {
  const words = String(raw).toUpperCase().split(/[\s,]+/).filter(Boolean);
  if (!words.length) throw new Error('Enter at least one word.');
  if (words.length > 8) throw new Error('Enter at most 8 words.');
  if (words.some((w) => !/^[A-Z]{1,8}$/.test(w))) throw new Error('Use letters only, up to 8 per word.');
  return words;
};

export const trie = {
  id: 'trie',
  name: 'Trie (prefix tree)',
  category: 'Data structures',
  cls: 'linear',
  summary: 'Stores words letter by letter along tree paths, so prefix lookups cost only the length of the prefix.',
  complexity: { best: '\\Theta(L)', average: '\\Theta(L)', worst: '\\Theta(L)', space: 'O(\\Sigma\\, L)' },
  description: [
    'Each edge of a trie is a letter, and each word is the path from the root to a node marked "end of word". Words that share a prefix share the start of their path. Inserting or searching a word of length $L$ walks $L$ edges, however many words are stored.',
    'That is why autocomplete, spell checkers and IP routing tables use tries: "every word starting with CAR" is the subtree under the path C–A–R. The cost is linear in the key length, not in the number of keys.',
  ],
  formulas: [
    { label: 'Operations on a key of length $L$', tex: 'T_{\\text{insert}} = T_{\\text{search}} = O(L)' },
    { label: 'Nodes stored, at most', tex: '1 + \\sum_{w \\in W} |w|' },
  ],
  python: `
class TrieNode:
    def __init__(self):
        self.children, self.end = {}, False

def insert(root, word):
    node = root
    for ch in word:
        if ch not in node.children:
            node.children[ch] = TrieNode()        #@create
        node = node.children[ch]                  #@walk
    node.end = True                               #@mark

def starts_with(root, prefix):
    node = root
    for ch in prefix:
        if ch not in node.children:
            return False                          #@miss
        node = node.children[ch]                  #@follow
    return True                                   #@hit
`,
  input: {
    fields: [
      { key: 'words', label: 'Words', type: 'words', parse: parseWords, format: (w) => w.join(', ') },
      { key: 'prefix', label: 'Prefix to look up', type: 'string', maxLen: 8 },
    ],
    initial: { words: ['CAR', 'CART', 'CAT', 'DOG', 'DOT', 'CARE'], prefix: 'CAR' },
    generate: () => pick([{ words: ['TEA', 'TEN', 'TO', 'INN', 'IN', 'TED'], prefix: 'TE' }, { words: ['STAR', 'START', 'STOP', 'SPOT', 'SPIN'], prefix: 'ST' }, { words: ['CAR', 'CART', 'CAT', 'DOG', 'DOT', 'CARE'], prefix: 'DO' }]),
  },
  run({ words, prefix }) {
    const t = createTrace();
    prefix = String(prefix).toUpperCase();
    let id = 0;
    const root = { id: id++, label: '•', children: [], map: {}, end: false };
    const view = (st, note, line, vars) => {
      const g = forestLayout([root]);
      g.r = 3.6;
      const ends = {};
      const walk = (n) => {
        if (n.end) ends[n.id] = 'done';
        n.children.forEach(walk);
      };
      walk(root);
      t.step({ views: [graph(g, { nodeStates: { ...ends, ...st } })], note, line, vars });
    };
    for (const w of words) {
      let node = root;
      for (const ch of w) {
        if (!node.map[ch]) {
          const child = { id: id++, label: ch, children: [], map: {}, end: false };
          node.map[ch] = child;
          node.children.push(child);
          node.children.sort((a, b) => a.label.localeCompare(b.label));
          view({ [child.id]: 'swap' }, `Add a new node for '${ch}' in "${w}".`, 'create', { word: w });
        } else view({ [node.map[ch].id]: 'compare' }, `'${ch}' already exists: share it.`, 'walk', { word: w });
        node = node.map[ch];
      }
      node.end = true;
      view({ [node.id]: 'found' }, `Mark the end of "${w}".`, 'mark', { word: w });
    }
    let node = root;
    const path = { [root.id]: 'visited' };
    for (const ch of prefix) {
      if (!node.map[ch]) {
        view({ ...path, [node.id]: 'bad' }, `No '${ch}' below here: no word starts with "${prefix}".`, 'miss', { prefix });
        return t.finish();
      }
      node = node.map[ch];
      path[node.id] = 'visited';
      view({ ...path, [node.id]: 'active' }, `Follow '${ch}'.`, 'follow', { prefix });
    }
    const under = {};
    const collect = (n, acc) => {
      if (n.end) under[acc] = true;
      n.children.forEach((c) => collect(c, acc + c.label));
      return under;
    };
    const found = Object.keys(collect(node, prefix));
    const sub = {};
    const mark = (n) => {
      sub[n.id] = 'found';
      n.children.forEach(mark);
    };
    mark(node);
    view({ ...path, ...sub }, `"${prefix}" found after ${prefix.length} steps. Words with this prefix: ${found.join(', ') || 'none (only a prefix)'}.`, 'hit', { matches: found.length });
    return t.finish();
  },
};

export const fenwick = {
  id: 'fenwick-tree',
  name: 'Fenwick tree (binary indexed tree)',
  category: 'Data structures',
  cls: 'log',
  summary: 'Answers prefix sums and point updates in O(log n) each, by jumping along the lowest set bit of the index.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(\\log n)', worst: '\\Theta(\\log n)', space: 'O(n)' },
  description: [
    'A plain array gives $O(1)$ updates but $O(n)$ prefix sums; a prefix-sum array gives the reverse. A Fenwick tree stores in cell $i$ the sum of the last $\\text{lsb}(i)$ elements up to $i$, where $\\text{lsb}(i)$ is the lowest set bit, `i & -i`.',
    'A prefix query adds cells while clearing the lowest set bit: $13 \\to 12 \\to 8 \\to 0$. An update walks upwards by adding it: $5 \\to 6 \\to 8 \\to 16$. Either way there is one step per bit, so $O(\\log n)$. All of this fits in one array and about ten lines of code.',
  ],
  formulas: [
    { label: 'Cell $i$ covers', tex: 'T[i] = \\sum_{j = i - \\text{lsb}(i) + 1}^{i} a_j,\\qquad \\text{lsb}(i) = i \\mathbin{\\&} (-i)' },
    { label: 'Prefix query', tex: '\\text{prefix}(i) = T[i] + \\text{prefix}\\big(i - \\text{lsb}(i)\\big)' },
    { label: 'Steps per operation', tex: '\\le \\lfloor \\log_2 n \\rfloor + 1' },
  ],
  python: `
class Fenwick:
    def __init__(self, n):
        self.t = [0] * (n + 1)

    def add(self, i, delta):            # 1-based index
        while i < len(self.t):
            self.t[i] += delta          #@update
            i += i & -i

    def prefix(self, i):
        s = 0
        while i > 0:
            s += self.t[i]              #@query
            i -= i & -i
        return s
`,
  input: {
    fields: [
      arrayField({ min: -20, max: 50, maxLen: 16, label: 'Array a[1..n]' }),
      { key: 'r', label: 'Prefix sum up to r', type: 'number', min: 1, max: 16 },
      { key: 'i', label: 'Then add at i', type: 'number', min: 1, max: 16 },
      { key: 'delta', label: 'Amount', type: 'number', min: -50, max: 50 },
    ],
    initial: { a: [5, 2, 9, 1, 7, 3, 8, 6, 4, 2, 5, 1, 3, 9, 2, 6], r: 13, i: 5, delta: 10 },
    generate: () => ({ a: randInts(16, 1, 9), r: rand(5, 16), i: rand(1, 8), delta: rand(1, 9) }),
  },
  run({ a, r, i, delta }) {
    const t = createTrace();
    const n = a.length;
    r = Math.min(r, n);
    i = Math.min(i, n);
    const T = Array(n + 1).fill(0);
    for (let k = 1; k <= n; k++) for (let j = k; j <= n; j += j & -j) T[j] += a[k - 1];
    const cover = range(n).map((k) => {
      const idx = k + 1;
      const lsb = idx & -idx;
      return lsb === 1 ? `${idx}` : `${idx - lsb + 1}–${idx}`;
    });
    const view = (st, note, line, vars) =>
      t.step({ views: [grid([a, T.slice(1), cover], { rowLabels: ['a', 'T', 'covers'], colLabels: range(n).map((k) => String(k + 1)), states: st, cellSize: 'sm' })], note, line, vars });
    view({}, 'Each cell T[i] holds the sum of the lsb(i) elements ending at i.', 'query', {});
    let s = 0;
    let steps = 0;
    for (let k = r; k > 0; k -= k & -k) {
      s += T[k];
      steps++;
      const lsb = k & -k;
      const st = { [cell(1, k - 1)]: 'swap' };
      for (let j = k - lsb; j < k; j++) st[cell(0, j)] = 'range';
      view(st, `Add T[${k}] = ${T[k]} (covers ${cover[k - 1]}). Running sum ${s}. Next index ${k} − ${lsb} = ${k - lsb}.`, 'query', { index: k, 'lsb(index)': lsb, sum: s, steps });
    }
    view(Object.fromEntries(range(r).map((j) => [cell(0, j), 'found'])), `prefix(${r}) = ${s} after ${steps} steps.`, 'query', { sum: s, steps });
    a = [...a];
    a[i - 1] += delta;
    steps = 0;
    for (let k = i; k <= n; k += k & -k) {
      T[k] += delta;
      steps++;
      view({ [cell(0, i - 1)]: 'active', [cell(1, k - 1)]: 'swap' }, `a[${i}] grew by ${delta}, so update every cell that covers it: T[${k}] = ${T[k]}. Next index ${k} + ${k & -k} = ${k + (k & -k)}.`, 'update', { index: k, steps });
    }
    view({ [cell(0, i - 1)]: 'found' }, `Update done in ${steps} steps.`, 'update', { steps });
    return t.finish();
  },
};

export const segmentTree = {
  id: 'segment-tree',
  name: 'Segment tree',
  category: 'Data structures',
  cls: 'log',
  summary: 'A binary tree of range sums. Any range query visits O(log n) nodes.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(\\log n)', worst: '\\Theta(\\log n)', space: 'O(n)' },
  description: [
    'Every node stores the sum of a range: the root holds the whole array, and each child holds one half of its parent\'s range. A query for $[l, r]$ starts at the root. A node completely inside the query contributes its stored sum, a node completely outside contributes nothing, and only partially overlapping nodes recurse.',
    'At most four nodes per level do any work, so a query costs $O(\\log n)$. Unlike a Fenwick tree, the same structure works for minimum, maximum, GCD or any associative operation, and with lazy propagation it supports range updates too.',
  ],
  formulas: [
    { label: 'Node $v$ with range $[lo, hi]$', tex: 'S_v = S_{2v} + S_{2v+1},\\qquad S_v = a_{lo} \\text{ if } lo = hi' },
    { label: 'Nodes visited by a query', tex: '\\le 4 \\lceil \\log_2 n \\rceil' },
    { label: 'Build time', tex: 'T(n) = 2\\,T(n/2) + O(1) = O(n)' },
  ],
  python: `
def build(a, tree, node, lo, hi):
    if lo == hi:
        tree[node] = a[lo]                                    #@leaf
        return
    mid = (lo + hi) // 2
    build(a, tree, 2 * node, lo, mid)
    build(a, tree, 2 * node + 1, mid + 1, hi)
    tree[node] = tree[2 * node] + tree[2 * node + 1]          #@pull

def query(tree, node, lo, hi, l, r):
    if r < lo or hi < l:
        return 0                                              #@outside
    if l <= lo and hi <= r:
        return tree[node]                                     #@inside
    mid = (lo + hi) // 2                                      #@split
    return (query(tree, 2 * node, lo, mid, l, r) +
            query(tree, 2 * node + 1, mid + 1, hi, l, r))
`,
  input: {
    fields: [
      arrayField({ min: -20, max: 50, maxLen: 8, label: 'Array (up to 8)' }),
      { key: 'l', label: 'Query from l', type: 'number', min: 0, max: 7 },
      { key: 'r', label: 'to r', type: 'number', min: 0, max: 7 },
    ],
    initial: { a: [5, 8, 6, 3, 2, 7, 2, 6], l: 2, r: 6 },
    generate: () => {
      const l = rand(0, 4);
      return { a: randInts(8, 1, 9), l, r: rand(l, 7) };
    },
  },
  run({ a, l, r }) {
    const t = createTrace();
    const n = a.length;
    r = Math.min(r, n - 1);
    l = Math.min(l, r);
    const sum = {};
    const make = (node, lo, hi) => {
      const v = { id: node, lo, hi, left: null, right: null, label: '' };
      if (lo < hi) {
        const mid = (lo + hi) >> 1;
        v.left = make(2 * node, lo, mid);
        v.right = make(2 * node + 1, mid + 1, hi);
      }
      return v;
    };
    const root = make(1, 0, n - 1);
    const label = (v) => {
      v.label = v.id in sum ? String(sum[v.id]) : '';
      if (v.left) label(v.left);
      if (v.right) label(v.right);
    };
    const ranges = {};
    const collect = (v) => {
      ranges[v.id] = v.lo === v.hi ? `[${v.lo}]` : `[${v.lo},${v.hi}]`;
      if (v.left) collect(v.left);
      if (v.right) collect(v.right);
    };
    collect(root);
    const view = (st, note, line, vars) => {
      label(root);
      const g = binaryTreeLayout(root);
      g.r = 3.8;
      t.step({ views: [graph(g, { nodeStates: st, badges: ranges }), grid([a], { colLabels: a.map((_, k) => String(k)), states: Object.fromEntries(range(n).map((k) => [cell(0, k), k >= l && k <= r ? 'range' : undefined])) })], note, line, vars });
    };
    const build = (v) => {
      if (v.lo === v.hi) {
        sum[v.id] = a[v.lo];
        view({ [v.id]: 'swap' }, `Leaf ${ranges[v.id]} stores a[${v.lo}] = ${a[v.lo]}.`, 'leaf', {});
        return;
      }
      build(v.left);
      build(v.right);
      sum[v.id] = sum[v.left.id] + sum[v.right.id];
      view({ [v.id]: 'swap', [v.left.id]: 'compare', [v.right.id]: 'compare' }, `Node ${ranges[v.id]} = ${sum[v.left.id]} + ${sum[v.right.id]} = ${sum[v.id]}.`, 'pull', {});
    };
    build(root);
    const st = {};
    let visited = 0;
    const query = (v) => {
      visited++;
      if (r < v.lo || v.hi < l) {
        st[v.id] = 'dim';
        view({ ...st }, `${ranges[v.id]} is outside [${l}, ${r}]: contributes 0.`, 'outside', { visited });
        return 0;
      }
      if (l <= v.lo && v.hi <= r) {
        st[v.id] = 'found';
        view({ ...st }, `${ranges[v.id]} lies inside [${l}, ${r}]: take its sum ${sum[v.id]} without going deeper.`, 'inside', { visited });
        return sum[v.id];
      }
      st[v.id] = 'visited';
      view({ ...st, [v.id]: 'active' }, `${ranges[v.id]} partly overlaps [${l}, ${r}]: ask both children.`, 'split', { visited });
      return query(v.left) + query(v.right);
    };
    const res = query(root);
    view(st, `Sum of a[${l}..${r}] = ${res}, visiting ${visited} of ${Object.keys(sum).length} nodes.`, 'inside', { sum: res, visited });
    return t.finish();
  },
};

export const avl = {
  id: 'avl-tree',
  name: 'AVL tree insertion',
  category: 'Data structures',
  cls: 'log',
  summary: 'A binary search tree that rotates after each insertion so the two subtrees of every node differ in height by at most one.',
  complexity: { best: '\\Theta(\\log n)', average: '\\Theta(\\log n)', worst: '\\Theta(\\log n)', space: 'O(n)' },
  description: [
    'A plain binary search tree fed sorted keys degenerates into a linked list of height $n$. An AVL tree (Adelson-Velsky and Landis, 1962) stores each node\'s height. After an insertion it walks back up, and wherever the balance factor (left height minus right height) reaches $\\pm 2$, it repairs the shape with one or two rotations.',
    'A rotation is a constant-time pointer swap that keeps the in-order sequence intact. The balance rule forces the height below $1.44 \\log_2 n$, so search, insertion and deletion are all logarithmic in the worst case. The default input inserts 1 to 10 in order, the worst possible order for a plain BST.',
  ],
  formulas: [
    { label: 'Balance factor', tex: 'b(v) = h(\\text{left}(v)) - h(\\text{right}(v)) \\in \\{-1, 0, 1\\}' },
    { label: 'Fewest nodes in an AVL tree of height $h$', tex: 'N(h) = N(h-1) + N(h-2) + 1 \\approx \\varphi^{h}' },
    { label: 'Height bound', tex: 'h < 1.4405 \\log_2(n + 2) - 0.3277' },
  ],
  python: `
class Node:
    def __init__(self, key):
        self.key, self.left, self.right, self.h = key, None, None, 1

def h(n):
    return n.h if n else 0

def rotate_right(y):
    x = y.left
    y.left, x.right = x.right, y                     #@rotr
    y.h = 1 + max(h(y.left), h(y.right))
    x.h = 1 + max(h(x.left), h(x.right))
    return x

def rotate_left(x):
    y = x.right
    x.right, y.left = y.left, x                      #@rotl
    x.h = 1 + max(h(x.left), h(x.right))
    y.h = 1 + max(h(y.left), h(y.right))
    return y

def insert(node, key):
    if node is None:
        return Node(key)                             #@new
    if key < node.key:
        node.left = insert(node.left, key)
    else:
        node.right = insert(node.right, key)
    node.h = 1 + max(h(node.left), h(node.right))
    balance = h(node.left) - h(node.right)           #@balance
    if balance > 1 and key < node.left.key:
        return rotate_right(node)
    if balance < -1 and key >= node.right.key:
        return rotate_left(node)
    if balance > 1:
        node.left = rotate_left(node.left)
        return rotate_right(node)
    if balance < -1:
        node.right = rotate_right(node.right)
        return rotate_left(node)
    return node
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
    const h = (n) => (n ? n.h : 0);
    const fix = (n) => {
      n.h = 1 + Math.max(h(n.left), h(n.right));
    };
    const view = (st, note, line) => {
      const g = binaryTreeLayout(root);
      const badges = {};
      const walk = (n) => {
        if (!n) return;
        const b = h(n.left) - h(n.right);
        badges[n.id] = b > 0 ? `+${b}` : String(b);
        walk(n.left);
        walk(n.right);
      };
      walk(root);
      t.step({ views: [graph(g, { nodeStates: st, badges })], note, line, vars: { nodes: keys.indexOf(lastKey) + 1, height: h(root), rotations } });
    };
    let lastKey = null;
    const rotR = (y) => {
      const x = y.left;
      y.left = x.right;
      x.right = y;
      fix(y);
      fix(x);
      rotations++;
      return x;
    };
    const rotL = (x) => {
      const y = x.right;
      x.right = y.left;
      y.left = x;
      fix(x);
      fix(y);
      rotations++;
      return y;
    };
    // Insert step by step so each rotation can be shown with the tree around it.
    for (const key of keys) {
      lastKey = key;
      const path = [];
      if (!root) root = { id: key, key, label: String(key), left: null, right: null, h: 1 };
      else {
        let cur = root;
        for (;;) {
          path.push(cur);
          const dir = key < cur.key ? 'left' : 'right';
          if (!cur[dir]) {
            cur[dir] = { id: key, key, label: String(key), left: null, right: null, h: 1 };
            break;
          }
          cur = cur[dir];
        }
      }
      path.forEach(fix);
      for (let k = path.length - 1; k >= 0; k--) fix(path[k]);
      view({ [key]: 'swap' }, `Insert ${key} as in a plain BST.`, 'new');
      for (let k = path.length - 1; k >= 0; k--) {
        const n = path[k];
        fix(n);
        const b = h(n.left) - h(n.right);
        if (Math.abs(b) <= 1) continue;
        view({ [n.id]: 'bad' }, `Node ${n.key} has balance ${b > 0 ? '+' : ''}${b}: rebalance.`, 'balance');
        let sub;
        let kind;
        if (b > 1 && key < n.left.key) {
          sub = rotR(n);
          kind = 'a right rotation';
        } else if (b < -1 && key >= n.right.key) {
          sub = rotL(n);
          kind = 'a left rotation';
        } else if (b > 1) {
          n.left = rotL(n.left);
          sub = rotR(n);
          kind = 'a left-right double rotation';
        } else {
          n.right = rotR(n.right);
          sub = rotL(n);
          kind = 'a right-left double rotation';
        }
        if (k === 0) root = sub;
        else {
          const parent = path[k - 1];
          if (parent.left === n) parent.left = sub;
          else parent.right = sub;
        }
        for (let j = k - 1; j >= 0; j--) fix(path[j]);
        view({ [sub.id]: 'found' }, `Fixed with ${kind}; ${sub.key} moves up.`, kind.includes('left rotation') && !kind.includes('double') ? 'rotl' : 'rotr');
        break;
      }
    }
    view({}, `${keys.length} keys, height ${h(root)}. A plain BST with this insertion order would have height ${(() => {
      let r2 = null;
      const hh = (n) => (n ? 1 + Math.max(hh(n.l), hh(n.r)) : 0);
      for (const k of keys) {
        if (!r2) r2 = { k };
        else {
          let c = r2;
          for (;;) {
            const d = k < c.k ? 'l' : 'r';
            if (!c[d]) {
              c[d] = { k };
              break;
            }
            c = c[d];
          }
        }
      }
      return hh(r2);
    })()}.`, 'balance');
    return t.finish();
  },
};

export const skipList = {
  id: 'skip-list',
  name: 'Skip list',
  category: 'Data structures',
  cls: 'log',
  summary: 'A sorted linked list with randomly promoted express lanes, giving expected O(log n) search without any balancing.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(\\log n)', worst: 'O(n)', space: 'O(n)' },
  description: [
    'Level 0 is an ordinary sorted linked list. Each node is also promoted to level 1 with probability ½ by a coin flip, to level 2 with probability ¼, and so on. A search starts in the top lane, moves right while the next key is smaller than the target, and drops down a level when it would overshoot.',
    'In expectation each level halves the remaining candidates, like binary search, but the structure needs only coin flips, never rotations. That makes it easy to update concurrently, which is why Redis sorted sets and LevelDB\'s memtable use skip lists.',
  ],
  formulas: [
    { label: 'Probability a node reaches level $\\ell$', tex: 'P(\\text{level} \\ge \\ell) = 2^{-\\ell}' },
    { label: 'Expected nodes on level $\\ell$', tex: '\\mathbb{E}[n_\\ell] = \\frac{n}{2^\\ell} \\;\\Rightarrow\\; \\text{about } \\log_2 n \\text{ levels}' },
    { label: 'Expected search cost', tex: '\\mathbb{E}[C] \\le 2 \\log_2 n + O(1)' },
  ],
  python: `
import random

class SkipNode:
    def __init__(self, key, level):
        self.key, self.next = key, [None] * level

class SkipList:
    MAX = 4

    def __init__(self):
        self.head = SkipNode(None, self.MAX)

    def insert(self, key):
        update, node = [self.head] * self.MAX, self.head
        for lvl in range(self.MAX - 1, -1, -1):
            while node.next[lvl] and node.next[lvl].key < key:
                node = node.next[lvl]
            update[lvl] = node
        level = 1
        while level < self.MAX and random.random() < 0.5:
            level += 1                                          #@coin
        new = SkipNode(key, level)
        for lvl in range(level):
            new.next[lvl] = update[lvl].next[lvl]
            update[lvl].next[lvl] = new                         #@link

    def search(self, key):
        node = self.head
        for lvl in range(self.MAX - 1, -1, -1):                 #@down
            while node.next[lvl] and node.next[lvl].key < key:
                node = node.next[lvl]                           #@right
        node = node.next[0]
        return node is not None and node.key == key             #@check
`,
  input: {
    fields: [arrayField({ key: 'keys', label: 'Keys', maxLen: 16, unique: true }), { key: 'target', label: 'Search for', type: 'number', min: 0, max: 999 }],
    initial: { keys: [3, 7, 12, 19, 23, 31, 38, 42, 47, 55, 61, 68, 74, 80], target: 61 },
    generate: () => {
      const keys = uniqueSorted(14, 1, 99);
      return { keys, target: Math.random() < 0.8 ? pick(keys) : rand(1, 99) };
    },
  },
  run({ keys, target }) {
    const t = createTrace();
    const sorted = [...new Set(keys)].sort((a, b) => a - b);
    // More keys need more lanes: about log2(n) levels keep the search logarithmic.
    const LEVELS = Math.max(4, Math.ceil(Math.log2(sorted.length + 1)));
    const level = sorted.map(() => {
      let l = 1;
      while (l < LEVELS && Math.random() < 0.5) l++;
      return l;
    });
    const rows = range(LEVELS).map((r) => {
      const lvl = LEVELS - 1 - r;
      return ['head', ...sorted.map((k, i) => (level[i] > lvl ? k : null))];
    });
    const view = (st, note, line, vars) => t.step({ views: [grid(rows, { rowLabels: range(LEVELS).map((r) => `level ${LEVELS - 1 - r}`), states: st, gaps: true })], note, line, vars });
    view({}, `${sorted.length} keys. Coin flips promoted ${level.filter((l) => l > 1).length} of them to level 1 or higher.`, 'coin', {});
    const path = {};
    let pos = 0;
    let steps = 0;
    for (let lvl = LEVELS - 1; lvl >= 0; lvl--) {
      const r = LEVELS - 1 - lvl;
      path[cell(r, pos)] = 'visited';
      view({ ...path, [cell(r, pos)]: 'active' }, `Drop to level ${lvl}.`, 'down', { level: lvl, steps });
      for (;;) {
        let nxt = pos + 1;
        while (nxt <= sorted.length && level[nxt - 1] <= lvl) nxt++;
        if (nxt > sorted.length || sorted[nxt - 1] >= target) {
          if (nxt <= sorted.length) view({ ...path, [cell(r, pos)]: 'active', [cell(r, nxt)]: 'compare' }, `Next key on this level is ${sorted[nxt - 1]} ≥ ${target}: go down.`, 'down', { level: lvl, steps });
          break;
        }
        pos = nxt;
        steps++;
        path[cell(r, pos)] = 'visited';
        view({ ...path, [cell(r, pos)]: 'active' }, `${sorted[pos - 1]} < ${target}: move right.`, 'right', { level: lvl, steps });
      }
    }
    const hit = sorted[pos] === target;
    view({ ...path, ...(pos < sorted.length ? { [cell(LEVELS - 1, pos + 1)]: hit ? 'found' : 'bad' } : {}) }, hit ? `Found ${target} after ${steps} moves right. A plain list would need ${pos + 1}.` : `${target} is not in the list.`, 'check', { steps });
    return t.finish();
  },
};

const parseOps = (raw) => {
  const ops = String(raw)
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const m = s.match(/^(get|put)\s+(\d+)$/i);
      if (!m) throw new Error('Write operations like "put 3" or "get 3", separated by commas.');
      return [m[1].toLowerCase(), Number(m[2])];
    });
  if (!ops.length) throw new Error('Enter at least one operation.');
  if (ops.length > 16) throw new Error('Enter at most 16 operations.');
  return ops;
};

export const lruCache = {
  id: 'lru-cache',
  name: 'LRU cache',
  category: 'Data structures',
  cls: 'const',
  summary: 'A hash map plus a doubly linked list: both get and put are O(1), and the least recently used entry is evicted.',
  complexity: { best: '\\Theta(1)', average: '\\Theta(1)', worst: '\\Theta(1)', space: 'O(k)' },
  description: [
    'A cache of capacity $k$ must evict something when full. "Least recently used" evicts the entry untouched for longest. A doubly linked list keeps entries in recency order, most recent at the front, and a hash map points from each key straight to its list node.',
    'A `get` looks up the node through the map, unlinks it and moves it to the front: a constant number of pointer changes. A `put` inserts at the front and, when over capacity, drops the node at the back. CPU caches, databases, CDNs and Python\'s `functools.lru_cache` all use this policy.',
  ],
  formulas: [
    { label: 'Per operation', tex: 'T_{\\text{get}} = T_{\\text{put}} = O(1) \\text{ expected (hash map)}' },
    { label: 'Hit ratio', tex: 'h = \\frac{\\#\\text{hits}}{\\#\\text{gets}}' },
  ],
  python: `
class Node:
    def __init__(self, key=None, val=None):
        self.key, self.val, self.prev, self.next = key, val, None, None

class LRUCache:
    def __init__(self, capacity):
        self.cap, self.map = capacity, {}
        self.head, self.tail = Node(), Node()
        self.head.next, self.tail.prev = self.tail, self.head

    def _remove(self, n):
        n.prev.next, n.next.prev = n.next, n.prev

    def _push_front(self, n):
        n.prev, n.next = self.head, self.head.next
        self.head.next.prev = n
        self.head.next = n

    def get(self, key):
        if key not in self.map:
            return -1                                 #@miss
        n = self.map[key]
        self._remove(n)
        self._push_front(n)                           #@hit
        return n.val

    def put(self, key, val):
        if key in self.map:
            self._remove(self.map[key])
        n = Node(key, val)
        self.map[key] = n
        self._push_front(n)                           #@put
        if len(self.map) > self.cap:
            lru = self.tail.prev
            self._remove(lru)
            del self.map[lru.key]                     #@evict
`,
  input: {
    fields: [
      { key: 'ops', label: 'Operations', type: 'ops', parse: parseOps, format: (o) => o.map(([op, k]) => `${op} ${k}`).join(', ') },
      { key: 'cap', label: 'Capacity', type: 'number', min: 1, max: 6 },
    ],
    initial: { ops: [['put', 1], ['put', 2], ['put', 3], ['get', 1], ['put', 4], ['get', 2], ['get', 3], ['put', 5], ['get', 1], ['get', 4]], cap: 3 },
    generate: () => ({ ops: range(12).map(() => [Math.random() < 0.5 ? 'put' : 'get', rand(1, 6)]), cap: rand(2, 4) }),
  },
  run({ ops, cap }) {
    const t = createTrace();
    const list = [];
    let hits = 0;
    let gets = 0;
    const view = (st, note, line, k) => t.step({ views: [grid([list.length ? list : [null]], { title: 'Most recent → least recent', states: st }), grid([ops.map(([o, x]) => `${o} ${x}`)], { title: 'Operations', states: { [cell(0, k)]: 'active', ...Object.fromEntries(range(k).map((j) => [cell(0, j), 'dim'])) }, cellSize: 'wide' })], note, line, vars: { size: list.length, capacity: cap, hits, gets } });
    ops.forEach(([op, key], k) => {
      const at = list.indexOf(key);
      if (op === 'get') {
        gets++;
        if (at < 0) {
          view({}, `get ${key}: not cached, a miss.`, 'miss', k);
          return;
        }
        hits++;
        list.splice(at, 1);
        list.unshift(key);
        view({ [cell(0, 0)]: 'found' }, `get ${key}: a hit. Move it to the front.`, 'hit', k);
        return;
      }
      if (at >= 0) list.splice(at, 1);
      list.unshift(key);
      view({ [cell(0, 0)]: 'swap' }, `put ${key} at the front.`, 'put', k);
      if (list.length > cap) {
        const old = list.pop();
        view({ [cell(0, 0)]: 'swap' }, `Over capacity: evict ${old}, the least recently used.`, 'evict', k);
      }
    });
    return t.finish();
  },
};
