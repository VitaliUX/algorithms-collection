import { createTrace, grid, graph, plane, range, wrapRows, wrapKey } from '../lib/trace.js';
import { rand, seededPoints } from './util.js';

const cell = (r, c) => `${r},${c}`;

export const hanoi = {
  id: 'tower-of-hanoi',
  name: 'Tower of Hanoi',
  category: 'Backtracking',
  cls: 'exp',
  summary: 'Moves n disks between pegs, never placing a larger disk on a smaller one, in 2ⁿ − 1 moves.',
  complexity: { best: '\\Theta(2^n)', average: '\\Theta(2^n)', worst: '\\Theta(2^n)', space: 'O(n)' },
  description: [
    'To move $n$ disks from the source to the target: move the top $n - 1$ to the spare peg, move the largest disk to the target, then move the $n - 1$ disks from the spare onto it. Each sub-move is the same problem with one disk fewer.',
    'The move count satisfies $M(n) = 2M(n - 1) + 1$, which solves to $2^n - 1$, and no solution can do better. Moving the largest disk requires the other $n - 1$ disks to be stacked on a single other peg both before and after. The legend\'s 64 disks at one move per second would take about 585 billion years.',
  ],
  formulas: [
    { label: 'Recurrence', tex: 'M(n) = 2M(n - 1) + 1,\\qquad M(0) = 0' },
    { label: 'Closed form', tex: 'M(n) = 2^n - 1' },
    { label: 'Disk $k$ (1 = smallest) moves', tex: '2^{\\,n-k} \\text{ times}' },
  ],
  python: `
def hanoi(n, src='A', aux='B', dst='C', moves=None):
    if moves is None:
        moves = []
    if n == 0:                                    #@base
        return moves
    hanoi(n - 1, src, dst, aux, moves)            #@first
    moves.append((n, src, dst))                   #@move
    hanoi(n - 1, aux, src, dst, moves)            #@second
    return moves
`,
  input: {
    fields: [{ key: 'n', label: 'Disks (1–7)', type: 'number', min: 1, max: 7 }],
    initial: { n: 4 },
    generate: () => ({ n: rand(3, 6) }),
  },
  run({ n }) {
    const t = createTrace();
    const names = ['A', 'B', 'C'];
    const pegs = [range(n).map((i) => n - i), [], []];
    let moves = 0;
    const snap = (moving, from, to, note, line) =>
      t.step({ views: [{ type: 'hanoi', pegs: pegs.map((p) => [...p]), n, moving, from, to }], note, line, vars: { moves, total: 2 ** n - 1 } });
    snap(null, null, null, `Move ${n} disks from A to C.`, 'base');
    const rec = (k, s, a, d) => {
      if (k === 0) return;
      rec(k - 1, s, d, a);
      pegs[d].push(pegs[s].pop());
      moves++;
      snap(k, s, d, `Move disk ${k} from ${names[s]} to ${names[d]}.`, 'move');
      rec(k - 1, a, s, d);
    };
    rec(n, 0, 1, 2);
    snap(null, null, null, `Done in ${moves} = 2^${n} − 1 moves.`, 'second');
    return t.finish();
  },
};

export const powerSet = {
  id: 'power-set',
  name: 'All subsets (power set)',
  category: 'Backtracking',
  cls: 'exp',
  summary: 'Lists all 2ⁿ subsets by counting in binary: bit i says whether item i is included.',
  complexity: { best: '\\Theta(n 2^n)', average: '\\Theta(n 2^n)', worst: '\\Theta(n 2^n)', space: 'O(n 2^n)' },
  description: [
    'Each of the $n$ items is either in or out of a subset, so there are $2^n$ subsets. They correspond exactly to the integers $0 \\dots 2^n - 1$: bit $i$ of the mask decides item $i$.',
    'Counting through the masks visits every subset once, and building each takes $O(n)$. Any brute-force search over subsets, such as exact subset sum, set cover or the Held–Karp TSP table, is at least this large, which is why it grows so fast.',
  ],
  formulas: [
    { label: 'Size', tex: '|\\mathcal{P}(S)| = 2^{|S|}' },
    { label: 'Subset for mask $m$', tex: 'S_m = \\{ s_i : \\lfloor m / 2^i \\rfloor \\bmod 2 = 1 \\}' },
    { label: 'Binomial identity', tex: '\\sum_{k=0}^{n} \\binom{n}{k} = 2^n' },
  ],
  python: `
def power_set(items):
    n = len(items)
    subsets = []
    for mask in range(1 << n):                                   #@mask
        subset = [items[i] for i in range(n) if mask >> i & 1]   #@pick
        subsets.append(subset)
    return subsets
`,
  input: {
    fields: [{ key: 'items', label: 'Items (letters, up to 5)', type: 'string', maxLen: 5 }],
    initial: { items: 'ABCD' },
    generate: () => ({ items: 'ABCDE'.slice(0, rand(3, 5)) }),
  },
  run({ items }) {
    const t = createTrace();
    const s = items.split('');
    const n = s.length;
    const found = [];
    const w = 8;
    for (let m = 0; m < 2 ** n; m++) {
      const bits = range(n).map((i) => (m >> i) & 1);
      const sub = s.filter((_, i) => bits[i]);
      found.push(sub.length ? `{${sub.join(',')}}` : '∅');
      t.step({
        views: [
          grid([bits.map(String), s], { title: `Mask ${m}`, rowLabels: ['bit', 'item'], colLabels: range(n).map((i) => `${i}`), states: Object.fromEntries(bits.flatMap((b, i) => [[cell(0, i), b ? 'found' : 'dim'], [cell(1, i), b ? 'found' : 'dim']])) }),
          grid(wrapRows(found, w), { title: `Subsets so far (${found.length} of ${2 ** n})`, states: { [wrapKey(found.length - 1, w)]: 'swap' }, cellSize: 'wide' }),
        ],
        note: `Mask ${m} = ${m.toString(2).padStart(n, '0')}₂ (bit 0 on the right) selects ${found[found.length - 1]}.`,
        line: 'pick',
        vars: { mask: m },
      });
    }
    return t.finish();
  },
};

export const permutations = {
  id: 'permutations-heap',
  name: 'All permutations (Heap\'s algorithm)',
  category: 'Backtracking',
  cls: 'fact',
  summary: 'Generates all n! orderings, each from the previous by a single swap.',
  complexity: { best: '\\Theta(n!)', average: '\\Theta(n!)', worst: '\\Theta(n!)', space: 'O(n)' },
  description: [
    'Heap\'s algorithm produces every permutation of $n$ items with exactly one swap between consecutive outputs. The iterative form keeps a counter per position, much like an odometer. When counter $i$ is below $i$, it swaps position $i$ with position 0 if $i$ is even, or with position $c_i$ if odd, then restarts from $i = 1$.',
    'There are $n!$ permutations. By Stirling\'s formula $n!$ outgrows every exponential $c^n$, so anything that must look at every ordering, like brute-force TSP, is hopeless beyond about a dozen items.',
  ],
  formulas: [
    { label: 'Count', tex: 'P(n) = n! = \\prod_{k=1}^{n} k' },
    { label: 'Stirling\'s approximation', tex: 'n! \\sim \\sqrt{2\\pi n}\\left(\\frac{n}{e}\\right)^{n}' },
    { label: 'Swaps between outputs', tex: 'n! - 1 \\text{ swaps in total}' },
  ],
  python: `
def heap_permutations(a):
    a = list(a)
    n = len(a)
    c = [0] * n
    out = [a[:]]                          #@emit
    i = 1
    while i < n:
        if c[i] < i:
            j = 0 if i % 2 == 0 else c[i]
            a[j], a[i] = a[i], a[j]       #@swap
            out.append(a[:])
            c[i] += 1
            i = 1
        else:
            c[i] = 0                      #@reset
            i += 1
    return out
`,
  input: {
    fields: [{ key: 'items', label: 'Items (up to 5)', type: 'string', maxLen: 5 }],
    initial: { items: 'ABCD' },
    generate: () => ({ items: 'ABCDE'.slice(0, rand(3, 5)) }),
  },
  run({ items }) {
    const t = createTrace();
    const a = items.split('');
    const n = a.length;
    const c = Array(n).fill(0);
    const out = [a.join('')];
    const w = 8;
    const snap = (sw, note, line) =>
      t.step({
        views: [grid([a], { title: 'Current order', colLabels: range(n).map(String), states: Object.fromEntries(sw.map((k) => [cell(0, k), 'swap'])) }), grid(wrapRows(out, w), { title: `Permutations so far (${out.length} of ${range(n).reduce((p, k) => p * (k + 1), 1)})`, states: { [wrapKey(out.length - 1, w)]: 'found' }, cellSize: 'wide' })],
        note,
        line,
        vars: { c: `[${c.join(', ')}]` },
      });
    snap([], `Emit the starting order ${a.join('')}.`, 'emit');
    let i = 1;
    while (i < n) {
      if (c[i] < i) {
        const j = i % 2 === 0 ? 0 : c[i];
        [a[j], a[i]] = [a[i], a[j]];
        out.push(a.join(''));
        c[i]++;
        snap([i, j], `Swap positions ${j} and ${i}: ${a.join('')}.`, 'swap');
        i = 1;
      } else {
        c[i] = 0;
        i++;
      }
    }
    return t.finish();
  },
};

export const nQueens = {
  id: 'n-queens',
  name: 'N-Queens',
  category: 'Backtracking',
  cls: 'fact',
  summary: 'Places n queens so none attack each other, one row at a time, undoing a placement when a row has no safe square. Shaded squares in the empty rows are under attack.',
  complexity: { best: 'O(n!)', average: 'O(n!)', worst: 'O(n!)', space: 'O(n)' },
  description: [
    'Backtracking places one queen per row. For row $r$ it tries each column whose column and both diagonals are free, then recurses to row $r + 1$. If no column works, it returns and the caller moves its queen to the next column.',
    'Rows and columns are permutations, so the search space is at most $n!$. Pruning by diagonals cuts it enormously, but the worst case is still factorial. Sets of occupied diagonals, indexed by $r - c$ and $r + c$, make each safety check $O(1)$.',
  ],
  formulas: [
    { label: 'Queens at $(r_1, c_1)$ and $(r_2, c_2)$ attack each other when', tex: 'c_1 = c_2 \\;\\lor\\; r_1 - c_1 = r_2 - c_2 \\;\\lor\\; r_1 + c_1 = r_2 + c_2' },
    { label: 'Search space', tex: 'T(n) \\le n \\cdot T(n - 1) \\;\\Rightarrow\\; T(n) = O(n!)' },
  ],
  python: `
def n_queens(n):
    cols, diag1, diag2, queens = set(), set(), set(), []
    def place(r):
        if r == n:
            return True                               #@solved
        for c in range(n):
            if c in cols or r - c in diag1 or r + c in diag2:
                continue
            queens.append(c)                          #@place
            cols.add(c)
            diag1.add(r - c)
            diag2.add(r + c)
            if place(r + 1):
                return True
            queens.pop()                              #@remove
            cols.remove(c)
            diag1.remove(r - c)
            diag2.remove(r + c)
        return False
    return queens if place(0) else None
`,
  input: {
    fields: [{ key: 'n', label: 'Board size n (4–8)', type: 'number', min: 4, max: 8 }],
    initial: { n: 6 },
    generate: () => ({ n: rand(4, 8) }),
  },
  run({ n }) {
    const t = createTrace();
    const queens = [];
    let placements = 0;
    const view = (hl, s) => {
      const rows = range(n).map(() => Array(n).fill(''));
      const st = {};
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if ((r + c) % 2) st[cell(r, c)] = 'shade';
      queens.forEach((qc, qr) => {
        for (let r = queens.length; r < n; r++) for (let c = 0; c < n; c++) {
          if (c === qc || r - c === qr - qc || r + c === qr + qc) st[cell(r, c)] = 'bad';
        }
      });
      queens.forEach((qc, qr) => {
        rows[qr][qc] = '♛';
        st[cell(qr, qc)] = 'found';
      });
      if (hl) st[cell(hl[0], hl[1])] = s;
      return [grid(rows, { states: st, cellSize: 'board' })];
    };
    const place = (r) => {
      if (r === n) return true;
      for (let c = 0; c < n; c++) {
        if (t.full) return false;
        const safe = queens.every((qc, qr) => qc !== c && qr - qc !== r - c && qr + qc !== r + c);
        if (!safe) continue;
        queens.push(c);
        placements++;
        t.step({ views: view([r, c], 'active'), note: `Row ${r}: column ${c} is safe, place a queen.`, line: 'place', vars: { row: r, col: c, placements } });
        if (place(r + 1)) return true;
        queens.pop();
        t.step({ views: view([r, c], 'swap'), note: `No safe square in row ${r + 1}: remove the queen from row ${r}, column ${c}.`, line: 'remove', vars: { row: r, col: c, placements } });
      }
      return false;
    };
    const ok = place(0);
    t.step({ views: view(null), note: ok ? `Solved with ${placements} placements.` : 'No solution.', line: 'solved', vars: { placements } });
    return t.finish();
  },
};

const SOLUTION = '534678912672195348198342567859761423426853791713924856961537284287419635345286179';
const puzzleFrom = (blankEvery) =>
  SOLUTION.split('').map((ch, i) => ((i * 7 + Math.floor(i / 9)) % blankEvery === 0 || (i * 5) % 11 === 0 ? 0 : Number(ch)));

export const PUZZLES = { few: puzzleFrom(3), more: puzzleFrom(2) };

export const sudoku = {
  id: 'sudoku-backtracking',
  name: 'Sudoku solver',
  category: 'Backtracking',
  cls: 'exp',
  summary: 'Fills empty cells one at a time with any digit that does not clash, backing up when a cell has no option.',
  complexity: { best: '\\Theta(m)', average: 'O(9^m)', worst: 'O(9^m)', space: 'O(m)' },
  description: [
    'Find the first empty cell and try digits 1 to 9 in turn. If a digit does not already appear in the cell\'s row, column or 3×3 box, place it and recurse. If the recursion fails, erase the digit and try the next. If no digit fits, return failure so the previous cell changes.',
    'With $m$ empty cells there are up to $9^m$ assignments. The constraints prune most of them, but generalised $n^2 \\times n^2$ Sudoku is NP-complete. Choosing the most constrained cell first, or adding constraint propagation, makes real solvers far faster.',
  ],
  formulas: [
    { label: 'A digit $v$ is valid at $(r, c)$ when', tex: 'v \\notin \\text{row}_r \\cup \\text{col}_c \\cup \\text{box}_{3\\lfloor r/3 \\rfloor,\\, 3\\lfloor c/3 \\rfloor}' },
    { label: 'Search space for $m$ empty cells', tex: 'T(m) \\le 9 \\cdot T(m - 1) = O(9^m)' },
  ],
  python: `
def solve(board):
    for r in range(9):
        for c in range(9):
            if board[r][c] == 0:
                for v in range(1, 10):           #@try
                    if valid(board, r, c, v):
                        board[r][c] = v          #@place
                        if solve(board):
                            return True
                        board[r][c] = 0          #@undo
                return False                     #@dead
    return True                                  #@solved

def valid(board, r, c, v):
    br, bc = 3 * (r // 3), 3 * (c // 3)
    return (all(board[r][j] != v for j in range(9)) and
            all(board[i][c] != v for i in range(9)) and
            all(board[br + i][bc + j] != v
                for i in range(3) for j in range(3)))
`,
  input: {
    fields: [{ key: 'puzzle', label: 'Puzzle', type: 'select', options: [{ value: 'few', label: 'Fewer blanks' }, { value: 'more', label: 'More blanks' }] }],
    initial: { puzzle: 'few' },
  },
  run({ puzzle }) {
    const t = createTrace(4000);
    const start = PUZZLES[puzzle] || PUZZLES.few;
    const b = [...start];
    const given = new Set(start.map((v, i) => (v ? i : -1)).filter((i) => i >= 0));
    let placed = 0;
    const view = (hl, s) => {
      const rows = range(9).map((r) => range(9).map((c) => (b[r * 9 + c] ? String(b[r * 9 + c]) : '')));
      const st = {};
      for (let i = 0; i < 81; i++) {
        const r = Math.floor(i / 9);
        const c = i % 9;
        if ((Math.floor(r / 3) + Math.floor(c / 3)) % 2) st[cell(r, c)] = 'shade';
        if (!given.has(i) && b[i]) st[cell(r, c)] = 'range';
      }
      if (hl != null) st[cell(Math.floor(hl / 9), hl % 9)] = s;
      return [grid(rows, { states: st, cellSize: 'board' })];
    };
    const valid = (i, v) => {
      const r = Math.floor(i / 9);
      const c = i % 9;
      for (let k = 0; k < 9; k++) if (b[r * 9 + k] === v || b[k * 9 + c] === v) return false;
      const br = 3 * Math.floor(r / 3);
      const bc = 3 * Math.floor(c / 3);
      for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) if (b[(br + x) * 9 + bc + y] === v) return false;
      return true;
    };
    t.step({ views: view(null), note: `${81 - given.size} empty cells to fill.`, line: 'try', vars: { empty: 81 - given.size } });
    const solve = () => {
      const i = b.indexOf(0);
      if (i < 0) return true;
      for (let v = 1; v <= 9; v++) {
        if (t.full) return false;
        if (!valid(i, v)) continue;
        b[i] = v;
        placed++;
        t.step({ views: view(i, 'active'), note: `Try ${v} at row ${Math.floor(i / 9)}, column ${i % 9}.`, line: 'place', vars: { placements: placed } });
        if (solve()) return true;
        b[i] = 0;
        t.step({ views: view(i, 'swap'), note: `${v} leads to a dead end: undo it.`, line: 'undo', vars: { placements: placed } });
      }
      return false;
    };
    const ok = solve();
    t.step({ views: view(null), note: ok ? `Solved after ${placed} placements.` : 'Stopped before finding a solution.', line: 'solved', vars: { placements: placed } });
    return t.finish();
  },
};

export const COLOR_G = {
  nodes: [['A', 8, 32], ['B', 30, 10], ['C', 30, 54], ['D', 52, 32], ['E', 74, 10], ['F', 74, 54], ['G', 94, 32]].map(([id, x, y]) => ({ id, label: id, x, y })),
  edges: [['A', 'B'], ['A', 'C'], ['B', 'C'], ['B', 'D'], ['C', 'D'], ['B', 'E'], ['D', 'E'], ['D', 'F'], ['C', 'F'], ['E', 'G'], ['F', 'G'], ['E', 'F']].map(([u, v]) => ({ u, v })),
  box: [102, 64],
};

export const graphColoring = {
  id: 'graph-coloring',
  name: 'Graph colouring',
  category: 'Backtracking',
  cls: 'exp',
  summary: 'Assigns one of m colours to every node so neighbours differ, backtracking on conflicts.',
  complexity: { best: '\\Theta(V + E)', average: 'O(m^V)', worst: 'O(m^V)', space: 'O(V)' },
  description: [
    'Colour the nodes in a fixed order. For each node, try colours $0 \\dots m - 1$ and keep the first one no already-coloured neighbour uses, then move on. If a node has no legal colour, return to the previous node and try its next colour.',
    'Deciding whether a graph is 3-colourable is NP-complete, so no polynomial algorithm is known. The search tree has up to $m^V$ leaves. Register allocation, exam timetabling and frequency assignment are all colouring problems. Try $m = 2$ on this graph to watch the search fail everywhere.',
  ],
  formulas: [
    { label: 'Proper colouring', tex: 'c : V \\to \\{0, \\dots, m - 1\\},\\qquad (u, v) \\in E \\Rightarrow c(u) \\ne c(v)' },
    { label: 'Chromatic number', tex: '\\chi(G) = \\min\\{m : G \\text{ has a proper } m\\text{-colouring}\\}' },
    { label: 'Greedy upper bound', tex: '\\chi(G) \\le \\Delta(G) + 1' },
  ],
  python: `
def color_graph(graph, m):
    color, order = {}, list(graph)
    def ok(u, c):
        return all(color.get(v) != c for v in graph[u])
    def solve(i):
        if i == len(order):
            return True                                   #@solved
        u = order[i]
        for c in range(m):                                #@try
            if ok(u, c):
                color[u] = c                              #@assign
                if solve(i + 1):
                    return True
                del color[u]                              #@undo
        return False                                      #@fail
    return color if solve(0) else None
`,
  input: {
    fields: [{ key: 'm', label: 'Colours m (2–4)', type: 'number', min: 2, max: 4 }],
    initial: { m: 3 },
  },
  run({ m }) {
    const t = createTrace();
    const g = COLOR_G;
    const adj = Object.fromEntries(g.nodes.map((n) => [n.id, []]));
    g.edges.forEach(({ u, v }) => {
      adj[u].push(v);
      adj[v].push(u);
    });
    const order = g.nodes.map((n) => n.id);
    const color = {};
    let steps = 0;
    const snap = (u, extra, eS, note, line) => {
      const ns = Object.fromEntries(Object.entries(color).map(([k, c]) => [k, `k${c}`]));
      t.step({ views: [graph(g, { nodeStates: { ...ns, ...extra }, edgeStates: eS, badges: u ? { [u]: '?' } : {} })], note, line, vars: { assignments: steps } });
    };
    const solve = (i) => {
      if (i === order.length) return true;
      const u = order[i];
      for (let c = 0; c < m; c++) {
        if (t.full) return false;
        const clash = adj[u].filter((v) => color[v] === c);
        if (clash.length) {
          snap(u, { [u]: `k${c}` }, Object.fromEntries(clash.map((v) => [`${u}-${v}`, 'bad'])), `Colour ${c + 1} for ${u} clashes with ${clash.join(', ')}.`, 'try');
          continue;
        }
        color[u] = c;
        steps++;
        snap(null, {}, {}, `Give ${u} colour ${c + 1}.`, 'assign');
        if (solve(i + 1)) return true;
        delete color[u];
        snap(u, {}, {}, `Backtrack: remove ${u}'s colour.`, 'undo');
      }
      snap(u, { [u]: 'bad' }, {}, `No colour fits ${u}: go back.`, 'fail');
      return false;
    };
    const ok = solve(0);
    snap(null, {}, {}, ok ? `A proper ${m}-colouring.` : `This graph cannot be coloured with ${m} colours.`, ok ? 'solved' : 'fail');
    return t.finish();
  },
};

const randomCities = (n) => range(n).map(() => [rand(6, 94), rand(6, 58)]);

export const tspBrute = {
  id: 'tsp-brute-force',
  name: 'Travelling salesman (brute force)',
  category: 'Backtracking',
  cls: 'fact',
  summary: 'Tries every round trip through the cities and keeps the shortest.',
  complexity: { best: '\\Theta(n!)', average: '\\Theta(n!)', worst: '\\Theta(n!)', space: 'O(n)' },
  description: [
    'Fix city 0 as the start, since a tour can be rotated, and try every ordering of the other $n - 1$ cities. Measure the tour length and keep the best. That is $(n - 1)!$ tours, each costing $O(n)$ to measure.',
    'Seven cities make 720 tours and fifteen make 87 billion. Held–Karp dynamic programming reduces this to $O(n^2 2^n)$, still exponential. Practical solvers use branch-and-bound, or heuristics such as 2-opt that are fast but not guaranteed optimal.',
  ],
  formulas: [
    { label: 'Objective', tex: '\\min_{\\pi} \\sum_{i=0}^{n-1} d\\big(\\pi_i, \\pi_{(i+1) \\bmod n}\\big)' },
    { label: 'Tours examined', tex: '(n - 1)! \\quad \\big(\\tfrac{(n-1)!}{2} \\text{ distinct ignoring direction}\\big)' },
    { label: 'Held–Karp', tex: 'C(S, j) = \\min_{i \\in S \\setminus \\{j\\}} C(S \\setminus \\{j\\}, i) + d(i, j) \\;\\Rightarrow\\; O(n^2 2^n)' },
  ],
  python: `
from itertools import permutations
import math

def tsp(points):
    def dist(a, b):
        return math.dist(points[a], points[b])
    best, best_tour = float('inf'), None
    for perm in permutations(range(1, len(points))):
        tour = (0,) + perm + (0,)                       #@perm
        length = sum(dist(tour[i], tour[i + 1]) for i in range(len(tour) - 1))
        if length < best:
            best, best_tour = length, tour              #@better
    return best_tour, best                              #@done
`,
  input: {
    fields: [{ key: 'n', label: 'Cities (4–7)', type: 'number', min: 4, max: 7 }],
    initial: { n: 6 },
    generate: () => {
      const n = rand(5, 7);
      return { n, cities: randomCities(n) };
    },
  },
  run({ n, cities }) {
    const t = createTrace(3000);
    if (!cities || cities.length !== n) cities = seededPoints(n);
    const pts = cities.map(([x, y]) => ({ x, y }));
    const d = (a, b) => Math.hypot(cities[a][0] - cities[b][0], cities[a][1] - cities[b][1]);
    const len = (tour) => tour.reduce((s, v, i) => s + d(v, tour[(i + 1) % tour.length]), 0);
    const segs = (tour, s) => tour.map((v, i) => ({ a: pts[v], b: pts[tour[(i + 1) % tour.length]], s }));
    let best = Infinity;
    let bestTour = null;
    let count = 0;
    const total = range(n - 1).reduce((p, k) => p * (k + 1), 1);
    const rest = range(n - 1).map((i) => i + 1);
    const perms = (arr) => {
      if (arr.length <= 1) return [arr];
      return arr.flatMap((x, i) => perms([...arr.slice(0, i), ...arr.slice(i + 1)]).map((p) => [x, ...p]));
    };
    const labels = Object.fromEntries(pts.map((_, i) => [i, String(i)]));
    for (const p of perms(rest)) {
      const tour = [0, ...p];
      const L = len(tour);
      count++;
      const better = L < best;
      if (better) {
        best = L;
        bestTour = tour;
      }
      t.step({
        views: [plane({ points: pts, labels, states: { 0: 'pivot' }, segments: [...(bestTour && !better ? segs(bestTour, 'path') : []), ...segs(tour, better ? 'found' : 'compare')] })],
        note: better ? `Tour ${tour.join('→')}→0 is the shortest so far: ${L.toFixed(1)}.` : `Tour ${tour.join('→')}→0: ${L.toFixed(1)}.`,
        line: better ? 'better' : 'perm',
        vars: { tours: `${count} of ${total}`, best: best.toFixed(1) },
      });
    }
    t.step({ views: [plane({ points: pts, labels, states: { 0: 'pivot' }, segments: segs(bestTour, 'found') })], note: `Checked all ${total} tours. Shortest length is ${best.toFixed(1)}.`, line: 'done', vars: { best: best.toFixed(1) } });
    return t.finish();
  },
};
