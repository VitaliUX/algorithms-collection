import { createTrace, grid, graph, plane, range } from '../lib/trace.js';
import { sampleGraph, G1_EDGES } from './graphs.js';
import { rand, randInts, seededPoints } from './util.js';

const cell = (r, c) => `${r},${c}`;
const ek = (u, v) => `${u}-${v}`;
const listRow = (items, title, states = {}) => grid([items.length ? items : [null]], { title, states });
const nodesOf = (list) => list.map(([id, x, y]) => ({ id, label: id, x, y }));

export const LADDER = nodesOf([['A', 10, 12], ['B', 10, 52], ['C', 36, 12], ['D', 36, 52], ['E', 62, 12], ['F', 62, 52], ['G', 90, 12], ['H', 90, 52]]);
export const LADDER_EDGES = [['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'F'], ['E', 'F'], ['E', 'G'], ['F', 'H'], ['G', 'H']];

export const bipartite = {
  id: 'bipartite-check',
  name: 'Bipartite check',
  category: 'Graphs',
  cls: 'linear',
  summary: 'Two-colours a graph with BFS. It succeeds exactly when the graph has no odd cycle.',
  complexity: { best: '\\Theta(V + E)', average: '\\Theta(V + E)', worst: '\\Theta(V + E)', space: 'O(V)' },
  description: [
    'A graph is bipartite when its nodes split into two groups with every edge going between the groups, like students and the courses they take. BFS gives the start node colour 0 and each newly discovered neighbour the opposite colour of its parent. If an edge ever joins two nodes of the same colour, the graph is not bipartite.',
    'König\'s theorem says this fails exactly when the graph contains a cycle of odd length. Switch the input to "with a triangle" to see the conflict appear. Bipartite graphs are the setting for matching problems such as job assignment.',
  ],
  formulas: [
    { label: 'Bipartite', tex: 'V = L \\,\\dot\\cup\\, R,\\qquad \\forall (u, v) \\in E:\\ u \\in L \\iff v \\in R' },
    { label: 'Characterisation', tex: 'G \\text{ bipartite} \\iff G \\text{ has no cycle of odd length}' },
    { label: 'BFS colouring', tex: 'c(v) = 1 - c(u) \\text{ when } v \\text{ is discovered from } u' },
  ],
  python: `
from collections import deque

def is_bipartite(graph):
    color = {}
    for s in graph:
        if s in color:
            continue
        color[s] = 0                                  #@seed
        queue = deque([s])
        while queue:
            u = queue.popleft()
            for v in graph[u]:
                if v not in color:
                    color[v] = 1 - color[u]           #@paint
                    queue.append(v)
                elif color[v] == color[u]:
                    return False                      #@conflict
    return True                                       #@done
`,
  input: {
    fields: [{ key: 'variant', label: 'Graph', type: 'select', options: [{ value: 'ladder', label: 'Ladder (even cycles)' }, { value: 'odd', label: 'With a triangle' }] }],
    initial: { variant: 'ladder' },
  },
  run({ variant, graph: custom }) {
    const t = createTrace();
    const g = custom || { nodes: LADDER, edges: [...LADDER_EDGES, ...(variant === 'odd' ? [['B', 'C']] : [])].map(([u, v]) => ({ u, v })), box: [100, 64] };
    const adj = Object.fromEntries(g.nodes.map((n) => [n.id, []]));
    g.edges.forEach(({ u, v }) => {
      adj[u].push(v);
      adj[v].push(u);
    });
    const color = {};
    const tok = (c) => (c === 0 ? 'k1' : 'k4');
    const snap = (extra, eS, note, line, queue) => t.step({ views: [graph(g, { nodeStates: { ...Object.fromEntries(Object.entries(color).map(([k, c]) => [k, tok(c)])), ...extra }, edgeStates: eS, hideWeights: true }), listRow(queue, 'Queue')], note, line, vars: { coloured: Object.keys(color).length } });
    for (const n of g.nodes) {
      const s = n.id;
      if (s in color) continue;
      color[s] = 0;
      const queue = [s];
      snap({}, {}, `Give ${s} the first colour.`, 'seed', queue);
      while (queue.length) {
        const u = queue.shift();
        for (const v of adj[u]) {
          if (!(v in color)) {
            color[v] = 1 - color[u];
            queue.push(v);
            snap({}, { [ek(u, v)]: 'path' }, `${v} gets the opposite colour of ${u}.`, 'paint', queue);
          } else if (color[v] === color[u]) {
            snap({ [u]: 'bad', [v]: 'bad' }, { [ek(u, v)]: 'bad' }, `${u} and ${v} are joined but have the same colour: there is an odd cycle, so the graph is not bipartite.`, 'conflict', queue);
            return t.finish();
          }
        }
      }
    }
    snap({}, {}, 'Every edge joins the two colours: the graph is bipartite.', 'done', []);
    return t.finish();
  },
};

export const SCC_G = {
  nodes: nodesOf([['A', 8, 16], ['B', 30, 16], ['C', 19, 50], ['D', 52, 16], ['E', 52, 50], ['F', 72, 33], ['G', 92, 14], ['H', 92, 52]]),
  edges: [['A', 'B'], ['B', 'C'], ['C', 'A'], ['B', 'D'], ['C', 'E'], ['D', 'E'], ['E', 'F'], ['F', 'D'], ['F', 'G'], ['G', 'H'], ['H', 'G']].map(([u, v]) => ({ u, v })),
  directed: true,
  box: [102, 64],
};

export const kosaraju = {
  id: 'kosaraju-scc',
  name: 'Strongly connected components (Kosaraju)',
  category: 'Graphs',
  cls: 'linear',
  summary: 'Two depth-first searches, the second on the reversed graph, split a directed graph into its strongly connected components.',
  complexity: { best: '\\Theta(V + E)', average: '\\Theta(V + E)', worst: '\\Theta(V + E)', space: 'O(V + E)' },
  description: [
    'A strongly connected component is a maximal set of nodes that can all reach each other. Pass one runs DFS and records nodes in the order they finish. The node that finishes last lies in a "source" component, one that no other component points into.',
    'Pass two reverses every edge and runs DFS from nodes in reverse finish order. Reversal turns the source component into a sink, so each search is trapped inside exactly one component and colours it. Collapsing each component to a single node always leaves a DAG.',
  ],
  formulas: [
    { label: 'Strongly connected', tex: 'u \\sim v \\iff u \\leadsto v \\ \\wedge\\ v \\leadsto u' },
    { label: 'Key lemma, for components $C \\to C\'$', tex: '\\max_{u \\in C} f(u) > \\max_{v \\in C\'} f(v)' },
    { label: 'Work', tex: 'T = \\underbrace{O(V + E)}_{\\text{DFS}} + \\underbrace{O(V + E)}_{\\text{reverse}} + \\underbrace{O(V + E)}_{\\text{DFS}}' },
  ],
  python: `
def kosaraju(graph):
    order, seen = [], set()
    def dfs1(u):
        seen.add(u)
        for v in graph[u]:
            if v not in seen:
                dfs1(v)
        order.append(u)                                 #@finish
    for u in graph:
        if u not in seen:
            dfs1(u)
    rev = {u: [] for u in graph}
    for u in graph:
        for v in graph[u]:
            rev[v].append(u)                            #@reverse
    comp = {}
    def dfs2(u, c):
        comp[u] = c                                     #@assign
        for v in rev[u]:
            if v not in comp:
                dfs2(v, c)
    for u in reversed(order):
        if u not in comp:
            dfs2(u, u)                                  #@newscc
    return comp
`,
  input: { fields: [], initial: {} },
  run({ graph: custom }) {
    const t = createTrace();
    const g = custom || SCC_G;
    const ids = g.nodes.map((n) => n.id);
    const adj = Object.fromEntries(ids.map((u) => [u, []]));
    const radj = Object.fromEntries(ids.map((u) => [u, []]));
    g.edges.forEach(({ u, v }) => {
      adj[u].push(v);
      radj[v].push(u);
    });
    const rev = { ...g, edges: g.edges.map(({ u, v }) => ({ u: v, v: u })) };
    const order = [];
    const seen = new Set();
    const ns = {};
    const dfs1 = (u) => {
      seen.add(u);
      ns[u] = 'active';
      t.step({ views: [graph(g, { nodeStates: ns }), listRow(order, 'Finish order')], note: `Pass 1: visit ${u}.`, line: 'finish', vars: { pass: 1 } });
      for (const v of adj[u]) if (!seen.has(v)) dfs1(v);
      order.push(u);
      ns[u] = 'done';
      t.step({ views: [graph(g, { nodeStates: ns, badges: Object.fromEntries(order.map((x, i) => [x, `f${i + 1}`])) }), listRow(order, 'Finish order')], note: `${u} finishes ${order.length === 1 ? 'first' : `as number ${order.length}`}.`, line: 'finish', vars: { pass: 1 } });
    };
    ids.forEach((u) => !seen.has(u) && dfs1(u));
    t.step({ views: [graph(rev, {}), listRow(order, 'Finish order')], note: 'Reverse every edge.', line: 'reverse', vars: { pass: 2 } });
    const comp = {};
    const roots = [];
    const tokens = ['k0', 'k1', 'k2', 'k3', 'k4', 'k6', 'k7'];
    const colours = () => Object.fromEntries(Object.entries(comp).map(([k, c]) => [k, tokens[roots.indexOf(c) % tokens.length]]));
    const dfs2 = (u, c) => {
      comp[u] = c;
      t.step({ views: [graph(rev, { nodeStates: { ...colours(), [u]: 'active' } }), listRow([...order].reverse(), 'Reverse finish order')], note: `${u} belongs to the component of ${c}.`, line: 'assign', vars: { pass: 2, components: roots.length } });
      for (const v of radj[u]) if (!(v in comp)) dfs2(v, c);
    };
    for (const u of [...order].reverse()) {
      if (u in comp) continue;
      roots.push(u);
      t.step({ views: [graph(rev, { nodeStates: { ...colours(), [u]: 'pivot' } }), listRow([...order].reverse(), 'Reverse finish order')], note: `${u} is the latest-finishing unassigned node: start a new component.`, line: 'newscc', vars: { pass: 2, components: roots.length } });
      dfs2(u, u);
    }
    t.step({ views: [graph(g, { nodeStates: colours() })], note: `${roots.length} strongly connected components.`, line: 'newscc', vars: { components: roots.length } });
    return t.finish();
  },
};

export const boruvka = {
  id: 'boruvka-mst',
  name: 'Borůvka\'s minimum spanning tree',
  category: 'Graphs',
  cls: 'nlogn',
  summary: 'Every component grabs its cheapest outgoing edge at once, which at least halves the number of components per round.',
  complexity: { best: 'O(E \\log V)', average: 'O(E \\log V)', worst: '\\Theta(E \\log V)', space: 'O(V)' },
  description: [
    'Borůvka\'s algorithm (1926) is the oldest MST algorithm. In each round, every component finds the cheapest edge leaving it, and all of those edges are added together. Each component merges with at least one other, so the number of components at least halves and there are at most $\\log_2 V$ rounds.',
    'Because the components work independently, the round parallelises naturally. That makes it the basis of parallel and distributed MST algorithms, and of the fastest known randomised algorithm (Karger–Klein–Tarjan). Ties are broken consistently so no cycle can form.',
  ],
  formulas: [
    { label: 'Components after round $r$', tex: 'k_r \\le \\left\\lfloor \\frac{k_{r-1}}{2} \\right\\rfloor \\;\\Rightarrow\\; \\text{rounds} \\le \\lceil \\log_2 V \\rceil' },
    { label: 'Work', tex: 'T = O(E) \\text{ per round} \\times O(\\log V) \\text{ rounds} = O(E \\log V)' },
  ],
  python: `
def boruvka(nodes, edges):
    parent = {u: u for u in nodes}
    def find(u):
        while parent[u] != u:
            u = parent[u]
        return u
    tree, components = [], len(nodes)
    while components > 1:                                   #@round
        cheapest = {}
        for u, v, w in edges:
            ru, rv = find(u), find(v)
            if ru == rv:
                continue
            for r in (ru, rv):
                if r not in cheapest or (w, u, v) < cheapest[r]:
                    cheapest[r] = (w, u, v)                 #@cheapest
        for w, u, v in cheapest.values():
            ru, rv = find(u), find(v)
            if ru != rv:
                parent[ru] = rv                             #@merge
                tree.append((u, v, w))
                components -= 1
    return tree
`,
  input: { fields: [], initial: {}, generate: () => ({ weights: G1_EDGES.map(() => rand(1, 9)) }) },
  run({ weights, graph: custom }) {
    const t = createTrace();
    const g = custom || sampleGraph(weights);
    const parent = Object.fromEntries(g.nodes.map((n) => [n.id, n.id]));
    const find = (u) => {
      while (parent[u] !== u) u = parent[u];
      return u;
    };
    const tree = {};
    let total = 0;
    let components = g.nodes.length;
    const tokens = ['k0', 'k1', 'k2', 'k3', 'k4', 'k6', 'k7'];
    const colours = () => {
      const roots = [...new Set(g.nodes.map((n) => find(n.id)))];
      return Object.fromEntries(g.nodes.map((n) => [n.id, tokens[roots.indexOf(find(n.id)) % tokens.length]]));
    };
    const key = (e) => [e.w, String(e.u), String(e.v)];
    const less = (a, b) => {
      const x = key(a);
      const y = key(b);
      return x[0] - y[0] || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0) || (x[2] < y[2] ? -1 : x[2] > y[2] ? 1 : 0);
    };
    let round = 0;
    t.step({ views: [graph(g, { nodeStates: colours() })], note: 'Every node starts as its own component.', line: 'round', vars: { components } });
    while (components > 1) {
      round++;
      const cheapest = {};
      for (const e of g.edges) {
        const ru = find(e.u);
        const rv = find(e.v);
        if (ru === rv) continue;
        for (const r of [ru, rv]) if (!cheapest[r] || less(e, cheapest[r]) < 0) cheapest[r] = e;
      }
      const picks = Object.values(cheapest);
      t.step({ views: [graph(g, { nodeStates: colours(), edgeStates: { ...tree, ...Object.fromEntries(picks.map((e) => [ek(e.u, e.v), 'compare'])) } })], note: `Round ${round}: each component picks its cheapest outgoing edge.`, line: 'cheapest', vars: { round, components } });
      if (!picks.length) break;
      for (const e of picks) {
        const ru = find(e.u);
        const rv = find(e.v);
        if (ru === rv) continue;
        parent[ru] = rv;
        tree[ek(e.u, e.v)] = 'path';
        total += e.w;
        components--;
        t.step({ views: [graph(g, { nodeStates: colours(), edgeStates: { ...tree, [ek(e.u, e.v)]: 'swap' } })], note: `Add ${e.u}–${e.v} (${e.w}): two components merge.`, line: 'merge', vars: { round, components, 'tree weight': total } });
      }
    }
    t.step({ views: [graph(g, { nodeStates: colours(), edgeStates: tree })], note: `Done in ${round} rounds. Tree weight ${total}.`, line: 'round', vars: { rounds: round, 'tree weight': total } });
    return t.finish();
  },
};

export const FLOW_NODES = nodesOf([['s', 6, 32], ['a', 34, 10], ['b', 34, 54], ['c', 66, 10], ['d', 66, 54], ['t', 94, 32]]);
export const FLOW_EDGES = [['s', 'a', 16], ['s', 'b', 13], ['a', 'c', 12], ['b', 'a', 4], ['b', 'd', 14], ['c', 'b', 9], ['c', 't', 20], ['d', 'c', 7], ['d', 't', 4]];

export const edmondsKarp = {
  id: 'edmonds-karp',
  name: 'Maximum flow (Edmonds–Karp)',
  category: 'Graphs',
  cls: 'poly',
  summary: 'Pushes flow along the shortest augmenting path found by BFS until no path from source to sink remains.',
  complexity: { best: 'O(VE)', average: 'O(VE^2)', worst: 'O(VE^2)', space: 'O(V^2)' },
  description: [
    'Each edge has a capacity. The residual graph shows how much more can be pushed along each edge, including "undo" capacity backwards along edges that already carry flow. Find a path from $s$ to $t$ in the residual graph, push its bottleneck amount, and repeat.',
    'Choosing the shortest path by BFS (Edmonds and Karp, 1972) guarantees at most $O(VE)$ augmentations, each costing $O(E)$. When no path remains, the nodes reachable from $s$ form a minimum cut. By the max-flow min-cut theorem its capacity equals the flow. The default network is the textbook example from CLRS, with maximum flow 23.',
  ],
  formulas: [
    { label: 'Residual capacity', tex: 'c_f(u, v) = c(u, v) - f(u, v),\\qquad f(v, u) = -f(u, v)' },
    { label: 'Max-flow min-cut theorem', tex: '\\max_f |f| = \\min_{(S, T):\\, s \\in S,\\, t \\in T} \\sum_{u \\in S,\\, v \\in T} c(u, v)' },
    { label: 'Augmentations with BFS paths', tex: 'O(VE) \\text{ augmentations} \\times O(E) \\text{ per BFS} = O(VE^2)' },
  ],
  python: `
from collections import deque

def edmonds_karp(cap, s, t):
    flow = {u: {v: 0 for v in cap} for u in cap}
    total = 0
    while True:
        parent = {s: None}
        queue = deque([s])
        while queue and t not in parent:                     #@bfs
            u = queue.popleft()
            for v in cap:
                if v not in parent and cap[u].get(v, 0) - flow[u][v] > 0:
                    parent[v] = u
                    queue.append(v)
        if t not in parent:
            return total                                     #@done
        b, v = float('inf'), t
        while parent[v] is not None:
            u = parent[v]
            b = min(b, cap[u].get(v, 0) - flow[u][v])        #@bottleneck
            v = u
        v = t
        while parent[v] is not None:
            u = parent[v]
            flow[u][v] += b                                  #@augment
            flow[v][u] -= b
            v = u
        total += b
`,
  input: { fields: [], initial: {}, generate: () => ({ caps: FLOW_EDGES.map(() => rand(3, 20)) }) },
  run({ caps, graph: custom }) {
    const t = createTrace();
    const nodes = custom?.nodes || FLOW_NODES;
    const edgesIn = custom?.edges || FLOW_EDGES.map(([u, v, c], i) => ({ u, v, c: caps?.[i] ?? c }));
    const ids = nodes.map((n) => n.id);
    const s = ids[0];
    const sink = ids[ids.length - 1];
    const cap = Object.fromEntries(ids.map((u) => [u, {}]));
    edgesIn.forEach(({ u, v, c }) => (cap[u][v] = c));
    const flow = Object.fromEntries(ids.map((u) => [u, Object.fromEntries(ids.map((v) => [v, 0]))]));
    const g = () => ({ nodes, directed: true, box: [100, 64], edges: edgesIn.map(({ u, v, c }) => ({ u, v, w: `${Math.max(0, flow[u][v])}/${c}` })) });
    let total = 0;
    let rounds = 0;
    let checks = 0;
    for (;;) {
      const parent = { [s]: null };
      const queue = [s];
      while (queue.length && !(sink in parent)) {
        const u = queue.shift();
        for (const v of ids) if (++checks && !(v in parent) && (cap[u][v] || 0) - flow[u][v] > 0) {
          parent[v] = u;
          queue.push(v);
        }
      }
      if (!(sink in parent)) {
        const cut = Object.fromEntries(Object.keys(parent).map((k) => [k, 'k1']));
        // Edges from the source side to the rest form a minimum cut; their capacities add up to the flow.
        const cutEdges = edgesIn.filter(({ u, v }) => u in parent && !(v in parent));
        const cutCap = cutEdges.reduce((acc, e) => acc + e.c, 0);
        t.step({
          views: [graph(g(), { nodeStates: cut, edgeStates: Object.fromEntries(cutEdges.map(({ u, v }) => [ek(u, v), 'bad'])) })],
          note: `No augmenting path left. Maximum flow = ${total}. The blue nodes are still reachable from the source; the red edges leave them, and their capacities add up to ${cutCap}. Max-flow equals min-cut, an instance of linear programming duality.`,
          line: 'done',
          vars: { 'max flow': total, 'cut capacity': cutCap, augmentations: rounds, 'residual checks': checks },
        });
        return t.finish();
      }
      const path = [];
      for (let v = sink; parent[v] != null; v = parent[v]) path.unshift([parent[v], v]);
      let b = Infinity;
      for (const [u, v] of path) b = Math.min(b, (cap[u][v] || 0) - flow[u][v]);
      const pathE = Object.fromEntries(path.flatMap(([u, v]) => [[ek(u, v), 'compare'], [ek(v, u), 'compare']]));
      const pathN = Object.fromEntries(path.flatMap(([u, v]) => [[u, 'frontier'], [v, 'frontier']]));
      rounds++;
      t.step({ views: [graph(g(), { nodeStates: pathN, edgeStates: pathE })], note: `BFS finds the shortest augmenting path ${[s, ...path.map(([, v]) => v)].join(' → ')}. Its bottleneck is ${b}.`, line: 'bottleneck', vars: { bottleneck: b, flow: total } });
      for (const [u, v] of path) {
        flow[u][v] += b;
        flow[v][u] -= b;
      }
      total += b;
      t.step({ views: [graph(g(), { nodeStates: pathN, edgeStates: Object.fromEntries(Object.keys(pathE).map((k) => [k, 'path'])) })], note: `Push ${b} units along the path. Total flow ${total}.`, line: 'augment', vars: { flow: total, augmentations: rounds } });
    }
  },
};

export const HUNGARIAN_DEFAULT = [
  [9, 2, 7, 8],
  [6, 4, 3, 7],
  [5, 8, 1, 8],
  [7, 6, 9, 4],
];

const maxZeroMatching = (c) => {
  const n = c.length;
  const colOf = {};
  const rowOf = {};
  const tryRow = (i, seen) => {
    for (let j = 0; j < n; j++) {
      if (c[i][j] === 0 && !seen.has(j)) {
        seen.add(j);
        if (!(j in rowOf) || tryRow(rowOf[j], seen)) {
          colOf[i] = j;
          rowOf[j] = i;
          return true;
        }
      }
    }
    return false;
  };
  for (let i = 0; i < n; i++) tryRow(i, new Set());
  return colOf;
};

const minCover = (c, colOf) => {
  const n = c.length;
  const rowOf = Object.fromEntries(Object.entries(colOf).map(([i, j]) => [j, Number(i)]));
  const markedRows = new Set(range(n).filter((i) => !(i in colOf)));
  const markedCols = new Set();
  const stack = [...markedRows];
  while (stack.length) {
    const i = stack.pop();
    for (let j = 0; j < n; j++) {
      if (c[i][j] === 0 && !markedCols.has(j)) {
        markedCols.add(j);
        if (j in rowOf && !markedRows.has(rowOf[j])) {
          markedRows.add(rowOf[j]);
          stack.push(rowOf[j]);
        }
      }
    }
  }
  return { rows: new Set(range(n).filter((i) => !markedRows.has(i))), cols: markedCols };
};

export const hungarian = {
  id: 'hungarian-assignment',
  name: 'Assignment problem (Hungarian method)',
  category: 'Graphs',
  cls: 'cubic',
  summary: 'Assigns n workers to n jobs at minimum total cost by reducing the cost matrix until a full set of zeros lines up.',
  complexity: { best: 'O(n^3)', average: 'O(n^3)', worst: '\\Theta(n^3)', space: 'O(n^2)' },
  description: [
    'Subtracting a constant from a whole row or column changes every assignment\'s cost by the same amount, so the best assignment stays the same. The method subtracts each row\'s minimum, then each column\'s minimum, and looks for $n$ zeros with no two in the same row or column. If it finds them, those cells are an optimal assignment.',
    'If not, it covers all zeros with the fewest possible lines (König\'s theorem says that number equals the largest zero matching). It subtracts the smallest uncovered value from every uncovered cell and adds it to cells covered twice. That creates a new zero without destroying the matching, and the loop repeats. Careful implementations run in $O(n^3)$, against $n!$ for trying every assignment.',
  ],
  formulas: [
    { label: 'Problem', tex: '\\min_{\\sigma \\in S_n} \\sum_{i=1}^{n} C_{i,\\sigma(i)}' },
    { label: 'Reductions keep the optimum', tex: 'C\'_{ij} = C_{ij} - u_i - v_j \\;\\Rightarrow\\; \\sum_i C\'_{i\\sigma(i)} = \\sum_i C_{i\\sigma(i)} - \\sum_i u_i - \\sum_j v_j' },
    { label: 'König\'s theorem', tex: '\\min \\#\\text{lines covering all zeros} = \\max \\#\\text{independent zeros}' },
  ],
  python: `
def hungarian(cost):
    n = len(cost)
    c = [row[:] for row in cost]
    for row in c:
        m = min(row)
        for j in range(n):
            row[j] -= m                                       #@rows
    for j in range(n):
        m = min(c[i][j] for i in range(n))
        for i in range(n):
            c[i][j] -= m                                      #@cols
    while True:
        col_of = zero_matching(c)
        if len(col_of) == n:
            return sum(cost[i][j] for i, j in col_of.items())   #@done
        rows, cols = min_cover(c, col_of)                     #@cover
        m = min(c[i][j] for i in range(n) for j in range(n)
                if i not in rows and j not in cols)
        for i in range(n):
            for j in range(n):
                if i not in rows and j not in cols:
                    c[i][j] -= m                              #@adjust
                elif i in rows and j in cols:
                    c[i][j] += m

def zero_matching(c):
    n, col_of, row_of = len(c), {}, {}
    def try_row(i, seen):
        for j in range(n):
            if c[i][j] == 0 and j not in seen:
                seen.add(j)
                if j not in row_of or try_row(row_of[j], seen):
                    col_of[i], row_of[j] = j, i
                    return True
        return False
    for i in range(n):
        try_row(i, set())
    return col_of

def min_cover(c, col_of):
    n = len(c)
    row_of = {j: i for i, j in col_of.items()}
    marked_rows = {i for i in range(n) if i not in col_of}
    marked_cols, stack = set(), list(marked_rows)
    while stack:
        i = stack.pop()
        for j in range(n):
            if c[i][j] == 0 and j not in marked_cols:
                marked_cols.add(j)
                if j in row_of and row_of[j] not in marked_rows:
                    marked_rows.add(row_of[j])
                    stack.append(row_of[j])
    return set(range(n)) - marked_rows, marked_cols
`,
  input: {
    fields: [{ key: 'n', label: 'Size n (3–5)', type: 'number', min: 3, max: 5 }],
    initial: { n: 4, cost: HUNGARIAN_DEFAULT },
    generate: () => {
      const n = rand(3, 5);
      return { n, cost: range(n).map(() => randInts(n, 1, 9)) };
    },
  },
  run({ n, cost }) {
    const t = createTrace();
    if (!cost || cost.length !== n) cost = range(n).map(() => randInts(n, 1, 9));
    const c = cost.map((r) => [...r]);
    const labels = range(n).map((i) => `worker ${i + 1}`);
    const cols = range(n).map((j) => `job ${j + 1}`);
    const view = (st, note, line, vars) => t.step({ views: [grid(c, { rowLabels: labels, colLabels: cols, states: { ...Object.fromEntries(c.flatMap((r, i) => r.map((v, j) => [cell(i, j), v === 0 ? 'done' : undefined]))), ...st } })], note, line, vars });
    view({}, 'The cost of giving each job to each worker.', 'rows', {});
    c.forEach((r, i) => {
      const m = Math.min(...r);
      for (let j = 0; j < n; j++) r[j] -= m;
      view(Object.fromEntries(range(n).map((j) => [cell(i, j), 'range'])), `Subtract ${m}, the minimum of row ${i + 1}.`, 'rows', { row: i + 1, subtracted: m });
    });
    for (let j = 0; j < n; j++) {
      const m = Math.min(...c.map((r) => r[j]));
      if (!m) continue;
      for (let i = 0; i < n; i++) c[i][j] -= m;
      view(Object.fromEntries(range(n).map((i) => [cell(i, j), 'range'])), `Subtract ${m}, the minimum of column ${j + 1}.`, 'cols', { col: j + 1, subtracted: m });
    }
    for (let guard = 0; guard < 50; guard++) {
      const colOf = maxZeroMatching(c);
      const size = Object.keys(colOf).length;
      const matchSt = Object.fromEntries(Object.entries(colOf).map(([i, j]) => [cell(i, j), 'found']));
      if (size === n) {
        const total = Object.entries(colOf).reduce((s, [i, j]) => s + cost[i][j], 0);
        view(matchSt, `${n} independent zeros: assign ${Object.entries(colOf).map(([i, j]) => `worker ${Number(i) + 1} → job ${j + 1}`).join(', ')}. Original cost ${total}.`, 'done', { 'total cost': total });
        return t.finish();
      }
      const { rows, cols: cc } = minCover(c, colOf);
      const cover = {};
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (rows.has(i) || cc.has(j)) cover[cell(i, j)] = rows.has(i) && cc.has(j) ? 'pivot' : 'range';
      view({ ...cover, ...matchSt }, `Only ${size} independent zeros. Cover all zeros with ${rows.size + cc.size} lines.`, 'cover', { matched: size, lines: rows.size + cc.size });
      let m = Infinity;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!rows.has(i) && !cc.has(j)) m = Math.min(m, c[i][j]);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        if (!rows.has(i) && !cc.has(j)) c[i][j] -= m;
        else if (rows.has(i) && cc.has(j)) c[i][j] += m;
      }
      view(cover, `Smallest uncovered value is ${m}: subtract it from uncovered cells and add it where two lines cross.`, 'adjust', { adjusted: m });
    }
    return t.finish();
  },
};

const randomCities = (n) => range(n).map(() => [rand(6, 94), rand(6, 58)]);
const CITY = 'ABCDEFGHIJ';

export const heldKarp = {
  id: 'held-karp',
  name: 'Travelling salesman (Held–Karp)',
  category: 'Dynamic programming',
  cls: 'exp',
  summary: 'Dynamic programming over subsets: the cheapest path that visits exactly a set S and ends at city k.',
  complexity: { best: '\\Theta(n^2 2^n)', average: '\\Theta(n^2 2^n)', worst: '\\Theta(n^2 2^n)', space: 'O(n 2^n)' },
  description: [
    'Brute force tries all $(n-1)!$ tours. Held–Karp notices that the best way to finish a tour depends only on which cities are already visited and where you are now, not on their order. So it tabulates $C(S, k)$: the cheapest path that starts at city A, visits exactly the set $S$, and ends at $k \\in S$.',
    'There are $2^{n-1}$ subsets and $n$ end cities, and each entry takes $O(n)$, giving $O(n^2 2^n)$. That is still exponential, but for 20 cities it is about 400 million steps instead of $10^{17}$. Compare this page with brute-force TSP to see the difference.',
  ],
  formulas: [
    { label: 'Base case', tex: 'C(\\{k\\}, k) = d(0, k)' },
    { label: 'Recurrence', tex: 'C(S, k) = \\min_{m \\in S \\setminus \\{k\\}} \\Big( C\\big(S \\setminus \\{k\\}, m\\big) + d(m, k) \\Big)' },
    { label: 'Answer', tex: '\\text{OPT} = \\min_{k} \\Big( C(\\{1, \\dots, n-1\\}, k) + d(k, 0) \\Big)' },
  ],
  python: `
from itertools import combinations
import math

def held_karp(points):
    n = len(points)
    d = [[math.dist(p, q) for q in points] for p in points]
    C = {(1 << k, k): d[0][k] for k in range(1, n)}                    #@base
    for size in range(2, n):
        for subset in combinations(range(1, n), size):
            mask = sum(1 << k for k in subset)
            for k in subset:
                prev = mask & ~(1 << k)
                C[(mask, k)] = min(C[(prev, m)] + d[m][k]              #@relax
                                   for m in subset if m != k)
    full = (1 << n) - 2
    return min(C[(full, k)] + d[k][0] for k in range(1, n))            #@close
`,
  input: {
    fields: [{ key: 'n', label: 'Cities (4–7)', type: 'number', min: 4, max: 7 }],
    initial: { n: 5 },
    generate: () => {
      const n = rand(4, 6);
      return { n, cities: randomCities(n) };
    },
  },
  run({ n, cities }) {
    const t = createTrace(5000);
    if (!cities || cities.length !== n) cities = seededPoints(n);
    const pts = cities.map(([x, y]) => ({ x, y }));
    const labels = Object.fromEntries(pts.map((_, i) => [i, CITY[i]]));
    const d = (a, b) => Math.hypot(cities[a][0] - cities[b][0], cities[a][1] - cities[b][1]);
    const C = new Map();
    const P = new Map();
    const key = (mask, k) => mask * 16 + k;
    const masks = [];
    for (let size = 1; size < n; size++) {
      const rec = (start, chosen) => {
        if (chosen.length === size) return masks.push(chosen.reduce((m, k) => m | (1 << k), 0));
        for (let k = start; k < n; k++) rec(k + 1, [...chosen, k]);
      };
      rec(1, []);
    }
    const name = (mask) => `{${range(n).filter((k) => mask & (1 << k)).map((k) => CITY[k]).join('')}}`;
    const table = () => masks.map((mask) => range(n - 1).map((k) => k + 1).map((k) => (mask & (1 << k) && C.has(key(mask, k)) ? C.get(key(mask, k)).toFixed(0) : mask & (1 << k) ? null : '')));
    const view = (mask, k, from, note, line) => {
      const ri = masks.indexOf(mask);
      const st = ri >= 0 && k ? { [cell(ri, k - 1)]: 'swap' } : {};
      if (from != null) st[cell(masks.indexOf(mask & ~(1 << k)), from - 1)] = 'compare';
      const states = { 0: 'pivot' };
      if (mask) range(n).forEach((c) => mask & (1 << c) && (states[c] = 'done'));
      if (k) states[k] = 'active';
      const segs = [];
      if (k) {
        let m = mask;
        let cur = k;
        while (cur) {
          const prev = P.get(key(m, cur));
          segs.push({ a: pts[prev ?? 0], b: pts[cur], s: 'found' });
          m &= ~(1 << cur);
          cur = prev ?? 0;
        }
      }
      t.step({ views: [plane({ points: pts, labels, states, segments: segs }), grid(table(), { title: 'C(S, k): cheapest path from A through S ending at k', rowLabels: masks.map(name), colLabels: range(n - 1).map((k) => k + 1).map((k) => CITY[k]), states: st, cellSize: 'sm' })], layout: 'row', note, line, vars: { entries: C.size } });
    };
    for (const mask of masks) {
      for (let k = 1; k < n; k++) {
        if (!(mask & (1 << k))) continue;
        const prev = mask & ~(1 << k);
        if (!prev) {
          C.set(key(mask, k), d(0, k));
          P.set(key(mask, k), 0);
          view(mask, k, null, `Base: A → ${CITY[k]} costs ${d(0, k).toFixed(1)}.`, 'base');
          continue;
        }
        let best = Infinity;
        let arg = null;
        for (let m = 1; m < n; m++) {
          if (!(prev & (1 << m))) continue;
          const v = C.get(key(prev, m)) + d(m, k);
          if (v < best) {
            best = v;
            arg = m;
          }
        }
        C.set(key(mask, k), best);
        P.set(key(mask, k), arg);
        view(mask, k, arg, `Cheapest way to visit ${name(mask)} and end at ${CITY[k]}: come from ${CITY[arg]}, total ${best.toFixed(1)}.`, 'relax');
      }
    }
    const full = (1 << n) - 2;
    let best = Infinity;
    let last = 1;
    for (let k = 1; k < n; k++) {
      const v = C.get(key(full, k)) + d(k, 0);
      if (v < best) {
        best = v;
        last = k;
      }
    }
    const segs = [{ a: pts[last], b: pts[0], s: 'found' }];
    let m = full;
    let cur = last;
    while (cur) {
      const prev = P.get(key(m, cur));
      segs.push({ a: pts[prev], b: pts[cur], s: 'found' });
      m &= ~(1 << cur);
      cur = prev;
    }
    t.step({ views: [plane({ points: pts, labels, states: { 0: 'pivot' }, segments: segs }), grid(table(), { title: 'C(S, k)', rowLabels: masks.map(name), colLabels: range(n - 1).map((k) => k + 1).map((k) => CITY[k]), cellSize: 'sm' })], layout: 'row', note: `Close the tour back to A: shortest length ${best.toFixed(1)}, using ${C.size} table entries instead of ${range(n - 1).reduce((p, k) => p * (k + 1), 1)} tours.`, line: 'close', vars: { best: best.toFixed(1) } });
    return t.finish();
  },
};
