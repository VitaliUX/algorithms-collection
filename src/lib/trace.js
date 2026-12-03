// A frame is { views: View[], note?: string, line?: string | string[], vars?: object }.
// Views are plain data snapshots; renderers live in src/components/views.

// While measuring, traces only count steps (and hits per Python marker)
// instead of storing frames, so algorithms can run at large n.
let measuring = null;
const MEASURE_CAP = 2_000_000;

export function measureSteps(fn) {
  const m = { steps: 0, lines: {}, capped: false };
  measuring = m;
  try {
    fn();
  } finally {
    measuring = null;
  }
  return m;
}

function countingTrace(m) {
  return {
    frames: [],
    step(frame) {
      if (m.steps >= MEASURE_CAP) {
        m.capped = true;
        return;
      }
      m.steps++;
      m.vars = frame.vars;
      for (const l of [frame.line].flat()) if (l) m.lines[l] = (m.lines[l] || 0) + 1;
    },
    get full() {
      return m.steps >= MEASURE_CAP;
    },
    finish() {
      return [];
    },
  };
}

export function createTrace(limit = 4000) {
  if (measuring) return countingTrace(measuring);
  const frames = [];
  let truncated = false;
  return {
    frames,
    step(frame) {
      if (frames.length < limit) frames.push(frame);
      else truncated = true;
    },
    get full() {
      return frames.length >= limit;
    },
    finish() {
      if (truncated && frames.length) {
        const last = frames[frames.length - 1];
        frames[frames.length - 1] = {
          ...last,
          note: `${last.note ?? ''} (Stopped after ${limit} steps.)`.trim(),
        };
      }
      return frames;
    },
  };
}

export const bars = (values, states = {}, pointers = {}, extra = {}) => ({
  type: 'bars',
  values: [...values],
  states: { ...states },
  pointers: { ...pointers },
  ...extra,
});

export const grid = (rows, opts = {}) => ({
  type: 'grid',
  ...opts,
  rows: rows.map((r) => [...r]),
  states: { ...(opts.states || {}) },
});

export const graph = (g, opts = {}) => ({
  type: 'graph',
  nodes: g.nodes,
  edges: g.edges,
  directed: !!g.directed,
  box: g.box,
  r: g.r,
  ...opts,
  nodeStates: { ...(opts.nodeStates || {}) },
  edgeStates: { ...(opts.edgeStates || {}) },
  badges: { ...(opts.badges || {}) },
});

export const plane = (opts) => ({ type: 'plane', ...opts });

// Index helpers for laying a flat list into a grid `width` cells wide.
export const wrapRows = (list, width) => {
  const rows = [];
  for (let i = 0; i < list.length; i += width) rows.push(list.slice(i, i + width));
  return rows.length ? rows : [[]];
};
export const wrapKey = (i, width) => `${Math.floor(i / width)},${i % width}`;

export const range = (n) => Array.from({ length: n }, (_, i) => i);
export const fill = (n, state) => Object.fromEntries(range(n).map((i) => [i, state]));
