// Words for what a frame shows, for screen readers and the text view, and the
// symbols that mark each state so that no state is shown by colour alone.
import { translate } from './i18n.js';
import { getSettings } from './settings.js';

export const STATES = {
  compare: { glyph: '?', name: 'compared' },
  swap: { glyph: '⇄', name: 'moved' },
  active: { glyph: '▸', name: 'current' },
  pivot: { glyph: 'P', name: 'pivot' },
  done: { glyph: '✓', name: 'done' },
  found: { glyph: '★', name: 'found' },
  visited: { glyph: '•', name: 'visited' },
  frontier: { glyph: '○', name: 'waiting' },
  path: { glyph: '→', name: 'on the path' },
  bad: { glyph: '✕', name: 'rejected' },
  range: { glyph: '', name: 'in range' },
  wall: { glyph: '', name: 'wall' },
  dim: { glyph: '', name: 'out of play' },
  shade: { glyph: '', name: 'shaded' },
  red: { glyph: 'R', name: 'red' },
  black: { glyph: 'B', name: 'black' },
};
for (let k = 0; k < 8; k++) STATES[`k${k}`] = { glyph: String(k + 1), name: `group ${k + 1}` };

export const glyphFor = (state) => STATES[state]?.glyph || '';

// Words come from the interface dictionary, in the reader's language.
const tr = (key, vars) => translate(getSettings().lang, key, vars);
const nameOf = (state) => (/^k\d$/.test(state) ? tr('state.group', { n: Number(state.slice(1)) + 1 }) : STATES[state] ? tr(`state.${state}`) : state);

const show = (v) => (v === Infinity ? '∞' : v === -Infinity ? '−∞' : v === true ? tr('desc.yes') : v === false ? tr('desc.no') : v == null ? tr('desc.empty') : String(v));

// Turn [3, 4, 5, 9] into "3 to 5 and 9".
function spans(list) {
  const nums = [...list].sort((a, b) => a - b);
  const out = [];
  for (let i = 0; i < nums.length; i++) {
    let j = i;
    while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
    out.push(j - i >= 2 ? tr('desc.span', { a: nums[i], b: nums[j] }) : j === i ? `${nums[i]}` : tr('desc.and', { a: nums[i], b: nums[j] }));
    i = j;
  }
  return out.length > 1 ? tr('desc.and', { a: out.slice(0, -1).join(', '), b: out[out.length - 1] }) : out[0] || '';
}

function groupBy(states) {
  const by = {};
  for (const [k, s] of Object.entries(states || {})) if (s && s !== 'none') (by[s] ||= []).push(k);
  return by;
}

function describeBars(v) {
  const parts = [tr('desc.array', { n: v.values.length, values: v.values.map(show).join(', ') })];
  for (const [s, idx] of Object.entries(groupBy(v.states))) {
    const ix = idx.map(Number);
    const vals = ix.length <= 4 ? ` (${ix.sort((a, b) => a - b).map((i) => show(v.values[i])).join(', ')})` : '';
    parts.push(tr(ix.length > 1 ? 'desc.positions' : 'desc.position', { state: cap(nameOf(s)), list: spans(ix), values: vals }));
  }
  const ptr = Object.entries(v.pointers || {});
  if (ptr.length) parts.push(tr('desc.pointers', { list: ptr.map(([n, i]) => tr('desc.at', { name: n, i })).join(', ') }));
  return parts.join(' ');
}

function describeGrid(v) {
  const rows = v.rows.length;
  const cols = Math.max(0, ...v.rows.map((r) => r.length));
  const parts = [tr(v.title ? 'desc.namedTable' : 'desc.table', { title: v.title, rows, cols })];
  for (const [s, keys] of Object.entries(groupBy(v.states))) {
    if (keys.length <= 3) {
      const cells = keys.map((k) => {
        const [r, c] = k.split(',').map(Number);
        const label = `${v.rowLabels ? v.rowLabels[r] : tr('desc.row', { n: r })}, ${v.colLabels ? v.colLabels[c] : tr('desc.col', { n: c })}`;
        return `${label} = ${show(v.rows[r]?.[c])}`;
      });
      parts.push(`${cap(nameOf(s))}: ${cells.join('; ')}.`);
    } else parts.push(tr('desc.cells', { state: cap(nameOf(s)), n: keys.length }));
  }
  if (rows === 1) parts.splice(1, 0, tr('desc.values', { list: v.rows[0].map(show).join(', ') }));
  return parts.join(' ');
}

function describeGraph(v) {
  const label = Object.fromEntries(v.nodes.map((n) => [String(n.id), String(n.label)]));
  const parts = [tr(v.directed ? 'desc.digraph' : 'desc.graph', { nodes: v.nodes.length, edges: v.edges.length })];
  for (const [s, ids] of Object.entries(groupBy(v.nodeStates))) parts.push(`${cap(nameOf(s))}: ${ids.map((id) => label[id] ?? id).join(', ')}.`);
  for (const [s, keys] of Object.entries(groupBy(v.edgeStates))) {
    const named = keys.map((k) => k.split('-').map((id) => label[id] ?? id).join(v.directed ? '→' : '–'));
    parts.push(tr('desc.edges', { state: nameOf(s), list: named.length > 6 ? tr('desc.edgeCount', { n: named.length }) : named.join(', ') }));
  }
  const badges = Object.entries(v.badges || {}).filter(([, b]) => b != null && b !== '');
  if (badges.length && badges.length <= 12) parts.push(tr('desc.labels', { list: badges.map(([id, b]) => `${label[id] ?? id} ${show(b)}`).join(', ') }));
  return parts.join(' ');
}

function describePlane(v) {
  const parts = [tr('desc.points', { n: v.points.length })];
  for (const [s, ids] of Object.entries(groupBy(v.states))) {
    const pts = ids.map((i) => v.points[i]);
    parts.push(`${cap(nameOf(s))}: ${pts.length <= 3 ? pts.map((p) => `(${Math.round(p.x)}, ${Math.round(p.y)})`).join(', ') : tr('desc.pointCount', { n: pts.length })}.`);
  }
  if (v.polygon) parts.push(tr('desc.polygon', { n: v.polygon.length }));
  if (v.segments?.length) parts.push(tr('desc.segments', { n: v.segments.length }));
  return parts.join(' ');
}

const describeHanoi = (v) => {
  const pegs = tr('desc.pegs', { list: v.pegs.map((p, i) => `${'ABC'[i]} ${p.length ? p.join(', ') : tr('desc.empty')}`).join('; ') });
  if (v.moving == null) return pegs;
  return `${pegs} ${v.to != null ? tr('desc.movingTo', { disk: v.moving, peg: 'ABC'[v.to] }) : tr('desc.moving', { disk: v.moving })}`;
};

const DESCRIBE = { bars: describeBars, grid: describeGrid, graph: describeGraph, plane: describePlane, hanoi: describeHanoi };

export function describeFrame(frame) {
  if (!frame) return '';
  return frame.views.map((v) => DESCRIBE[v.type]?.(v) || '').filter(Boolean).join(' ');
}

// The states that appear in a frame, for its key.
export function statesIn(frame) {
  const seen = new Set();
  for (const v of frame?.views || []) {
    for (const s of Object.values(v.states || {})) seen.add(s);
    for (const s of Object.values(v.nodeStates || {})) seen.add(s);
    for (const s of Object.values(v.edgeStates || {})) seen.add(s);
    for (const seg of v.segments || []) if (seg.s) seen.add(seg.s);
  }
  return Object.keys(STATES).filter((s) => seen.has(s) && STATES[s].name);
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
