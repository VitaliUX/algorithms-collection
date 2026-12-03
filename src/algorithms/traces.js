// "Trace it by hand": exam-style questions built from a fresh random input and
// the algorithm's real behaviour. Wrong options are the classic hand-tracing
// slips (one pass too few or too many, the ceiling instead of the floor, BFS
// instead of DFS…). Each generator returns { q, options, answer, why }.

const rnd = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const distinct = (n, lo, hi) => {
  const s = new Set();
  while (s.size < n) s.add(rnd(lo, hi));
  return [...s];
};
const fmt = (a) => a.join(', ');
const shuffle = (a) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = rnd(0, i);
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

// Turn a right answer and candidate slips into four distinct options, or null to retry.
function choices(right, wrong) {
  const opts = [right];
  for (const w of wrong) if (w !== right && !opts.includes(w) && opts.length < 4) opts.push(w);
  if (opts.length < 4) return null;
  const order = shuffle(opts);
  return { options: order, answer: order.indexOf(right) };
}
const retry = (make) => {
  for (let i = 0; i < 300; i++) {
    const r = make();
    if (r) return r;
  }
  return null;
};

const bubblePass = (a) => {
  const b = [...a];
  for (let j = 0; j + 1 < b.length; j++) if (b[j] > b[j + 1]) [b[j], b[j + 1]] = [b[j + 1], b[j]];
  return b;
};
const insertUpTo = (a, k) => {
  const b = [...a];
  for (let i = 1; i < k; i++) {
    const v = b[i];
    let j = i - 1;
    while (j >= 0 && b[j] > v) b[j + 1] = b[j--];
    b[j + 1] = v;
  }
  return b;
};
const selectPasses = (a, k) => {
  const b = [...a];
  for (let i = 0; i < k; i++) {
    let m = i;
    for (let j = i + 1; j < b.length; j++) if (b[j] < b[m]) m = j;
    [b[i], b[m]] = [b[m], b[i]];
  }
  return b;
};
const sorted = (a) => [...a].sort((x, y) => x - y);

// Small random connected graphs on the letters A–F.
const LETTERS = 'ABCDEF'.split('');
function randomGraph(n, weighted) {
  const nodes = LETTERS.slice(0, n);
  const edges = new Map();
  const add = (u, v) => {
    const [a, b] = u < v ? [u, v] : [v, u];
    if (a !== b && !edges.has(a + b)) edges.set(a + b, { u: a, v: b, w: weighted ? rnd(1, 9) : 1 });
  };
  for (let i = 1; i < n; i++) add(nodes[rnd(0, i - 1)], nodes[i]);
  for (let k = 0; k < n - 2; k++) add(nodes[rnd(0, n - 1)], nodes[rnd(0, n - 1)]);
  const adj = Object.fromEntries(nodes.map((x) => [x, []]));
  for (const { u, v, w } of edges.values()) {
    adj[u].push([v, w]);
    adj[v].push([u, w]);
  }
  nodes.forEach((x) => adj[x].sort((p, q) => (p[0] < q[0] ? -1 : 1)));
  const text = [...edges.values()].map(({ u, v, w }) => (weighted ? `${u}–${v} (${w})` : `${u}–${v}`)).join(', ');
  return { nodes, adj, text };
}
const bfs = (adj, s, reverse = false) => {
  const seen = new Set([s]);
  const out = [];
  const q = [s];
  while (q.length) {
    const u = q.shift();
    out.push(u);
    const ns = adj[u].map(([v]) => v);
    for (const v of reverse ? ns.reverse() : ns) if (!seen.has(v)) seen.add(v) && q.push(v);
  }
  return out;
};
const dfs = (adj, s) => {
  const seen = new Set();
  const out = [];
  const go = (u) => {
    seen.add(u);
    out.push(u);
    for (const [v] of adj[u]) if (!seen.has(v)) go(v);
  };
  go(s);
  return out;
};

export const TRACES = {
  'bubble-sort': () =>
    retry(() => {
      const a = distinct(6, 1, 9);
      const right = fmt(bubblePass(a));
      const firstSwap = [...a];
      const j = firstSwap.findIndex((v, i) => i + 1 < a.length && v > a[i + 1]);
      if (j >= 0) [firstSwap[j], firstSwap[j + 1]] = [firstSwap[j + 1], firstSwap[j]];
      const c = choices(right, [fmt(sorted(a)), fmt(bubblePass(bubblePass(a))), fmt(firstSwap), fmt(a)]);
      return c && { ...c, q: `What does the array look like after the first pass of bubble sort on [${fmt(a)}]?`, why: `One pass carries the largest value to the end, swapping neighbours on the way: [${fmt(a)}] becomes [${right}].` };
    }),
  'insertion-sort': () =>
    retry(() => {
      const a = distinct(6, 1, 9);
      const right = fmt(insertUpTo(a, 3));
      const c = choices(right, [fmt(insertUpTo(a, 2)), fmt(insertUpTo(a, 4)), fmt(sorted(a)), fmt(a)]);
      return c && { ...c, q: `Insertion sort works through [${fmt(a)}]. What does the array look like once the first three values are in order?`, why: `The first three values are sorted among themselves and the rest is untouched: [${right}].` };
    }),
  'selection-sort': () =>
    retry(() => {
      const a = distinct(6, 1, 9);
      const right = fmt(selectPasses(a, 2));
      const c = choices(right, [fmt(selectPasses(a, 1)), fmt(selectPasses(a, 3)), fmt(sorted(a)), fmt(a)]);
      return c && { ...c, q: `What does the array look like after two passes of selection sort on [${fmt(a)}]?`, why: `Each pass swaps the smallest remaining value into place, so the two smallest are now at the front: [${right}].` };
    }),
  'quick-sort': () =>
    retry(() => {
      const a = distinct(7, 1, 20);
      const p = a[a.length - 1];
      const k = a.filter((v) => v < p).length;
      const c = choices(String(k), [String(k + 1), String(Math.max(0, k - 1)), String(a.length - 1), String(Math.floor(a.length / 2))]);
      return c && { ...c, q: `Quicksort partitions [${fmt(a)}] around its last value, ${p}. At which index, counting from 0, does the pivot end up?`, why: `Exactly ${k} values are smaller than ${p}, so it lands at index ${k}.` };
    }),
  'binary-search': () =>
    retry(() => {
      const a = sorted(distinct(11, 1, 60));
      const x = a[rnd(0, 10)];
      const path = (ceil) => {
        const out = [];
        let lo = 0;
        let hi = a.length - 1;
        while (lo <= hi) {
          const m = ceil ? Math.ceil((lo + hi) / 2) : Math.floor((lo + hi) / 2);
          out.push(a[m]);
          if (a[m] === x) break;
          if (a[m] < x) lo = m + 1;
          else hi = m - 1;
        }
        return out;
      };
      const right = fmt(path(false));
      const linear = fmt(a.slice(0, a.indexOf(x) + 1).slice(-4));
      const c = choices(right, [fmt(path(true)), linear, fmt(path(false).slice(0, -1).concat(a[0]))]);
      return c && { ...c, q: `Binary search looks for ${x} in [${fmt(a)}], taking the middle at ⌊(lo + hi)/2⌋. Which values does it compare with, in order?`, why: `Each comparison halves the range around ${x}: ${right}.` };
    }),
  'breadth-first-search': () =>
    retry(() => {
      const g = randomGraph(6, false);
      const right = fmt(bfs(g.adj, 'A'));
      const c = choices(right, [fmt(dfs(g.adj, 'A')), fmt(g.nodes), fmt(bfs(g.adj, 'A', true))]);
      return c && { ...c, q: `Breadth-first search starts at A on the graph with edges ${g.text}, taking neighbours in alphabetical order. In what order are the nodes visited?`, why: `BFS finishes each distance before the next: ${right}.` };
    }),
  'depth-first-search': () =>
    retry(() => {
      const g = randomGraph(6, false);
      const right = fmt(dfs(g.adj, 'A'));
      const c = choices(right, [fmt(bfs(g.adj, 'A')), fmt(g.nodes), fmt([...dfs(g.adj, 'A')].reverse())]);
      return c && { ...c, q: `Depth-first search starts at A on the graph with edges ${g.text}, taking neighbours in alphabetical order. In what order are the nodes first visited?`, why: `DFS follows each branch as deep as it goes before backing up: ${right}.` };
    }),
  dijkstra: () =>
    retry(() => {
      const g = randomGraph(6, true);
      const dist = Object.fromEntries(g.nodes.map((x) => [x, Infinity]));
      dist.A = 0;
      const done = [];
      while (done.length < g.nodes.length) {
        const u = g.nodes.filter((x) => !done.includes(x)).sort((p, q) => dist[p] - dist[q])[0];
        done.push(u);
        for (const [v, w] of g.adj[u]) dist[v] = Math.min(dist[v], dist[u] + w);
      }
      const ds = done.map((x) => dist[x]);
      if (new Set(ds).size !== ds.length) return null;
      const right = fmt(done);
      const direct = ['A', ...g.adj.A.slice().sort((p, q) => p[1] - q[1]).map(([v]) => v)];
      const byDirect = [...direct, ...g.nodes.filter((x) => !direct.includes(x))];
      // Prim's order: always the cheapest single edge out of the visited set, the classic mix-up.
      const prim = ['A'];
      while (prim.length < g.nodes.length) {
        let best = null;
        for (const u of prim) for (const [v, w] of g.adj[u]) if (!prim.includes(v) && (!best || w < best[1])) best = [v, w];
        prim.push(best[0]);
      }
      const c = choices(right, [fmt(prim), fmt(bfs(g.adj, 'A')), fmt(byDirect), fmt(dfs(g.adj, 'A')), fmt(g.nodes)]);
      return c && { ...c, q: `Dijkstra's algorithm starts at A on the graph with edge weights ${g.text}. In what order are the nodes settled?`, why: `Nodes are settled by distance from A: ${done.map((x) => `${x} ${dist[x]}`).join(', ')}.` };
    }),
  'binary-heap-insert': () =>
    retry(() => {
      const heap = [];
      for (const v of distinct(7, 5, 60)) {
        heap.push(v);
        for (let i = heap.length - 1; i > 0 && heap[(i - 1) >> 1] > heap[i]; i = (i - 1) >> 1) [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]];
      }
      const x = rnd(1, 30);
      if (heap.includes(x)) return null;
      const after = [...heap, x];
      let once = null;
      for (let i = after.length - 1; i > 0 && after[(i - 1) >> 1] > after[i]; i = (i - 1) >> 1) {
        [after[i], after[(i - 1) >> 1]] = [after[(i - 1) >> 1], after[i]];
        if (!once) once = [...after];
      }
      const right = fmt(after);
      const c = choices(right, [fmt([...heap, x]), fmt(sorted([...heap, x])), once ? fmt(once) : fmt([x, ...heap])]);
      return c && { ...c, q: `Insert ${x} into the min-heap [${fmt(heap)}]. What does the array look like afterwards?`, why: `${x} goes at the end and swaps with its parent while the parent is larger: [${right}].` };
    }),
  'euclid-gcd': () =>
    retry(() => {
      let a = rnd(100, 999);
      let b = rnd(20, a - 1);
      const [a0, b0] = [a, b];
      const rs = [];
      while (b) {
        [a, b] = [b, a % b];
        rs.push(b);
      }
      const k = rs.length;
      if (k < 2) return null;
      const c = choices(String(k), [String(k - 1), String(k + 1), String(k + 2)]);
      return c && { ...c, q: `How many divisions does Euclid's algorithm make to find gcd(${a0}, ${b0})?`, why: `The remainders are ${fmt(rs)}; the last one before 0 is the gcd, ${a}.` };
    }),
  kmp: () =>
    retry(() => {
      const p = Array.from({ length: rnd(6, 8) }, () => (Math.random() < 0.55 ? 'A' : 'B')).join('');
      const pi = Array(p.length).fill(0);
      for (let i = 1, k = 0; i < p.length; i++) {
        while (k && p[i] !== p[k]) k = pi[k - 1];
        if (p[i] === p[k]) k++;
        pi[i] = k;
      }
      if (pi.every((v) => v === 0)) return null;
      const right = fmt(pi);
      const counts = [...p].map((ch, i) => p.slice(0, i).split(ch).length - 1);
      const c = choices(right, [fmt([0, ...pi.slice(0, -1)]), fmt(pi.map((v) => (v ? v + 1 : 0))), fmt(counts), fmt(Array(p.length).fill(0))]);
      return c && { ...c, q: `What is the KMP failure table (the longest proper border of each prefix) for the pattern ${p}?`, why: `Each entry is the length of the longest proper prefix that is also a suffix of that prefix: ${right}.` };
    }),
};
