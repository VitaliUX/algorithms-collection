// Approximation algorithms for NP-hard problems: fast, with a proven bound on
// how far the answer can be from the optimum. Each run also finds the true
// optimum by brute force when the input is small, so the ratio is visible.
import { createTrace, grid, graph, plane, range } from '../lib/trace.js';
import { rand, seededPoints } from './util.js';

const ek = (u, v) => `${u}-${v}`;
const listRow = (items, title, states = {}) => grid([items.length ? items : [null]], { title, states });
const nodesOf = (list) => list.map(([id, x, y]) => ({ id, label: id, x, y }));

/* ---------- Vertex cover (2-approximation) ---------- */

// Two stars joined at their centres: the best cover is the two centres, and
// the matching heuristic takes four nodes, exactly twice as many.
export const VC_G = {
  nodes: nodesOf([['A', 28, 32], ['B', 8, 10], ['C', 8, 54], ['D', 32, 8], ['F', 74, 32], ['E', 94, 10], ['G', 94, 54], ['H', 70, 56]]),
  edges: [['A', 'B'], ['A', 'C'], ['A', 'D'], ['A', 'F'], ['F', 'E'], ['F', 'G'], ['F', 'H']].map(([u, v]) => ({ u, v })),
  box: [102, 64],
};

// Smallest vertex cover by trying subsets in order of size (small graphs only).
const optimalCover = (ids, edges) => {
  const n = ids.length;
  for (let k = 0; k <= n; k++) {
    const pick = (start, chosen) => {
      if (chosen.length === k) {
        const set = new Set(chosen);
        return edges.every(({ u, v }) => set.has(u) || set.has(v)) ? chosen : null;
      }
      for (let i = start; i < n; i++) {
        const r = pick(i + 1, [...chosen, ids[i]]);
        if (r) return r;
      }
      return null;
    };
    const r = pick(0, []);
    if (r) return r;
  }
  return ids;
};

export const vertexCover = {
  id: 'vertex-cover-approx',
  name: 'Vertex cover (2-approximation)',
  category: 'Approximation',
  cls: 'linear',
  summary: 'Takes both ends of any edge that is still uncovered. The cover is at most twice the smallest possible.',
  complexity: { best: '\\Theta(V + E)', average: '\\Theta(V + E)', worst: '\\Theta(V + E)', space: 'O(V)' },
  description: [
    'A vertex cover is a set of nodes that touches every edge: guards at crossroads that together watch every street. Finding the smallest one is NP-hard. This algorithm walks through the edges, and whenever an edge has neither end in the cover yet, it adds both ends.',
    'The edges it takes share no endpoints, so they form a matching $M$. Any cover, the optimal one included, needs a different node for each edge of $M$, so $|C^*| \\ge |M|$, while this cover has exactly $2|M|$ nodes. That proves the factor of 2 without ever knowing the optimum. No polynomial algorithm with a factor below $\\sqrt{2}$ exists unless P = NP, and none below 2 if the Unique Games Conjecture holds.',
  ],
  formulas: [
    { label: 'Lower bound from the matching', tex: '|C^*| \\ge |M|' },
    { label: 'Approximation ratio', tex: '|C| = 2|M| \\le 2\\,|C^*|' },
    { label: 'Independent sets are complements of covers', tex: 'S \\text{ independent} \\iff V \\setminus S \\text{ is a vertex cover}' },
  ],
  python: `
def vertex_cover(edges):
    cover = set()
    for u, v in edges:
        if u in cover or v in cover:                     #@covered
            continue
        cover.update((u, v))                             #@take
    return cover
`,
  input: { fields: [], initial: {} },
  run({ graph: custom }) {
    const t = createTrace();
    const g = custom || VC_G;
    const ids = g.nodes.map((n) => n.id);
    const cover = new Set();
    const es = {};
    let matched = 0;
    const view = (note, line, extra = {}) =>
      t.step({ views: [graph(g, { nodeStates: { ...Object.fromEntries([...cover].map((x) => [x, 'found'])), ...extra.nodes }, edgeStates: { ...es, ...extra.edges } })], note, line, vars: { 'cover size': cover.size, 'matched edges': matched } });
    for (const { u, v } of g.edges) {
      if (cover.has(u) || cover.has(v)) {
        es[ek(u, v)] = 'done';
        view(`Edge ${u}–${v} is already covered.`, 'covered', { edges: { [ek(u, v)]: 'compare' } });
        continue;
      }
      cover.add(u);
      cover.add(v);
      matched++;
      es[ek(u, v)] = 'path';
      view(`Edge ${u}–${v} is uncovered: take both ${u} and ${v}.`, 'take');
    }
    if (ids.length <= 12) {
      const best = optimalCover(ids, g.edges);
      view(`Cover of ${cover.size} nodes. The smallest possible has ${best.length} (${best.join(', ')}), and the ${matched} matched edges prove that no cover can have fewer than ${matched}.`, 'take', { nodes: Object.fromEntries(best.filter((x) => !cover.has(x)).map((x) => [x, 'pivot'])) });
    } else view(`Cover of ${cover.size} nodes, at most twice the smallest possible.`, 'take');
    return t.finish();
  },
};

/* ---------- Greedy set cover ---------- */

const parseSets = (raw) => {
  const parts = String(raw)
    .split(';')
    .map((p) => p.trim())
    .filter(Boolean);
  if (!parts.length) throw new Error('Enter at least one set, for example A: 1 2 3.');
  if (parts.length > 8) throw new Error('Enter at most 8 sets.');
  return parts.map((p) => {
    const m = p.match(/^([A-Za-z])\s*:\s*([\d\s,]+)$/);
    if (!m) throw new Error('Write each set as a letter, a colon and numbers, for example A: 1 2 3; separate sets with semicolons.');
    const items = [...new Set(m[2].split(/[\s,]+/).filter(Boolean).map(Number))].sort((a, b) => a - b);
    if (items.some((x) => x < 1 || x > 20)) throw new Error('Use elements from 1 to 20.');
    return [m[1].toUpperCase(), items];
  });
};

// Greedy is tempted by the big mixed set C and ends up with three sets; A and B alone cover everything.
const TRAP_SETS = [
  ['A', [1, 2, 3, 4, 5, 6]],
  ['B', [7, 8, 9, 10, 11, 12]],
  ['C', [1, 2, 3, 7, 8, 9, 10]],
  ['D', [4, 5, 11, 12]],
];

const optimalSetCover = (sets, universe) => {
  let best = null;
  const m = sets.length;
  for (let mask = 1; mask < 1 << m; mask++) {
    const chosen = sets.filter((_, i) => mask & (1 << i));
    if (best && chosen.length >= best.length) continue;
    const got = new Set(chosen.flatMap(([, s]) => s));
    if (universe.every((x) => got.has(x))) best = chosen;
  }
  return best ? best.map(([name]) => name) : [];
};

export const setCover = {
  id: 'set-cover-greedy',
  name: 'Set cover (greedy)',
  category: 'Approximation',
  cls: 'quad',
  summary: 'Repeatedly picks the set that covers the most still-uncovered elements, within a factor of about ln n of the fewest sets.',
  complexity: { best: '\\Theta(n)', average: 'O(n^2)', worst: 'O(n^2)', space: 'O(n)' },
  description: [
    'Given a collection of sets, choose as few of them as possible so that together they contain every element: which courses to take to cover every requirement, which sensors to switch on to watch every room. The problem is NP-hard. The greedy rule takes, each round, the set that covers the most elements not yet covered. Here $n$ is the total size of all the sets.',
    'Greedy can be fooled: in the default input it grabs the big mixed set C first and needs three sets where two suffice. It is never fooled by much, though. The answer is at most $H(s) \\le \\ln s + 1$ times the optimum, where $s$ is the size of the largest set, and no polynomial algorithm does better than $(1 - \\varepsilon) \\ln n$ unless P = NP. This simple rule is essentially the best possible.',
  ],
  formulas: [
    { label: 'Greedy choice in each round', tex: 'S = \\arg\\max_{S \\in \\mathcal{F}} |S \\cap U_{\\text{left}}|' },
    { label: 'Approximation ratio', tex: '|C| \\le H(s)\\, |C^*|, \\qquad H(s) = 1 + \\tfrac{1}{2} + \\dots + \\tfrac{1}{s} \\le \\ln s + 1' },
    { label: 'Hardness', tex: '\\text{no ratio } (1 - \\varepsilon) \\ln n \\text{ in polynomial time unless P = NP}' },
  ],
  python: `
def set_cover(universe, sets):
    left, chosen = set(universe), []
    while left:
        best = max(sets, key=lambda name: len(sets[name] & left))   #@pick
        if not sets[best] & left:
            return None                                             #@stuck
        chosen.append(best)                                         #@take
        left -= sets[best]
    return chosen
`,
  input: {
    fields: [{ key: 'sets', label: 'Sets (A: 1 2 3; B: …)', type: 'sets', parse: parseSets, format: (l) => l.map(([n, s]) => `${n}: ${s.join(' ')}`).join('; ') }],
    initial: { sets: TRAP_SETS },
    generate: () => {
      const u = rand(8, 14);
      const names = 'ABCDEFG'.slice(0, rand(4, 7)).split('');
      const sets = names.map((n) => [n, new Set()]);
      for (let x = 1; x <= u; x++) sets[rand(0, sets.length - 1)][1].add(x);
      sets.forEach(([, s]) => range(rand(1, 3)).forEach(() => s.add(rand(1, u))));
      return { sets: sets.map(([n, s]) => [n, [...s].sort((a, b) => a - b)]) };
    },
  },
  run({ sets }) {
    const t = createTrace();
    const universe = [...new Set(sets.flatMap(([, s]) => s))].sort((a, b) => a - b);
    const col = Object.fromEntries(universe.map((x, i) => [x, i]));
    const left = new Set(universe);
    const chosen = [];
    let work = 0;
    const view = (rowStates, labels) => {
      const states = {};
      sets.forEach(([, s], r) => s.forEach((x) => (states[`${r},${col[x]}`] = rowStates[r] || (left.has(x) ? 'range' : 'done'))));
      return [
        grid(
          sets.map(([, s]) => universe.map((x) => (s.includes(x) ? x : null))),
          { rowLabels: labels || sets.map(([n]) => n), colLabels: universe.map(String), states, gaps: true, cellSize: universe.length > 14 ? 'sm' : 'md' },
        ),
        listRow([...left], 'Not yet covered'),
      ];
    };
    t.step({ views: view({}), note: `${sets.length} sets covering ${universe.length} elements.`, line: 'pick', vars: { left: left.size, chosen: 0 } });
    while (left.size) {
      const gains = sets.map(([, s]) => s.filter((x) => left.has(x)).length);
      work += sets.reduce((acc, [, s]) => acc + s.length, 0);
      let b = 0;
      gains.forEach((g, i) => g > gains[b] && (b = i));
      const labels = sets.map(([n], i) => `${n} +${gains[i]}`);
      if (!gains[b]) {
        t.step({ views: view({}, labels), note: 'No set covers what is left.', line: 'stuck', vars: { left: left.size, chosen: chosen.length, work } });
        return t.finish();
      }
      t.step({ views: view({ [b]: 'compare' }, labels), note: `${sets[b][0]} covers the most uncovered elements: ${gains[b]}.`, line: 'pick', vars: { left: left.size, chosen: chosen.length, work } });
      chosen.push(sets[b][0]);
      sets[b][1].forEach((x) => left.delete(x));
      t.step({ views: view(Object.fromEntries(sets.map(([n], i) => [i, chosen.includes(n) ? 'found' : null]).filter(([, s]) => s))), note: `Take ${sets[b][0]}. ${left.size} elements left.`, line: 'take', vars: { left: left.size, chosen: chosen.length, work } });
    }
    if (sets.length <= 10) {
      const best = optimalSetCover(sets, universe);
      t.step({ views: view(Object.fromEntries(sets.map(([n], i) => [i, chosen.includes(n) ? 'found' : null]).filter(([, s]) => s))), note: best.length < chosen.length ? `Greedy chose ${chosen.length} sets (${chosen.join(', ')}). The optimum needs only ${best.length}: ${best.join(', ')}.` : `Greedy chose ${chosen.length} sets (${chosen.join(', ')}), which is optimal here.`, line: 'take', vars: { chosen: chosen.length, optimum: best.length, work } });
    }
    return t.finish();
  },
};

/* ---------- Metric TSP via the minimum spanning tree ---------- */

export const tspMst = {
  id: 'tsp-mst-approx',
  name: 'Travelling salesman (MST 2-approximation)',
  category: 'Approximation',
  cls: 'quad',
  summary: 'Builds a minimum spanning tree and visits the cities in the order a walk around the tree meets them. The tour is at most twice the shortest.',
  complexity: { best: '\\Theta(n^2)', average: '\\Theta(n^2)', worst: '\\Theta(n^2)', space: 'O(n)' },
  description: [
    'Finding the shortest round trip is NP-hard, and the brute force and Held–Karp pages show how fast the exact cost explodes. When distances obey the triangle inequality, as distances on a map do, a quick tour is provably close. Build a minimum spanning tree with Prim\'s algorithm, walk around it depth first, and visit the cities in the order the walk first reaches them.',
    'Removing one edge from the best tour leaves a spanning tree, so the tree weighs less than the best tour. Walking around the tree crosses every edge twice, and skipping cities already visited only shortcuts the walk, which the triangle inequality says never makes it longer. So the tour is at most twice the optimum. Christofides\' algorithm improves the factor to 1.5. Without the triangle inequality, no polynomial algorithm guarantees any constant factor unless P = NP.',
  ],
  formulas: [
    { label: 'The tree is lighter than the best tour', tex: 'w(T) \\le \\mathrm{OPT}' },
    { label: 'Walk around the tree, then shortcut', tex: '\\text{tour} \\le 2\\,w(T) \\le 2\\,\\mathrm{OPT}' },
    { label: 'Triangle inequality', tex: 'd(a, c) \\le d(a, b) + d(b, c)' },
  ],
  python: `
from math import dist

def tsp_mst(points):
    n = len(points)
    in_tree, parent, best = [False] * n, [0] * n, [float('inf')] * n
    best[0], children = 0, [[] for _ in range(n)]
    for _ in range(n):
        u = min((i for i in range(n) if not in_tree[i]), key=best.__getitem__)
        in_tree[u] = True                                #@add
        if u:
            children[parent[u]].append(u)
        for v in range(n):
            d = dist(points[u], points[v])
            if not in_tree[v] and d < best[v]:           #@relax
                best[v], parent[v] = d, u
    tour, stack = [], [0]
    while stack:
        u = stack.pop()
        tour.append(u)                                   #@visit
        stack.extend(reversed(children[u]))
    return tour + [0]                                    #@close
`,
  input: {
    fields: [{ key: 'n', label: 'Cities (4–9)', type: 'number', min: 4, max: 9 }],
    initial: { n: 8 },
    generate: () => {
      const n = rand(6, 9);
      return { n, cities: range(n).map(() => [rand(6, 94), rand(6, 58)]) };
    },
  },
  run({ n, cities }) {
    const t = createTrace();
    if (!cities || cities.length !== n) cities = seededPoints(n);
    const pts = cities.map(([x, y]) => ({ x, y }));
    const d = (a, b) => Math.hypot(cities[a][0] - cities[b][0], cities[a][1] - cities[b][1]);
    const labels = Object.fromEntries(pts.map((_, i) => [i, String(i)]));
    const inTree = Array(n).fill(false);
    const parent = Array(n).fill(0);
    const best = Array(n).fill(Infinity);
    const children = range(n).map(() => []);
    best[0] = 0;
    let checks = 0;
    let treeW = 0;
    const treeSegs = () => range(n).filter((v) => v && inTree[v]).map((v) => ({ a: pts[parent[v]], b: pts[v], s: 'path' }));
    for (let k = 0; k < n; k++) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!inTree[i] && (u < 0 || best[i] < best[u])) u = i;
      inTree[u] = true;
      if (u) {
        children[parent[u]].push(u);
        treeW += best[u];
      }
      for (let v = 0; v < n; v++) {
        checks++;
        if (!inTree[v] && d(u, v) < best[v]) {
          best[v] = d(u, v);
          parent[v] = u;
        }
      }
      t.step({
        views: [plane({ points: pts, labels, states: Object.fromEntries(range(n).filter((i) => inTree[i]).map((i) => [i, i === u ? 'active' : 'done'])), segments: treeSegs() })],
        note: u ? `Add city ${u} to the tree through its nearest tree city ${parent[u]} (${best[u].toFixed(1)}).` : 'Start the tree at city 0.',
        line: ['add', 'relax'],
        vars: { 'tree weight': Number(treeW.toFixed(1)), 'distance checks': checks },
      });
    }
    const tour = [];
    const stack = [0];
    while (stack.length) {
      const u = stack.pop();
      tour.push(u);
      stack.push(...[...children[u]].reverse());
      const segs = tour.slice(1).map((v, i) => ({ a: pts[tour[i]], b: pts[v], s: 'found' }));
      t.step({ views: [plane({ points: pts, labels, states: { [u]: 'active' }, segments: [...treeSegs(), ...segs] })], note: `Walk the tree: visit city ${u} next.`, line: 'visit', vars: { tour: tour.join('→'), 'distance checks': checks } });
    }
    const closed = [...tour, 0];
    const len = closed.slice(1).reduce((s, v, i) => s + d(closed[i], v), 0);
    let optimum = null;
    if (n <= 9) {
      const rest = range(n - 1).map((i) => i + 1);
      const go = (path, used, acc) => {
        if (optimum != null && acc >= optimum) return;
        if (path.length === n) {
          const total = acc + d(path[n - 1], 0);
          if (optimum == null || total < optimum) optimum = total;
          return;
        }
        for (const v of rest) if (!used.has(v)) {
          used.add(v);
          go([...path, v], used, acc + d(path[path.length - 1], v));
          used.delete(v);
        }
      };
      go([0], new Set(), 0);
    }
    const segs = closed.slice(1).map((v, i) => ({ a: pts[closed[i]], b: pts[v], s: 'found' }));
    t.step({
      views: [plane({ points: pts, labels, states: { 0: 'pivot' }, segments: segs })],
      note: optimum != null ? `Tour ${closed.join('→')}: length ${len.toFixed(1)}. The tree weighs ${treeW.toFixed(1)} and the shortest tour is ${optimum.toFixed(1)}, so this one is ${(len / optimum).toFixed(2)} times the optimum.` : `Tour of length ${len.toFixed(1)}, at most twice the shortest.`,
      line: 'close',
      vars: { length: Number(len.toFixed(1)), 'tree weight': Number(treeW.toFixed(1)), ...(optimum != null ? { optimum: Number(optimum.toFixed(1)) } : {}), 'distance checks': checks },
    });
    return t.finish();
  },
};
