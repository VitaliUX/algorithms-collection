// Linear programming: the simplex method in two variables, drawn as a walk
// between corners of the feasible polygon, and bipartite matching by
// augmenting paths (the combinatorial face of max-flow / min-cut duality).
import { createTrace, grid, graph, plane, range } from '../lib/trace.js';
import { rand } from './util.js';

const ek = (u, v) => `${u}-${v}`;
const r2 = (x) => Math.round(x * 100) / 100;
const shown = (x) => String(r2(x));

/* ---------- Shared LP helpers (also used by the LP page) ---------- */

// The Wyndor Glass example (Hillier and Lieberman): doors x, windows y.
export const WYNDOR = { c: [3, 5], rows: [[1, 0, 4], [0, 2, 12], [3, 2, 18]] };

// Feasible region of a·x ≤ b, x, y ≥ 0, clipped to a big box: corners in order.
export function feasiblePolygon(rows, M = 1000) {
  let poly = [
    [0, 0],
    [M, 0],
    [M, M],
    [0, M],
  ];
  for (const [a1, a2, b] of rows) {
    const inside = ([x, y]) => a1 * x + a2 * y <= b + 1e-9;
    const out = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length];
      const pin = inside(p);
      const qin = inside(q);
      if (pin) out.push(p);
      if (pin !== qin) {
        const fp = a1 * p[0] + a2 * p[1] - b;
        const fq = a1 * q[0] + a2 * q[1] - b;
        const t = fp / (fp - fq);
        out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
      }
    });
    poly = out;
    if (!poly.length) break;
  }
  return poly;
}

// Dantzig's rule simplex on max c·x, Ax ≤ b (b ≥ 0), x ≥ 0. Calls onStep with
// each stage so a trace or the page can follow it.
export function simplex(c, A, b, onStep = () => {}) {
  const m = A.length;
  const n = c.length;
  const T = A.map((row, i) => [...row, ...range(m).map((j) => (j === i ? 1 : 0)), b[i]]);
  T.push([...c.map((x) => -x), ...Array(m + 1).fill(0)]);
  const basis = range(m).map((i) => n + i);
  const point = () => {
    const x = Array(n).fill(0);
    basis.forEach((j, i) => j < n && (x[j] = T[i][n + m]));
    return x;
  };
  onStep({ kind: 'start', T, basis, x: point(), z: T[m][n + m] });
  for (let guard = 0; guard < 50; guard++) {
    let col = 0;
    for (let j = 1; j < n + m; j++) if (T[m][j] < T[m][col] - 1e-12) col = j;
    if (T[m][col] >= -1e-12) {
      onStep({ kind: 'optimal', T, basis, x: point(), z: T[m][n + m] });
      return { x: point(), z: T[m][n + m], duals: range(m).map((i) => T[m][n + i]), T, basis };
    }
    const rows = range(m).filter((i) => T[i][col] > 1e-12);
    if (!rows.length) {
      onStep({ kind: 'unbounded', T, basis, col, x: point(), z: T[m][n + m] });
      return { unbounded: true, x: point() };
    }
    let row = rows[0];
    for (const i of rows) if (T[i][n + m] / T[i][col] < T[row][n + m] / T[row][col] - 1e-12) row = i;
    onStep({ kind: 'ratio', T, basis, col, row, x: point(), z: T[m][n + m], limit: T[row][n + m] / T[row][col] });
    const p = T[row][col];
    T[row] = T[row].map((v) => v / p);
    for (let i = 0; i <= m; i++) {
      if (i === row) continue;
      const f = T[i][col];
      T[i] = T[i].map((v, j) => v - f * T[row][j]);
    }
    basis[row] = col;
    onStep({ kind: 'pivot', T, basis, col, row, x: point(), z: T[m][n + m] });
  }
  return { x: point(), z: T[m][n + m], duals: [] };
}

const parseConstraints = (raw) => {
  const rows = String(raw)
    .split(';')
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const nums = p.split(/[\s,]+/).filter(Boolean).map(Number);
      if (nums.length !== 3 || nums.some((x) => !Number.isFinite(x))) throw new Error('Write each constraint as three numbers a b c, meaning a·x + b·y ≤ c, and separate constraints with semicolons.');
      if (nums[2] < 0) throw new Error('Keep each right-hand side c at 0 or more, so the corner (0, 0) is feasible.');
      if (nums.some((x) => Math.abs(x) > 99)) throw new Error('Use numbers between −99 and 99.');
      return nums;
    });
  if (!rows.length) throw new Error('Enter at least one constraint, for example 1 0 4.');
  if (rows.length > 6) throw new Error('Enter at most 6 constraints.');
  return rows;
};

export const simplexMethod = {
  id: 'simplex',
  name: 'Simplex method',
  category: 'Optimization',
  cls: 'exp',
  summary: 'Solves a linear program by walking from corner to corner of the feasible region, always uphill, until no neighbouring corner is better.',
  complexity: { best: '\\Theta(mn)', average: 'O(m^2 n)', worst: 'O(2^n\\, mn)', space: 'O(mn)' },
  description: [
    'A linear program maximises a linear objective such as $3x + 5y$ subject to linear inequalities. The feasible points form a convex polygon (a polytope in higher dimensions), and a linear objective is always best at a corner. The simplex method (Dantzig, 1947) starts at a corner and repeatedly moves along an edge to a neighbouring corner with a higher objective; when no neighbour is better, the current corner is optimal.',
    'Algebraically each corner is a basis of a tableau. The entering variable is the one whose reduced cost improves the objective fastest, and the ratio test picks the constraint that stops the move first. Here $m$ is the number of constraints and $n$ the number of variables. In practice simplex needs only a small multiple of $m$ pivots, but Klee and Minty (1972) built problems where Dantzig\'s rule visits all $2^n$ corners. The ellipsoid method (1979) and interior-point methods (1984) solve linear programs in polynomial time, and smoothed analysis (2001) explains why simplex is fast anyway.',
  ],
  formulas: [
    { label: 'A linear program in standard form', tex: '\\max\\ c^{\\mathsf T} x \\quad \\text{s.t.}\\quad Ax \\le b,\\ \\ x \\ge 0' },
    { label: 'Ratio test for entering column $q$', tex: 'r = \\arg\\min_{i:\\ a_{iq} > 0} \\frac{b_i}{a_{iq}}' },
    { label: 'Optimal when no reduced cost is negative', tex: '\\bar c_j = c_B^{\\mathsf T} B^{-1} A_j - c_j \\ge 0 \\quad \\text{for all } j' },
  ],
  python: `
def simplex(c, A, b):
    m, n = len(A), len(c)
    T = [A[i] + [1 if j == i else 0 for j in range(m)] + [b[i]] for i in range(m)]
    T.append([-x for x in c] + [0] * (m + 1))                  #@tableau
    basis = list(range(n, n + m))
    while True:
        col = min(range(n + m), key=lambda j: T[m][j])
        if T[m][col] >= 0:
            break                                               #@optimal
        rows = [i for i in range(m) if T[i][col] > 0]
        if not rows:
            return None                                         #@unbounded
        row = min(rows, key=lambda i: T[i][-1] / T[i][col])     #@ratio
        p = T[row][col]
        T[row] = [v / p for v in T[row]]                        #@pivot
        for i in range(m + 1):
            if i != row:
                f = T[i][col]
                T[i] = [a - f * r for a, r in zip(T[i], T[row])]
        basis[row] = col
    x = [0] * n
    for i, j in enumerate(basis):
        if j < n:
            x[j] = T[i][-1]
    return x, T[m][-1]
`,
  input: {
    fields: [
      { key: 'c1', label: 'Objective: coefficient of x', type: 'number', min: 0, max: 20 },
      { key: 'c2', label: 'Objective: coefficient of y', type: 'number', min: 0, max: 20 },
      { key: 'rows', label: 'Constraints a b c, meaning a·x + b·y ≤ c', type: 'constraints', parse: parseConstraints, format: (l) => l.map((r) => r.join(' ')).join('; ') },
    ],
    initial: { c1: 3, c2: 5, rows: WYNDOR.rows },
    generate: () => ({
      c1: rand(1, 9),
      c2: rand(1, 9),
      rows: range(rand(3, 5)).map(() => [rand(1, 6), rand(1, 6), rand(12, 40)]),
    }),
  },
  run({ c1, c2, rows }) {
    const t = createTrace();
    const names = ['x', 'y', ...rows.map((_, i) => `s${i + 1}`)];
    const poly = feasiblePolygon(rows);
    const finite = poly.filter(([x, y]) => x < 999 && y < 999);
    const X = Math.max(1, ...finite.map((p) => p[0])) * 1.15;
    const Y = Math.max(1, ...finite.map((p) => p[1])) * 1.15;
    const k = Math.min(84 / X, 52 / Y);
    const P = ([x, y]) => ({ x: 8 + Math.min(x, X) * k, y: 6 + Math.min(y, Y) * k });
    const corners = poly.map(P);
    const visited = [];
    const tableau = (T, basis, mark = {}) =>
      grid(
        T.map((row) => row.map(shown)),
        { title: 'Tableau', rowLabels: [...basis.map((j) => names[j]), 'z'], colLabels: [...names, 'b'], states: mark, cellSize: 'sm' },
      );
    // The objective's level line through the current corner, across the drawing.
    const level = (x) => {
      const z = c1 * x[0] + c2 * x[1];
      const pts = [];
      if (c2) [0, X].forEach((xx) => pts.push([xx, (z - c1 * xx) / c2]));
      if (c1) [0, Y].forEach((yy) => pts.push([(z - c2 * yy) / c1, yy]));
      const inBox = pts.filter(([a, b]) => a >= -1e-9 && b >= -1e-9 && a <= X + 1e-9 && b <= Y + 1e-9);
      return inBox.length >= 2 ? [{ a: P(inBox[0]), b: P(inBox[inBox.length - 1]), s: 'compare' }] : [];
    };
    const draw = (x, state) => {
      const here = P(x);
      const path = visited.slice(1).map((p, i) => ({ a: P(visited[i]), b: P(p), s: 'path' }));
      const axes = [
        { a: P([0, 0]), b: P([X, 0]), s: 'dim' },
        { a: P([0, 0]), b: P([0, Y]), s: 'dim' },
      ];
      return plane({ points: [...corners, here], polygon: corners, states: { [corners.length]: state }, segments: [...axes, ...level(x), ...path] });
    };
    const point = (x) => `(${shown(x[0])}, ${shown(x[1])})`;
    simplex([c1, c2], rows.map((r) => [r[0], r[1]]), rows.map((r) => r[2]), (s) => {
      const vars = { x: r2(s.x[0]), y: r2(s.x[1]), z: r2(s.z), pivots: Math.max(0, visited.length - 1) };
      if (s.kind === 'start') {
        visited.push(s.x);
        t.step({ views: [draw(s.x, 'active'), tableau(s.T, s.basis)], note: `Start at the corner (0, 0): every slack variable is basic and the objective is 0.`, line: 'tableau', vars });
      } else if (s.kind === 'ratio') {
        const mark = {};
        s.T.forEach((_, i) => (mark[`${i},${s.col}`] = 'compare'));
        mark[`${s.row},${s.col}`] = 'pivot';
        t.step({ views: [draw(s.x, 'active'), tableau(s.T, s.basis, mark)], note: `${names[s.col]} has the most negative reduced cost, so raising it improves the objective fastest. The ratio test stops it at ${shown(s.limit)}, where ${names[s.basis[s.row]]} reaches 0.`, line: 'ratio', vars });
      } else if (s.kind === 'pivot') {
        visited.push(s.x);
        const mark = Object.fromEntries(s.T[s.row].map((_, j) => [`${s.row},${j}`, 'found']));
        t.step({ views: [draw(s.x, 'active'), tableau(s.T, s.basis, mark)], note: `Pivot: ${names[s.col]} enters the basis. Move along an edge to the corner ${point(s.x)}, where the objective is ${shown(s.z)}.`, line: 'pivot', vars: { ...vars, pivots: visited.length - 1 } });
      } else if (s.kind === 'optimal') {
        t.step({ views: [draw(s.x, 'found'), tableau(s.T, s.basis)], note: `No reduced cost is negative, so no neighbouring corner is better: ${point(s.x)} is optimal with objective ${shown(s.z)}.`, line: 'optimal', vars });
      } else if (s.kind === 'unbounded') {
        t.step({ views: [draw(s.x, 'bad'), tableau(s.T, s.basis)], note: `${names[s.col]} can grow forever without breaking a constraint: the objective is unbounded.`, line: 'unbounded', vars });
      }
    });
    return t.finish();
  },
};

/* ---------- Bipartite matching (augmenting paths) ---------- */

const LEFT = ['A', 'B', 'C', 'D', 'E'];
const RIGHT = ['1', '2', '3', '4'];
// Applicants A–E and jobs 1–4; B and C force reassignments along augmenting paths.
export const MATCH_EDGES = [['A', '1'], ['A', '2'], ['B', '1'], ['C', '2'], ['C', '3'], ['D', '3'], ['D', '4'], ['E', '2']];
export const MATCH_G = {
  nodes: [...LEFT.map((id, i) => ({ id, label: id, x: 22, y: 6 + i * 13 })), ...RIGHT.map((id, i) => ({ id, label: id, x: 78, y: 12 + i * 13 }))],
  edges: MATCH_EDGES.map(([u, v]) => ({ u, v })),
  box: [100, 64],
};

export const bipartiteMatching = {
  id: 'bipartite-matching',
  name: 'Bipartite matching (augmenting paths)',
  category: 'Graphs',
  cls: 'quad',
  summary: 'Pairs applicants with jobs, one at a time, rerouting earlier pairs along augmenting paths whenever that frees a job.',
  complexity: { best: '\\Theta(V + E)', average: 'O(VE)', worst: 'O(VE)', space: 'O(V)' },
  description: [
    'In a bipartite graph every edge joins a left node to a right node: applicants and the jobs they can do, students and schools. A matching pairs them up with no node used twice. For each applicant in turn, the algorithm searches for an augmenting path: a free job, or a taken job whose current holder can move to another job, and so on along the chain. Flipping the path adds one pair.',
    'This is Ford–Fulkerson on a flow network with a source feeding every applicant and every job draining into a sink, all with capacity 1. The max-flow / min-cut theorem then becomes König\'s theorem: the largest matching equals the smallest set of nodes touching every edge, a min–max pair of the kind linear programming duality produces. Hopcroft–Karp finds several shortest augmenting paths at once and runs in $O(E\\sqrt{V})$.',
  ],
  formulas: [
    { label: 'Berge: a matching is maximum exactly when', tex: '\\text{no augmenting path exists}' },
    { label: 'König\'s theorem in bipartite graphs', tex: '\\max |M| = \\min |C| \\quad (C \\text{ a vertex cover})' },
    { label: 'Work', tex: 'V \\text{ searches} \\times O(E) = O(VE)' },
  ],
  python: `
def max_matching(adj, right_count):
    match = [None] * right_count
    def augment(u, seen):
        for v in adj[u]:
            if v in seen:
                continue
            seen.add(v)                                         #@visit
            if match[v] is None or augment(match[v], seen):     #@free
                match[v] = u                                    #@assign
                return True
        return False
    size = 0
    for u in range(len(adj)):
        if augment(u, set()):                                   #@start
            size += 1
    return size, match
`,
  input: { fields: [], initial: {} },
  run({ graph: custom }) {
    const t = createTrace();
    const g = custom || MATCH_G;
    const left = custom ? g.nodes.filter((n) => n.side === 'L').map((n) => n.id) : LEFT;
    const adj = Object.fromEntries(left.map((u) => [u, []]));
    g.edges.forEach(({ u, v }) => adj[u]?.push(v));
    const match = {};
    const owner = (v) => match[v];
    let size = 0;
    let visits = 0;
    const view = (note, line, hot = {}) => {
      const es = {};
      Object.entries(match).forEach(([v, u]) => (es[ek(u, v)] = 'path'));
      const ns = {};
      Object.entries(match).forEach(([v, u]) => {
        ns[u] = 'done';
        ns[v] = 'done';
      });
      t.step({ views: [graph(g, { nodeStates: { ...ns, ...hot.nodes }, edgeStates: { ...es, ...hot.edges } })], note, line, vars: { matched: size, 'edges explored': visits } });
    };
    const augment = (u, seen) => {
      for (const v of adj[u]) {
        if (seen.has(v)) continue;
        seen.add(v);
        visits++;
        const holder = owner(v);
        view(holder == null ? `${u} tries job ${v}: it is free.` : `${u} tries job ${v}, held by ${holder}. Can ${holder} move elsewhere?`, 'visit', { nodes: { [u]: 'active', [v]: 'compare' }, edges: { [ek(u, v)]: 'compare' } });
        if (holder == null || augment(holder, seen)) {
          match[v] = u;
          view(holder == null ? `Give job ${v} to ${u}.` : `${holder} moved, so job ${v} goes to ${u}.`, 'assign', { nodes: { [u]: 'active' } });
          return true;
        }
      }
      return false;
    };
    for (const u of left) {
      view(`Look for an augmenting path from ${u}.`, 'start', { nodes: { [u]: 'active' } });
      if (augment(u, new Set())) size++;
      else view(`No augmenting path from ${u}: every job it can do is held by someone who cannot move.`, 'start', { nodes: { [u]: 'bad' } });
    }
    const pairs = Object.entries(match)
      .map(([v, u]) => `${u}–${v}`)
      .sort();
    view(`Maximum matching of size ${size}: ${pairs.join(', ')}. By König's theorem, ${size} nodes are also enough to touch every edge.`, 'start');
    return t.finish();
  },
};
