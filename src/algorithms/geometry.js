import { createTrace, plane } from '../lib/trace.js';
import { rand, seededPoints } from './util.js';

const randomPoints = (n) => {
  const seen = new Set();
  const pts = [];
  while (pts.length < n) {
    const p = [rand(6, 94), rand(6, 58)];
    const k = p.join(',');
    if (!seen.has(k)) {
      seen.add(k);
      pts.push(p);
    }
  }
  return pts;
};

const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

export const convexHull = {
  id: 'convex-hull',
  name: 'Convex hull (monotone chain)',
  category: 'Geometry',
  cls: 'nlogn',
  summary: 'Sorts the points, then builds the lower and upper hulls with a stack, discarding every non-left turn.',
  complexity: { best: '\\Theta(n \\log n)', average: '\\Theta(n \\log n)', worst: '\\Theta(n \\log n)', space: 'O(n)' },
  description: [
    'Andrew\'s monotone chain sorts the points by $x$ and then $y$. It sweeps left to right to build the lower hull: before pushing a point, it pops the stack while the last two points and the new one fail to make a counter-clockwise turn. A right-to-left sweep builds the upper hull the same way.',
    'Each point is pushed and popped at most once per sweep, so after sorting the work is linear. The $\\Omega(n \\log n)$ bound for sorting applies to the hull too, because sorting reduces to it: lift numbers onto a parabola.',
  ],
  formulas: [
    { label: 'Orientation test (cross product)', tex: '\\operatorname{cross}(o, a, b) = (a_x - o_x)(b_y - o_y) - (a_y - o_y)(b_x - o_x)' },
    { label: 'Turn direction', tex: '\\operatorname{cross} > 0 \\text{ counter-clockwise},\\quad < 0 \\text{ clockwise},\\quad = 0 \\text{ collinear}' },
    { label: 'Work', tex: 'T(n) = \\underbrace{O(n \\log n)}_{\\text{sort}} + \\underbrace{O(n)}_{\\text{two sweeps}}' },
  ],
  python: `
def cross(o, a, b):
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

def convex_hull(points):
    pts = sorted(set(points))                  #@sort
    if len(pts) <= 2:
        return pts
    lower, upper = [], []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()                        #@pop
        lower.append(p)                        #@push
    for p in reversed(pts):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()                        #@pop
        upper.append(p)                        #@push
    return lower[:-1] + upper[:-1]             #@done
`,
  input: {
    fields: [{ key: 'n', label: 'Number of points', type: 'number', min: 3, max: 40 }],
    initial: { n: 18 },
    generate: () => {
      const n = rand(10, 30);
      return { n, points: randomPoints(n) };
    },
  },
  run({ n, points }) {
    const t = createTrace();
    if (!points || points.length !== n) points = seededPoints(n);
    const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const pid = (p) => pts.findIndex((q) => q[0] === p[0] && q[1] === p[1]);
    const toPt = (p) => ({ x: p[0], y: p[1] });
    const snap = (chains, cur, cand, note, line, vars) => {
      const states = {};
      chains.flat().forEach((p) => (states[pid(p)] = 'done'));
      if (cand) states[pid(cand)] = 'swap';
      if (cur) states[pid(cur)] = 'active';
      const segments = [];
      chains.forEach((ch) => {
        for (let i = 0; i + 1 < ch.length; i++) segments.push({ a: toPt(ch[i]), b: toPt(ch[i + 1]), s: 'path' });
      });
      const last = chains[chains.length - 1];
      if (cur && last.length) segments.push({ a: toPt(last[last.length - 1]), b: toPt(cur), s: cand ? 'bad' : 'compare' });
      t.step({ views: [plane({ points: pts.map(toPt), states, segments })], note, line, vars });
    };
    snap([[]], null, null, `Sort ${pts.length} points by x, then y.`, 'sort', { points: pts.length });
    const lower = [];
    for (const p of pts) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
        const bad = lower[lower.length - 1];
        snap([lower], p, bad, `Not a left turn at (${bad[0]}, ${bad[1]}): pop it.`, 'pop', { lower: lower.length });
        lower.pop();
      }
      lower.push(p);
      snap([lower], null, null, `Push (${p[0]}, ${p[1]}) onto the lower hull.`, 'push', { lower: lower.length });
    }
    const upper = [];
    for (const p of [...pts].reverse()) {
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
        const bad = upper[upper.length - 1];
        snap([lower, upper], p, bad, `Not a left turn at (${bad[0]}, ${bad[1]}): pop it.`, 'pop', { upper: upper.length });
        upper.pop();
      }
      upper.push(p);
      snap([lower, upper], null, null, `Push (${p[0]}, ${p[1]}) onto the upper hull.`, 'push', { upper: upper.length });
    }
    const hull = [...lower.slice(0, -1), ...upper.slice(0, -1)];
    const states = Object.fromEntries(pts.map((p, i) => [i, 'dim']));
    hull.forEach((p) => (states[pid(p)] = 'found'));
    t.step({ views: [plane({ points: pts.map(toPt), states, polygon: hull.map(toPt) })], note: `The hull has ${hull.length} of the ${pts.length} points.`, line: 'done', vars: { hull: hull.length } });
    return t.finish();
  },
};

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export const closestPair = {
  id: 'closest-pair',
  name: 'Closest pair of points',
  category: 'Geometry',
  cls: 'nlogn',
  summary: 'Divide and conquer: solve each half, then check only a narrow strip around the dividing line.',
  complexity: { best: '\\Theta(n \\log n)', average: '\\Theta(n \\log^2 n)', worst: '\\Theta(n \\log^2 n)', space: 'O(n)' },
  description: [
    'Checking every pair costs $\\binom{n}{2}$ distance computations. Instead, sort the points by $x$, split them at the median, and solve both halves recursively. With $\\delta$ the best distance found in either half, a closer pair must straddle the dividing line and lie within $\\delta$ of it.',
    'Inside that strip, sorted by $y$, each point only needs comparing with the next 7 points: a packing argument shows at most 8 points fit in a $\\delta \\times 2\\delta$ box. This version re-sorts the strip at every level, which costs $O(n \\log^2 n)$. Passing a presorted-by-$y$ list down the recursion brings it to $O(n \\log n)$.',
  ],
  formulas: [
    { label: 'Recurrence with a presorted strip', tex: 'T(n) = 2\\,T\\!\\left(\\tfrac{n}{2}\\right) + O(n) = O(n \\log n)' },
    { label: 'Strip', tex: '\\{\\, p : |p_x - x_{\\text{mid}}| < \\delta \\,\\},\\qquad \\delta = \\min(\\delta_L, \\delta_R)' },
    { label: 'Packing bound', tex: '\\text{at most 8 points in a } \\delta \\times 2\\delta \\text{ rectangle} \;\\Rightarrow\; \\le 7 \\text{ comparisons per point}' },
  ],
  python: `
import math

def closest_pair(points):
    px = sorted(points)
    def solve(p):
        n = len(p)
        if n <= 3:
            return min((math.dist(a, b), a, b)                        #@brute
                       for i, a in enumerate(p) for b in p[i + 1:])
        mid = n // 2
        x0 = p[mid][0]
        best = min(solve(p[:mid]), solve(p[mid:]))                     #@split
        strip = sorted((q for q in p if abs(q[0] - x0) < best[0]),
                       key=lambda q: q[1])
        for i, a in enumerate(strip):
            for b in strip[i + 1:i + 8]:
                if b[1] - a[1] >= best[0]:
                    break
                best = min(best, (math.dist(a, b), a, b))              #@strip
        return best
    return solve(px)
`,
  input: {
    fields: [{ key: 'n', label: 'Number of points', type: 'number', min: 4, max: 40 }],
    initial: { n: 16 },
    generate: () => {
      const n = rand(10, 28);
      return { n, points: randomPoints(n) };
    },
  },
  run({ n, points }) {
    const t = createTrace();
    if (!points || points.length !== n) points = seededPoints(n);
    const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const idx = (p) => pts.indexOf(p);
    const toPt = (p) => ({ x: p[0], y: p[1] });
    let checks = 0;
    let global = null;
    const snap = (sub, lines, extraSegs, best, note, line) => {
      const states = {};
      pts.forEach((p, i) => (states[i] = sub.includes(p) ? 'none' : 'dim'));
      const segments = [...lines.map((x) => ({ a: { x, y: 0 }, b: { x, y: 64 }, s: 'compare' })), ...extraSegs];
      if (best) segments.push({ a: toPt(best[1]), b: toPt(best[2]), s: 'found' });
      if (global && global !== best) segments.push({ a: toPt(global[1]), b: toPt(global[2]), s: 'path' });
      if (best) {
        states[idx(best[1])] = 'found';
        states[idx(best[2])] = 'found';
      }
      t.step({ views: [plane({ points: pts.map(toPt), states, segments })], note, line, vars: { 'distance checks': checks, best: best ? best[0].toFixed(2) : '—' } });
    };
    const better = (a, b) => (!a ? b : !b ? a : b[0] < a[0] ? b : a);
    const solve = (p) => {
      if (p.length <= 3) {
        let best = null;
        for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
          checks++;
          best = better(best, [dist(p[i], p[j]), p[i], p[j]]);
        }
        global = better(global, best);
        snap(p, [], [], best, `Brute force ${p.length} points: closest is ${best[0].toFixed(2)}.`, 'brute');
        return best;
      }
      const mid = p.length >> 1;
      const x0 = p[mid][0];
      snap(p, [x0], [], null, `Split ${p.length} points at x = ${x0}.`, 'split');
      let best = better(solve(p.slice(0, mid)), solve(p.slice(mid)));
      const strip = p.filter((q) => Math.abs(q[0] - x0) < best[0]).sort((a, b) => a[1] - b[1]);
      const band = [{ a: { x: x0 - best[0], y: 0 }, b: { x: x0 - best[0], y: 64 }, s: 'bad' }, { a: { x: x0 + best[0], y: 0 }, b: { x: x0 + best[0], y: 64 }, s: 'bad' }];
      snap(p, [x0], band, best, `δ = ${best[0].toFixed(2)}. Only ${strip.length} points lie in the strip of width 2δ around the line.`, 'split');
      for (let i = 0; i < strip.length; i++) {
        for (let j = i + 1; j < Math.min(strip.length, i + 8); j++) {
          if (strip[j][1] - strip[i][1] >= best[0]) break;
          checks++;
          const cand = [dist(strip[i], strip[j]), strip[i], strip[j]];
          const improved = cand[0] < best[0];
          best = better(best, cand);
          global = better(global, best);
          snap(p, [x0], [...band, { a: toPt(strip[i]), b: toPt(strip[j]), s: improved ? 'found' : 'compare' }], best, improved ? `A closer pair across the line: ${cand[0].toFixed(2)}.` : `Check across the strip: ${cand[0].toFixed(2)}, no better.`, 'strip');
        }
      }
      return best;
    };
    const best = solve(pts);
    snap(pts, [], [], best, `Closest pair at distance ${best[0].toFixed(2)}, after ${checks} distance checks. All pairs would need ${(pts.length * (pts.length - 1)) / 2}.`, 'strip');
    return t.finish();
  },
};

const ccw = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const crosses = (s, u) => ccw(u[0], u[1], s[0]) * ccw(u[0], u[1], s[1]) < 0 && ccw(s[0], s[1], u[0]) * ccw(s[0], s[1], u[1]) < 0;
const yAt = (s, x) => (s[0][0] === s[1][0] ? s[0][1] : s[0][1] + ((s[1][1] - s[0][1]) * (x - s[0][0])) / (s[1][0] - s[0][0]));

export const SEGMENTS = [
  [[5, 10], [30, 14]],
  [[10, 30], [40, 26]],
  [[20, 50], [55, 44]],
  [[35, 8], [70, 16]],
  [[45, 30], [80, 38]],
  [[60, 52], [92, 48]],
  [[75, 20], [95, 8]],
  [[62, 44], [85, 30]],
];
const randomSegments = (n) =>
  Array.from({ length: n }, () => {
    const x = rand(4, 80);
    const y = rand(6, 58);
    return [[x, y], [x + rand(8, 20), Math.max(2, Math.min(62, y + rand(-10, 10)))]];
  });

export const sweepIntersection = {
  id: 'sweep-line-intersection',
  name: 'Segment intersection (sweep line)',
  category: 'Geometry',
  cls: 'nlogn',
  summary: 'Sweeps a vertical line left to right and only tests segments that are neighbours in the current top-to-bottom order.',
  complexity: { best: '\\Theta(n \\log n)', average: '\\Theta(n \\log n)', worst: '\\Theta(n \\log n)', space: 'O(n)' },
  description: [
    'Testing all pairs of $n$ segments costs $O(n^2)$. The Shamos–Hoey sweep moves a vertical line across the plane. It keeps the segments the line currently crosses in order from bottom to top. Two segments can only intersect after becoming neighbours in that order, so each event tests just the neighbours.',
    'Events are the $2n$ endpoints, sorted by $x$. With a balanced search tree for the active order each event costs $O(\\log n)$, for $O(n \\log n)$ overall. This simple version keeps a plain list, but the number of tests is the same. Bentley–Ottmann extends the idea to report all $k$ intersections in $O((n + k) \\log n)$.',
  ],
  formulas: [
    { label: 'Orientation test', tex: '\\operatorname{ccw}(a, b, c) = (b_x - a_x)(c_y - a_y) - (b_y - a_y)(c_x - a_x)' },
    { label: 'Proper intersection of $pq$ and $rs$', tex: '\\operatorname{ccw}(r, s, p) \\cdot \\operatorname{ccw}(r, s, q) < 0 \;\\wedge\; \\operatorname{ccw}(p, q, r) \\cdot \\operatorname{ccw}(p, q, s) < 0' },
    { label: 'Work', tex: '2n \\text{ events} \\times O(\\log n) = O(n \\log n)' },
  ],
  python: `
def ccw(a, b, c):
    return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

def crosses(s, t):
    return (ccw(t[0], t[1], s[0]) * ccw(t[0], t[1], s[1]) < 0 and
            ccw(s[0], s[1], t[0]) * ccw(s[0], s[1], t[1]) < 0)

def y_at(s, x):
    (x1, y1), (x2, y2) = s
    return y1 if x1 == x2 else y1 + (y2 - y1) * (x - x1) / (x2 - x1)

def any_intersection(segments):
    segs = [tuple(sorted(s)) for s in segments]
    events = sorted([(s[0][0], 0, i) for i, s in enumerate(segs)] +
                    [(s[1][0], 1, i) for i, s in enumerate(segs)])
    active = []
    for x, kind, i in events:                                      #@event
        if kind == 0:
            pos = 0
            while pos < len(active) and y_at(segs[active[pos]], x) < y_at(segs[i], x):
                pos += 1
            active.insert(pos, i)                                  #@insert
            for j in (pos - 1, pos + 1):
                if 0 <= j < len(active) and crosses(segs[i], segs[active[j]]):
                    return i, active[j]                            #@found
        else:
            pos = active.index(i)
            active.pop(pos)                                        #@remove
            if 0 < pos < len(active) and crosses(segs[active[pos - 1]], segs[active[pos]]):
                return active[pos - 1], active[pos]                #@found
    return None                                                    #@none
`,
  input: {
    fields: [{ key: 'n', label: 'Segments (random input)', type: 'number', min: 3, max: 20 }],
    initial: { n: 8, segments: SEGMENTS },
    generate: () => {
      const n = rand(6, 12);
      return { n, segments: randomSegments(n) };
    },
  },
  run({ n, segments }) {
    const t = createTrace();
    if (!segments || segments.length !== n) segments = randomSegments(n);
    const segs = segments.map((s) => [...s].sort((a, b) => a[0] - b[0] || a[1] - b[1]));
    const events = [...segs.map((s, i) => [s[0][0], 0, i]), ...segs.map((s, i) => [s[1][0], 1, i])].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    const active = [];
    let tests = 0;
    const toPt = (p) => ({ x: p[0], y: p[1] });
    const snap = (x, hl, note, line) => {
      const segments = segs.map((s, i) => ({ a: toPt(s[0]), b: toPt(s[1]), s: hl[i] || (active.includes(i) ? 'path' : 'none') }));
      segments.push({ a: { x, y: 0 }, b: { x, y: 64 }, s: 'compare' });
      const points = segs.flatMap((s) => [toPt(s[0]), toPt(s[1])]);
      t.step({ views: [plane({ points, segments, states: Object.fromEntries(points.map((_, k) => [k, 'dim'])) })], note, line, vars: { active: active.length, tests } });
    };
    const check = (a, b, x) => {
      tests++;
      if (crosses(segs[a], segs[b])) {
        snap(x, { [a]: 'bad', [b]: 'bad' }, `Neighbours ${a} and ${b} cross: an intersection exists. ${tests} tests instead of up to ${(n * (n - 1)) / 2}.`, 'found');
        return true;
      }
      snap(x, { [a]: 'found', [b]: 'found' }, `Neighbours ${a} and ${b} do not cross.`, 'insert');
      return false;
    };
    for (const [x, kind, i] of events) {
      if (kind === 0) {
        let pos = 0;
        while (pos < active.length && yAt(segs[active[pos]], x) < yAt(segs[i], x)) pos++;
        active.splice(pos, 0, i);
        snap(x, { [i]: 'swap' }, `Segment ${i} starts: insert it at position ${pos} of ${active.length} in the vertical order.`, 'insert');
        for (const j of [pos - 1, pos + 1]) if (j >= 0 && j < active.length && check(i, active[j], x)) return t.finish();
      } else {
        const pos = active.indexOf(i);
        active.splice(pos, 1);
        snap(x, { [i]: 'dim' }, `Segment ${i} ends: remove it. Its two neighbours become adjacent.`, 'remove');
        if (pos > 0 && pos < active.length && check(active[pos - 1], active[pos], x)) return t.finish();
      }
    }
    snap(100, {}, `No two segments cross, after only ${tests} tests.`, 'none');
    return t.finish();
  },
};
