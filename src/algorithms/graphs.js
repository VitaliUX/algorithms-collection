import { createTrace, grid, graph, range } from '../lib/trace.js';
import { rand, fmt } from './util.js';

const cell = (r, c) => `${r},${c}`;
const ek = (u, v) => `${u}-${v}`;

// Undirected weighted sample graph.
const G1_NODES = [
  ['A', 8, 32], ['B', 30, 10], ['C', 30, 54], ['D', 52, 32], ['E', 74, 10], ['F', 74, 54], ['G', 94, 32],
].map(([id, x, y]) => ({ id, label: id, x, y }));
export const G1_EDGES = [
  ['A', 'B', 4], ['A', 'C', 3], ['B', 'C', 1], ['B', 'D', 2], ['C', 'D', 4], ['B', 'E', 6],
  ['D', 'E', 3], ['D', 'F', 5], ['C', 'F', 7], ['E', 'G', 2], ['F', 'G', 4], ['E', 'F', 1],
];

export const sampleGraph = (weights) => ({
  nodes: G1_NODES,
  edges: G1_EDGES.map(([u, v, w], i) => ({ u, v, w: weights?.[i] ?? w })),
  box: [102, 64],
});
export const adjacency = (g) => {
  const adj = Object.fromEntries(g.nodes.map((n) => [n.id, []]));
  g.edges.forEach(({ u, v, w }) => {
    adj[u].push({ v, w });
    if (!g.directed) adj[v].push({ v: u, w });
  });
  Object.values(adj).forEach((l) => l.sort((a, b) => a.v.localeCompare(b.v)));
  return adj;
};

const startField = (ids) => ({ key: 'start', label: 'Start node', type: 'select', options: ids.map((v) => ({ value: v, label: v })) });
const weightedInput = {
  fields: [startField(G1_NODES.map((n) => n.id))],
  initial: { start: 'A' },
  generate: () => ({ start: 'A', weights: G1_EDGES.map(() => rand(1, 9)) }),
};

const listRow = (items, title, states = {}) => grid([items.length ? items : [null]], { title, states });

export const bfs = {
  id: 'breadth-first-search',
  name: 'Breadth-first search',
  category: 'Graphs',
  cls: 'linear',
  summary: 'Explores a graph level by level with a queue, giving shortest paths in edge count.',
  complexity: { best: '\\Theta(V + E)', average: '\\Theta(V + E)', worst: '\\Theta(V + E)', space: 'O(V)' },
  description: [
    'BFS visits the start node, then all nodes one edge away, then all nodes two edges away, and so on. A FIFO queue enforces that order: a node discovered at distance $d$ is only processed after every node at distance $d - 1$.',
    'Each node is enqueued once and each edge examined at most twice, so the cost is linear in the size of the graph. The discovery distances are shortest-path lengths in an unweighted graph. BFS also finds connected components and checks bipartiteness.',
  ],
  formulas: [
    { label: 'Distance labels', tex: 'd(s) = 0,\\qquad d(v) = d(u) + 1 \\text{ when } v \\text{ is first seen from } u' },
    { label: 'Shortest paths', tex: 'd(v) = \\delta(s, v) = \\min_{\\text{paths } s \\leadsto v} |\\text{edges}|' },
    { label: 'Work', tex: 'T = \\sum_{v \\in V} \\big(1 + \\deg(v)\\big) = V + 2E' },
  ],
  python: `
from collections import deque

def bfs(graph, start):
    dist = {start: 0}
    queue = deque([start])
    while queue:
        u = queue.popleft()               #@pop
        for v in graph[u]:                #@edge
            if v not in dist:
                dist[v] = dist[u] + 1     #@discover
                queue.append(v)
    return dist                           #@done
`,
  input: weightedInput,
  run({ start, graph: custom }) {
    const t = createTrace();
    const g = custom || sampleGraph();
    if (custom) start = g.nodes[0].id;
    const adj = adjacency(g);
    const dist = { [start]: 0 };
    const queue = [start];
    const tree = {};
    const ns = {};
    const snap = (extra, eS, note, line, vars) =>
      t.step({ views: [graph(g, { nodeStates: { ...ns, ...extra }, edgeStates: { ...tree, ...eS }, badges: Object.fromEntries(Object.entries(dist).map(([k, v]) => [k, `d=${v}`])), hideWeights: true }), listRow(queue, 'Queue (front first)')], note, line, vars });
    ns[start] = 'frontier';
    snap({}, {}, `Start at ${start} with distance 0.`, 'pop', {});
    while (queue.length) {
      const u = queue.shift();
      ns[u] = 'active';
      snap({}, {}, `Dequeue ${u}.`, 'pop', { u });
      for (const { v } of adj[u]) {
        if (v in dist) {
          snap({ [v]: 'compare' }, { [ek(u, v)]: 'compare' }, `${v} was already discovered.`, 'edge', { u, v });
          continue;
        }
        dist[v] = dist[u] + 1;
        queue.push(v);
        ns[v] = 'frontier';
        tree[ek(u, v)] = 'path';
        snap({ [v]: 'swap' }, {}, `Discover ${v} at distance ${dist[v]}.`, 'discover', { u, v });
      }
      ns[u] = 'done';
    }
    snap({}, {}, 'Every reachable node has its shortest edge-count distance.', 'done', {});
    return t.finish();
  },
};

export const dfs = {
  id: 'depth-first-search',
  name: 'Depth-first search',
  category: 'Graphs',
  cls: 'linear',
  summary: 'Follows one path as deep as possible before backtracking.',
  complexity: { best: '\\Theta(V + E)', average: '\\Theta(V + E)', worst: '\\Theta(V + E)', space: 'O(V)' },
  description: [
    'DFS goes from the current node to an unvisited neighbour, then to one of its unvisited neighbours, and keeps going until it reaches a dead end. Only then does it backtrack to the most recent node with unexplored edges. The recursion stack, or an explicit stack, holds the current path.',
    'Recording discovery and finish times exposes the graph\'s structure. Back edges reveal cycles, reverse finish order is a topological sort, and Tarjan\'s and Kosaraju\'s strongly connected components algorithms are built on it.',
  ],
  formulas: [
    { label: 'Parenthesis theorem', tex: '[d(u), f(u)] \\text{ and } [d(v), f(v)] \\text{ are disjoint or nested}' },
    { label: 'Work', tex: 'T = \\Theta(V + E)' },
  ],
  python: `
def dfs(graph, u, seen=None, order=None):
    if seen is None:
        seen, order = set(), []
    seen.add(u)                           #@visit
    order.append(u)
    for v in graph[u]:                    #@edge
        if v not in seen:
            dfs(graph, v, seen, order)    #@recurse
    return order                          #@back
`,
  input: weightedInput,
  run({ start, graph: custom }) {
    const t = createTrace();
    const g = custom || sampleGraph();
    if (custom) start = g.nodes[0].id;
    const adj = adjacency(g);
    const seen = new Set();
    const order = [];
    const stack = [];
    const ns = {};
    const tree = {};
    const snap = (extra, eS, note, line, vars) =>
      t.step({ views: [graph(g, { nodeStates: { ...ns, ...extra }, edgeStates: { ...tree, ...eS }, badges: Object.fromEntries(order.map((v, i) => [v, `#${i + 1}`])), hideWeights: true }), listRow([...stack], 'Call stack (bottom first)'), listRow(order, 'Visit order')], note, line, vars });
    const visit = (u) => {
      seen.add(u);
      order.push(u);
      stack.push(u);
      ns[u] = 'active';
      snap({}, {}, `Visit ${u}.`, 'visit', { u });
      for (const { v } of adj[u]) {
        if (seen.has(v)) {
          snap({ [v]: 'compare' }, { [ek(u, v)]: 'compare' }, `${v} is already visited.`, 'edge', { u, v });
          continue;
        }
        tree[ek(u, v)] = 'path';
        ns[u] = 'frontier';
        snap({ [v]: 'swap' }, {}, `Go deeper from ${u} to ${v}.`, 'recurse', { u, v });
        visit(v);
        ns[u] = 'active';
      }
      stack.pop();
      ns[u] = 'done';
      snap({}, {}, `${u} has no unvisited neighbours: backtrack.`, 'back', { u });
    };
    visit(start);
    return t.finish();
  },
};

export const DAG = {
  nodes: [
    ['A', 8, 14], ['B', 8, 50], ['C', 32, 32], ['D', 56, 12], ['E', 56, 52], ['F', 78, 32], ['G', 95, 12], ['H', 95, 52],
  ].map(([id, x, y]) => ({ id, label: id, x, y })),
  edges: [['A', 'C'], ['B', 'C'], ['A', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'F'], ['E', 'F'], ['F', 'G'], ['D', 'G'], ['F', 'H'], ['E', 'H']].map(([u, v]) => ({ u, v })),
  directed: true,
  box: [102, 64],
};

export const topoSort = {
  id: 'topological-sort',
  name: 'Topological sort (Kahn)',
  category: 'Graphs',
  cls: 'linear',
  summary: 'Orders the nodes of a DAG so every edge points forward, by repeatedly removing nodes with no incoming edges.',
  complexity: { best: '\\Theta(V + E)', average: '\\Theta(V + E)', worst: '\\Theta(V + E)', space: 'O(V)' },
  description: [
    'Count each node\'s incoming edges. Any node with in-degree zero has no remaining prerequisites, so it can come next. Output it and decrement the in-degree of its successors. Successors that drop to zero join the queue.',
    'If the queue empties before every node is output, the remaining nodes form a cycle and no topological order exists. Build systems, course schedules, spreadsheet recalculation and package managers all work this way.',
  ],
  formulas: [
    { label: 'A topological order', tex: '\\pi : V \\to \\{1..|V|\\} \\text{ with } (u, v) \\in E \\Rightarrow \\pi(u) < \\pi(v)' },
    { label: 'In-degree', tex: '\\deg^-(v) = |\\{u : (u, v) \\in E\\}|' },
    { label: 'Exists iff', tex: 'G \\text{ is acyclic}' },
  ],
  python: `
from collections import deque

def topo_sort(graph):
    indeg = {u: 0 for u in graph}
    for u in graph:
        for v in graph[u]:
            indeg[v] += 1                         #@indeg
    queue = deque(u for u in graph if indeg[u] == 0)   #@seed
    order = []
    while queue:
        u = queue.popleft()
        order.append(u)                           #@emit
        for v in graph[u]:
            indeg[v] -= 1                         #@dec
            if indeg[v] == 0:
                queue.append(v)                   #@ready
    return order if len(order) == len(graph) else None   #@done
`,
  input: { fields: [], initial: {} },
  run({ graph: custom } = {}) {
    const t = createTrace();
    const g = custom || DAG;
    const adj = adjacency(g);
    const indeg = Object.fromEntries(g.nodes.map((n) => [n.id, 0]));
    g.edges.forEach(({ v }) => indeg[v]++);
    const ns = {};
    const es = {};
    const queue = [];
    const order = [];
    const snap = (extra, eS, note, line) =>
      t.step({ views: [graph(g, { nodeStates: { ...ns, ...extra }, edgeStates: { ...es, ...eS }, badges: Object.fromEntries(Object.entries(indeg).filter(([k]) => !order.includes(k)).map(([k, v]) => [k, `in ${v}`])) }), listRow(queue, 'Ready queue'), listRow(order, 'Order')], note, line, vars: { output: order.length } });
    snap({}, {}, 'Count incoming edges for every node.', 'indeg');
    g.nodes.forEach((n) => {
      if (indeg[n.id] === 0) {
        queue.push(n.id);
        ns[n.id] = 'frontier';
      }
    });
    snap({}, {}, `Nodes with no prerequisites: ${queue.join(', ')}.`, 'seed');
    while (queue.length) {
      const u = queue.shift();
      order.push(u);
      ns[u] = 'done';
      snap({ [u]: 'active' }, {}, `Output ${u}.`, 'emit');
      for (const { v } of adj[u]) {
        indeg[v]--;
        es[ek(u, v)] = 'dim';
        if (indeg[v] === 0) {
          queue.push(v);
          ns[v] = 'frontier';
          snap({ [u]: 'active', [v]: 'found' }, { [ek(u, v)]: 'compare' }, `${v} has no remaining prerequisites.`, 'ready');
        } else snap({ [u]: 'active', [v]: 'compare' }, { [ek(u, v)]: 'compare' }, `Remove edge ${u} → ${v}; ${v} still waits on ${indeg[v]}.`, 'dec');
      }
    }
    snap({}, {}, `Topological order: ${order.join(' → ')}.`, 'done');
    return t.finish();
  },
};

export const dijkstra = {
  id: 'dijkstra',
  name: 'Dijkstra\'s shortest paths',
  category: 'Graphs',
  cls: 'nlogn',
  summary: 'Settles nodes in order of distance using a priority queue. Edge weights must be non-negative.',
  complexity: { best: 'O((V + E) \\log V)', average: 'O((V + E) \\log V)', worst: '\\Theta((V + E) \\log V)', space: 'O(V)' },
  description: [
    'Dijkstra\'s algorithm keeps a tentative distance for every node and a min-priority queue keyed on it. Repeatedly pop the closest unsettled node $u$. Its distance is now final, because any other route would have to pass through a node that is at least as far. Then relax each outgoing edge $(u, v)$.',
    'With a binary heap every relaxation may push one entry, which gives $O((V + E) \\log V)$. Stale entries are skipped when popped. Negative edges break the "popped means final" argument; use Bellman–Ford for those.',
  ],
  formulas: [
    { label: 'Relaxation', tex: '\\text{if } d(u) + w(u, v) < d(v):\\quad d(v) \\leftarrow d(u) + w(u, v)' },
    { label: 'Invariant when $u$ is popped', tex: 'd(u) = \\delta(s, u) = \\min_{\\text{paths } s \\leadsto u} \\sum_{e} w(e)' },
    { label: 'With a Fibonacci heap', tex: 'T = O(E + V \\log V)' },
  ],
  python: `
import heapq

def dijkstra(graph, src):
    dist = {u: float('inf') for u in graph}
    dist[src] = 0
    heap = [(0, src)]
    while heap:
        d, u = heapq.heappop(heap)                #@pop
        if d > dist[u]:
            continue                              #@stale
        for v, w in graph[u]:                     #@edge
            if d + w < dist[v]:
                dist[v] = d + w                   #@relax
                heapq.heappush(heap, (dist[v], v))
    return dist                                   #@done
`,
  input: weightedInput,
  run({ start, weights, graph: custom }) {
    const t = createTrace();
    const g = custom || sampleGraph(weights);
    if (custom) start = g.nodes[0].id;
    const adj = adjacency(g);
    const dist = Object.fromEntries(g.nodes.map((n) => [n.id, Infinity]));
    const parent = {};
    dist[start] = 0;
    let heap = [[0, start]];
    const settled = new Set();
    const ns = {};
    const treeEdges = () => Object.fromEntries(Object.entries(parent).map(([v, u]) => [ek(u, v), 'path']));
    const snap = (extra, eS, note, line, vars) =>
      t.step({ views: [graph(g, { nodeStates: { ...ns, ...extra }, edgeStates: { ...treeEdges(), ...eS }, badges: Object.fromEntries(Object.entries(dist).map(([k, v]) => [k, fmt(v)])) }), listRow(heap.map(([d, v]) => `${v}:${d}`), 'Priority queue (node:distance)')], note, line, vars });
    snap({ [start]: 'frontier' }, {}, `Distance to ${start} is 0; everything else starts at ∞.`, 'pop', {});
    while (heap.length) {
      heap.sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]));
      const [d, u] = heap.shift();
      if (d > dist[u]) {
        snap({ [u]: 'dim' }, {}, `Skip the stale entry ${u}:${d}.`, 'stale', { u, d });
        continue;
      }
      settled.add(u);
      ns[u] = 'active';
      snap({}, {}, `Pop ${u} at distance ${d}: it is now settled.`, 'pop', { u, d });
      for (const { v, w } of adj[u]) {
        if (settled.has(v)) continue;
        const nd = d + w;
        if (nd < dist[v]) {
          dist[v] = nd;
          parent[v] = u;
          heap.push([nd, v]);
          ns[v] = 'frontier';
          snap({ [v]: 'swap' }, { [ek(u, v)]: 'swap' }, `Relax ${u} → ${v}: ${d} + ${w} = ${nd}.`, 'relax', { u, v, w });
        } else snap({ [v]: 'compare' }, { [ek(u, v)]: 'compare' }, `${u} → ${v} gives ${nd}, no better than ${fmt(dist[v])}.`, 'edge', { u, v, w });
      }
      ns[u] = 'done';
    }
    snap({}, {}, 'All shortest distances are final.', 'done', {});
    return t.finish();
  },
};

export const prim = {
  id: 'prim-mst',
  name: 'Prim\'s minimum spanning tree',
  category: 'Graphs',
  cls: 'nlogn',
  summary: 'Grows a single tree by always adding the cheapest edge that leaves it.',
  complexity: { best: 'O(E \\log V)', average: 'O(E \\log V)', worst: '\\Theta(E \\log V)', space: 'O(E)' },
  description: [
    'Prim\'s algorithm starts with one node and a heap of the edges leaving it. It repeatedly pops the cheapest edge. If that edge leads to a node outside the tree, the node and edge are added and the node\'s outgoing edges are pushed.',
    'Correctness follows from the cut property: for any split of the nodes into two sides, the lightest edge crossing the split belongs to some minimum spanning tree. Prim\'s "tree vs. rest" split applies it at every step.',
  ],
  formulas: [
    { label: 'Minimum spanning tree', tex: 'T^* = \\arg\\min_{T \\text{ spanning tree}} \\sum_{e \\in T} w(e)' },
    { label: 'Cut property', tex: 'e = \\arg\\min_{(u,v):\\, u \\in S,\\, v \\notin S} w(u, v) \\;\\Rightarrow\\; e \\in \\text{some MST}' },
  ],
  python: `
import heapq

def prim(graph, start):
    seen = {start}
    heap = [(w, start, v) for v, w in graph[start]]
    heapq.heapify(heap)
    tree = []
    while heap and len(seen) < len(graph):
        w, u, v = heapq.heappop(heap)             #@pop
        if v in seen:
            continue                              #@skip
        seen.add(v)
        tree.append((u, v, w))                    #@add
        for x, wx in graph[v]:
            if x not in seen:
                heapq.heappush(heap, (wx, v, x))  #@push
    return tree                                   #@done
`,
  input: weightedInput,
  run({ start, weights, graph: custom }) {
    const t = createTrace();
    const g = custom || sampleGraph(weights);
    if (custom) start = g.nodes[0].id;
    const adj = adjacency(g);
    const seen = new Set([start]);
    let heap = adj[start].map(({ v, w }) => [w, start, v]);
    const tree = {};
    let total = 0;
    const ns = { [start]: 'done' };
    const snap = (extra, eS, note, line) =>
      t.step({ views: [graph(g, { nodeStates: { ...ns, ...extra }, edgeStates: { ...tree, ...eS } }), listRow(heap.map(([w, u, v]) => `${u}${v}:${w}`), 'Candidate edges (edge:weight)')], note, line, vars: { 'tree weight': total, nodes: seen.size } });
    snap({}, {}, `Start the tree at ${start}.`, 'push');
    while (heap.length && seen.size < g.nodes.length) {
      heap.sort((a, b) => a[0] - b[0] || (a[1] + a[2]).localeCompare(b[1] + b[2]));
      const [w, u, v] = heap.shift();
      if (seen.has(v)) {
        snap({ [v]: 'compare' }, { [ek(u, v)]: 'dim' }, `${u}–${v} would close a cycle: skip.`, 'skip');
        continue;
      }
      seen.add(v);
      tree[ek(u, v)] = 'path';
      total += w;
      ns[v] = 'done';
      snap({ [v]: 'swap' }, { [ek(u, v)]: 'swap' }, `Add the cheapest crossing edge ${u}–${v} (${w}).`, 'add');
      adj[v].forEach(({ v: x, w: wx }) => {
        if (!seen.has(x)) heap.push([wx, v, x]);
      });
      snap({ [v]: 'active' }, {}, `Push the edges leaving ${v}.`, 'push');
    }
    snap({}, {}, `Minimum spanning tree weight: ${total}.`, 'done');
    return t.finish();
  },
};

export const kruskal = {
  id: 'kruskal-mst',
  name: 'Kruskal\'s minimum spanning tree',
  category: 'Graphs',
  cls: 'nlogn',
  summary: 'Adds edges from lightest to heaviest, skipping any edge that would form a cycle.',
  complexity: { best: '\\Theta(E \\log E)', average: '\\Theta(E \\log E)', worst: '\\Theta(E \\log E)', space: 'O(V)' },
  description: [
    'Kruskal\'s algorithm sorts all edges by weight and scans them in order. An edge joining two different components is safe to add. An edge inside one component would close a cycle and is skipped. A union-find structure answers "same component?" in near-constant time.',
    'Sorting dominates the running time. Node colours in the animation show the components merging, and the forest becomes a single spanning tree after $V - 1$ additions.',
  ],
  formulas: [
    { label: 'Cycle property', tex: 'e = \\arg\\max_{e \\in C} w(e) \\text{ on a cycle } C \\;\\Rightarrow\\; e \\notin \\text{the unique MST (distinct weights)}' },
    { label: 'Work', tex: 'T = O(E \\log E) + O\\big(E\\, \\alpha(V)\\big) = O(E \\log V)' },
  ],
  python: `
def kruskal(nodes, edges):
    parent = {u: u for u in nodes}
    def find(u):
        while parent[u] != u:
            parent[u] = parent[parent[u]]
            u = parent[u]
        return u
    tree = []
    for w, u, v in sorted(edges):                 #@edge
        ru, rv = find(u), find(v)
        if ru != rv:                              #@check
            parent[ru] = rv                       #@union
            tree.append((u, v, w))
    return tree                                   #@done
`,
  input: { fields: [], initial: {}, generate: () => ({ weights: G1_EDGES.map(() => rand(1, 9)) }) },
  run({ weights, graph: custom }) {
    const t = createTrace();
    const g = custom || sampleGraph(weights);
    const parent = Object.fromEntries(g.nodes.map((n) => [n.id, n.id]));
    const find = (u) => {
      while (parent[u] !== u) {
        parent[u] = parent[parent[u]];
        u = parent[u];
      }
      return u;
    };
    const sorted = [...g.edges].sort((a, b) => a.w - b.w || (a.u + a.v).localeCompare(b.u + b.v));
    const tree = {};
    let total = 0;
    const roots = g.nodes.map((n) => n.id);
    const TOKENS = ['k0', 'k1', 'k2', 'k3', 'k4', 'k6', 'k7'];
    const colours = () => Object.fromEntries(g.nodes.map((n) => [n.id, TOKENS[roots.indexOf(find(n.id)) % TOKENS.length]]));
    const snap = (i, eS, note, line) =>
      t.step({ views: [graph(g, { nodeStates: colours(), edgeStates: { ...tree, ...eS } }), listRow(sorted.map((e) => `${e.u}${e.v}:${e.w}`), 'Edges by weight', { [cell(0, i)]: 'compare', ...Object.fromEntries(range(Math.max(0, i)).map((k) => [cell(0, k), 'dim'])) })], note, line, vars: { 'tree weight': total } });
    snap(-1, {}, 'Every node starts as its own component (colour).', 'edge');
    sorted.forEach((e, i) => {
      const ru = find(e.u);
      const rv = find(e.v);
      if (ru !== rv) {
        parent[ru] = rv;
        tree[ek(e.u, e.v)] = 'path';
        total += e.w;
        snap(i, { [ek(e.u, e.v)]: 'swap' }, `${e.u}–${e.v} (${e.w}) joins two components: add it.`, 'union');
      } else snap(i, { [ek(e.u, e.v)]: 'bad' }, `${e.u} and ${e.v} are already connected: skip.`, 'check');
    });
    snap(sorted.length, {}, `Minimum spanning tree weight: ${total}.`, 'done');
    return t.finish();
  },
};

export const MAZE = [
  '................',
  '..####......#...',
  '.....#..###.#...',
  '.S...#....#.#...',
  '.....#....#.#.G.',
  '..####....#.#...',
  '..........#.....',
  '.######...####..',
  '................',
  '..........#.....',
];

const parseMaze = (rows) => {
  let s;
  let g;
  const walls = rows.map((row, r) =>
    row.split('').map((ch, c) => {
      if (ch === 'S') s = [r, c];
      if (ch === 'G') g = [r, c];
      return ch === '#';
    }),
  );
  return { walls, start: s, goal: g };
};

const randomMaze = () => {
  const R = 10;
  const C = 16;
  const rows = range(R).map(() => range(C).map(() => (Math.random() < 0.28 ? '#' : '.')));
  const s = [rand(0, R - 1), rand(0, 3)];
  const g = [rand(0, R - 1), rand(C - 4, C - 1)];
  rows[s[0]][s[1]] = 'S';
  rows[g[0]][g[1]] = 'G';
  return rows.map((r) => r.join(''));
};

export const aStar = {
  id: 'a-star',
  name: 'A* search',
  category: 'Graphs',
  cls: 'nlogn',
  summary: 'Dijkstra steered towards the goal by a heuristic estimate of the remaining distance.',
  complexity: { best: 'O(d)', average: 'O(E \\log V)', worst: '\\Theta(E \\log V)', space: 'O(V)' },
  description: [
    'A* orders its priority queue by $f(n) = g(n) + h(n)$: the known cost from the start plus an estimate of the cost still to go. On this 4-connected grid $h$ is the Manhattan distance to the goal. It never overestimates, so the first time the goal is popped its path is optimal.',
    'With $h = 0$ A* is exactly Dijkstra\'s algorithm. The better the heuristic, the fewer nodes it expands. The animation shows the closed set fanning out towards the goal rather than in every direction. Its worst case is the same as Dijkstra\'s.',
  ],
  formulas: [
    { label: 'Priority', tex: 'f(n) = g(n) + h(n)' },
    { label: 'Admissible and consistent heuristic', tex: 'h(n) \\le h^*(n),\\qquad h(n) \\le w(n, n\') + h(n\')' },
    { label: 'Manhattan distance', tex: 'h(r, c) = |r - r_g| + |c - c_g|' },
  ],
  python: `
import heapq

def a_star(walls, start, goal):
    def h(p):
        return abs(p[0] - goal[0]) + abs(p[1] - goal[1])
    g, parent = {start: 0}, {start: None}
    heap, closed = [(h(start), start)], set()
    while heap:
        _, cur = heapq.heappop(heap)                       #@pop
        if cur == goal:
            break                                          #@goal
        if cur in closed:
            continue
        closed.add(cur)
        r, c = cur
        for nb in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if not (0 <= nb[0] < len(walls) and 0 <= nb[1] < len(walls[0])):
                continue
            if walls[nb[0]][nb[1]]:
                continue
            if g[cur] + 1 < g.get(nb, float('inf')):
                g[nb] = g[cur] + 1                         #@relax
                parent[nb] = cur
                heapq.heappush(heap, (g[nb] + h(nb), nb))
    path, node = [], goal
    while node in parent and node is not None:             #@path
        path.append(node)
        node = parent[node]
    return path[::-1]
`,
  input: { fields: [], initial: { maze: MAZE }, generate: () => ({ maze: randomMaze() }) },
  run({ maze }) {
    const t = createTrace();
    const { walls, start, goal } = parseMaze(maze || MAZE);
    const R = walls.length;
    const C = walls[0].length;
    const key = (p) => `${p[0]},${p[1]}`;
    const h = (p) => Math.abs(p[0] - goal[0]) + Math.abs(p[1] - goal[1]);
    const g = { [key(start)]: 0 };
    const parent = { [key(start)]: null };
    let heap = [[h(start), h(start), start]];
    const closed = new Set();
    const openSet = new Set([key(start)]);
    const rows = walls.map((row) => row.map(() => ''));
    rows[start[0]][start[1]] = 'S';
    rows[goal[0]][goal[1]] = 'G';
    const states = (cur, path = []) => {
      const s = {};
      walls.forEach((row, r) => row.forEach((w, c) => w && (s[`${r},${c}`] = 'wall')));
      openSet.forEach((k) => (s[k] = 'frontier'));
      closed.forEach((k) => (s[k] = 'visited'));
      path.forEach((k) => (s[k] = 'path'));
      if (cur) s[key(cur)] = 'active';
      s[key(start)] = 'found';
      s[key(goal)] = 'found';
      return s;
    };
    const snap = (cur, note, line, vars, path) => t.step({ views: [grid(rows, { states: states(cur, path), cellSize: 'sm' })], note, line, vars });
    snap(null, 'Open set: the start. Priority f = g + h.', 'pop', { 'h(start)': h(start) });
    let found = false;
    while (heap.length) {
      heap.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const [f, , cur] = heap.shift();
      const k = key(cur);
      if (k === key(goal)) {
        found = true;
        snap(cur, `The goal is popped with f = ${f}: the path is optimal.`, 'goal', { f });
        break;
      }
      if (closed.has(k)) continue;
      closed.add(k);
      openSet.delete(k);
      const [r, c] = cur;
      for (const nb of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) {
        if (nb[0] < 0 || nb[0] >= R || nb[1] < 0 || nb[1] >= C || walls[nb[0]][nb[1]]) continue;
        const nk = key(nb);
        const ng = g[k] + 1;
        if (ng < (g[nk] ?? Infinity)) {
          g[nk] = ng;
          parent[nk] = k;
          heap.push([ng + h(nb), h(nb), nb]);
          if (!closed.has(nk)) openSet.add(nk);
        }
      }
      snap(cur, `Expand (${r}, ${c}) with g = ${g[k]}, h = ${h(cur)}, f = ${g[k] + h(cur)}.`, 'relax', { g: g[k], h: h(cur), f: g[k] + h(cur), expanded: closed.size });
    }
    if (!found) {
      snap(null, 'The open set is empty: the goal cannot be reached.', 'path', { expanded: closed.size });
      return t.finish();
    }
    const path = [];
    for (let n = key(goal); n; n = parent[n]) path.push(n);
    snap(null, `Shortest path: ${path.length - 1} steps, after expanding ${closed.size} cells.`, 'path', { length: path.length - 1, expanded: closed.size }, path);
    return t.finish();
  },
};

export const BF = {
  nodes: [['s', 8, 32], ['t', 38, 8], ['y', 38, 56], ['x', 82, 8], ['z', 82, 56]].map(([id, x, y]) => ({ id, label: id, x, y })),
  edges: [
    ['s', 't', 6], ['s', 'y', 7], ['t', 'x', 5], ['t', 'y', 8], ['t', 'z', -4],
    ['x', 't', -2], ['y', 'x', -3], ['y', 'z', 9], ['z', 's', 2], ['z', 'x', 7],
  ].map(([u, v, w]) => ({ u, v, w })),
  directed: true,
  box: [92, 64],
};

export const bellmanFord = {
  id: 'bellman-ford',
  name: 'Bellman–Ford',
  category: 'Graphs',
  cls: 'quad',
  summary: 'Relaxes every edge V − 1 times. Handles negative weights and detects negative cycles.',
  complexity: { best: '\\Theta(E)', average: 'O(VE)', worst: '\\Theta(VE)', space: 'O(V)' },
  description: [
    'A shortest path uses at most $V - 1$ edges. After round $k$ of relaxing every edge, each node\'s distance is at least as good as the best path with at most $k$ edges. So $V - 1$ rounds are enough, and if a round changes nothing the algorithm can stop early.',
    'If an edge can still be relaxed after $V - 1$ rounds, there is a negative-weight cycle reachable from the source and shortest paths are undefined. Distance-vector routing protocols such as RIP are distributed Bellman–Ford.',
  ],
  formulas: [
    { label: 'After round $k$', tex: 'd_k(v) \\le \\min_{\\text{paths with} \\le k \\text{ edges}} w(s \\leadsto v)' },
    { label: 'Negative cycle test', tex: '\\exists\\, (u, v) \\in E : d(u) + w(u, v) < d(v) \\text{ after } V - 1 \\text{ rounds}' },
    { label: 'Work', tex: 'T = O(V \\cdot E)' },
  ],
  python: `
def bellman_ford(nodes, edges, src):
    dist = {u: float('inf') for u in nodes}
    dist[src] = 0
    for _ in range(len(nodes) - 1):              #@round
        changed = False
        for u, v, w in edges:                    #@edge
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w            #@relax
                changed = True
        if not changed:
            break                                #@early
    for u, v, w in edges:
        if dist[u] + w < dist[v]:                #@negcheck
            raise ValueError('negative cycle')
    return dist                                  #@done
`,
  input: { fields: [], initial: {} },
  run({ graph: custom } = {}) {
    const t = createTrace();
    const g = custom || BF;
    const src = g.nodes[0].id;
    const dist = Object.fromEntries(g.nodes.map((n) => [n.id, Infinity]));
    const parent = {};
    dist[src] = 0;
    const treeE = () => Object.fromEntries(Object.entries(parent).map(([v, u]) => [ek(u, v), 'path']));
    const snap = (ns, eS, note, line, vars) => t.step({ views: [graph(g, { nodeStates: ns, edgeStates: { ...treeE(), ...eS }, badges: Object.fromEntries(Object.entries(dist).map(([k, v]) => [k, fmt(v)])) })], note, line, vars });
    snap({ [src]: 'found' }, {}, `Distance to ${src} is 0; the rest start at ∞. Edges may be negative.`, 'round', {});
    for (let round = 1; round < g.nodes.length; round++) {
      let changed = false;
      snap({}, {}, `Round ${round}: relax every edge.`, 'round', { round });
      for (const { u, v, w } of g.edges) {
        if (dist[u] + w < dist[v]) {
          dist[v] = dist[u] + w;
          parent[v] = u;
          changed = true;
          snap({ [u]: 'active', [v]: 'swap' }, { [ek(u, v)]: 'swap' }, `${u} → ${v}: ${fmt(dist[u])} + (${w}) = ${dist[v]}, an improvement.`, 'relax', { round, u, v, w });
        } else snap({ [u]: 'active', [v]: 'compare' }, { [ek(u, v)]: 'compare' }, `${u} → ${v}: ${fmt(dist[u] + w)} is no improvement on ${fmt(dist[v])}.`, 'edge', { round, u, v, w });
      }
      if (!changed) {
        snap({}, {}, `Round ${round} changed nothing: stop early.`, 'early', { round });
        break;
      }
    }
    const neg = g.edges.some(({ u, v, w }) => dist[u] + w < dist[v]);
    snap({}, {}, neg ? 'An edge can still be relaxed: there is a negative cycle.' : 'No edge can be relaxed further: no negative cycle. Distances are final.', 'negcheck', {});
    return t.finish();
  },
};

export const FW = {
  nodes: [['1', 12, 10], ['2', 88, 10], ['3', 88, 54], ['4', 12, 54]].map(([id, x, y]) => ({ id, label: id, x, y })),
  edges: [['1', '2', 3], ['2', '1', 8], ['1', '4', 7], ['2', '3', 2], ['3', '1', 5], ['3', '4', 1], ['4', '1', 2]].map(([u, v, w]) => ({ u, v, w })),
  directed: true,
  box: [100, 64],
};

export const floydWarshall = {
  id: 'floyd-warshall',
  name: 'Floyd–Warshall',
  category: 'Graphs',
  cls: 'cubic',
  summary: 'All-pairs shortest paths: for each node k in turn, check whether routing through k shortens any i → j path.',
  complexity: { best: '\\Theta(V^3)', average: '\\Theta(V^3)', worst: '\\Theta(V^3)', space: 'O(V^2)' },
  description: [
    'After processing intermediate nodes $1 \\dots k$, $D_{ij}$ is the shortest path from $i$ to $j$ whose interior uses only those nodes. Allowing node $k$ as well either keeps the old path or goes $i \\to k \\to j$.',
    'Three nested loops over $V$ give $V^3$ simple steps with no priority queue. That makes it the method of choice for dense graphs and small $V$. A negative value on the diagonal at the end signals a negative cycle.',
  ],
  formulas: [
    { label: 'Recurrence', tex: 'D^{(k)}_{ij} = \\min\\big(D^{(k-1)}_{ij},\\ D^{(k-1)}_{ik} + D^{(k-1)}_{kj}\\big)' },
    { label: 'Initialisation', tex: 'D^{(0)}_{ij} = \\begin{cases} 0 & i = j \\\\ w(i, j) & (i, j) \\in E \\\\ \\infty & \\text{otherwise} \\end{cases}' },
  ],
  python: `
def floyd_warshall(n, edges):
    INF = float('inf')
    d = [[0 if i == j else INF for j in range(n)] for i in range(n)]
    for u, v, w in edges:
        d[u][v] = w
    for k in range(n):                                 #@k
        for i in range(n):
            for j in range(n):
                if d[i][k] + d[k][j] < d[i][j]:        #@check
                    d[i][j] = d[i][k] + d[k][j]        #@update
    return d                                           #@done
`,
  input: { fields: [], initial: {} },
  run({ graph: custom } = {}) {
    const t = createTrace();
    const g = custom || FW;
    const ids = g.nodes.map((n) => n.id);
    const n = ids.length;
    const d = range(n).map((i) => range(n).map((j) => (i === j ? 0 : Infinity)));
    g.edges.forEach(({ u, v, w }) => (d[ids.indexOf(u)][ids.indexOf(v)] = w));
    const view = (st, ns, note, line, vars) =>
      t.step({ views: [graph(g, { nodeStates: ns }), grid(d.map((r) => r.map(fmt)), { title: 'Distance matrix (row → column)', rowLabels: ids, colLabels: ids, states: st })], layout: 'row', note, line, vars });
    view({}, {}, 'Start with the direct edge weights.', 'k', {});
    for (let k = 0; k < n; k++) {
      view(Object.fromEntries(range(n).flatMap((x) => [[cell(x, k), 'range'], [cell(k, x), 'range']])), { [ids[k]]: 'pivot' }, `Allow paths through node ${ids[k]}.`, 'k', { k: ids[k] });
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if (i === k || j === k || i === j) continue;
          const via = d[i][k] + d[k][j];
          const better = via < d[i][j];
          const old = d[i][j];
          if (better) d[i][j] = via;
          view({ [cell(i, k)]: 'compare', [cell(k, j)]: 'compare', [cell(i, j)]: better ? 'found' : 'swap' }, { [ids[k]]: 'pivot', [ids[i]]: 'active', [ids[j]]: 'active' }, better ? `${ids[i]} → ${ids[k]} → ${ids[j]} = ${via} beats ${fmt(old)}.` : `${ids[i]} → ${ids[k]} → ${ids[j]} = ${fmt(via)} is no better than ${fmt(old)}.`, better ? 'update' : 'check', { k: ids[k], i: ids[i], j: ids[j] });
        }
      }
    }
    view({}, {}, 'All-pairs shortest distances.', 'done', {});
    return t.finish();
  },
};
