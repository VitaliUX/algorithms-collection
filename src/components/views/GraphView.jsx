import { useT } from '../../lib/i18n.js';
import { glyphFor } from '../../lib/describe.js';

const edgeState = (states, u, v, directed) => states[`${u}-${v}`] || (!directed && states[`${v}-${u}`]) || 'none';

export default function GraphView({ view }) {
  const t = useT();
  const { nodes, edges, directed, nodeStates, edgeStates, badges, hideWeights } = view;
  const [W, H] = view.box || [100, 64];
  const r = view.r || 4.2;
  const pos = Object.fromEntries(nodes.map((n) => [String(n.id), n]));
  const pairs = new Set(edges.map((e) => `${e.u}-${e.v}`));

  return (
    <svg className="graphview" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('view.graph', { n: nodes.length })}>
      {edges.map((e, i) => {
        const a = pos[String(e.u)];
        const b = pos[String(e.v)];
        if (!a || !b) return null;
        const st = edgeState(edgeStates, e.u, e.v, directed);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const curved = directed && pairs.has(`${e.v}-${e.u}`);
        const bend = curved ? 5 : 0;
        const cx = (a.x + b.x) / 2 - uy * bend;
        const cy = (a.y + b.y) / 2 + ux * bend;
        // Start and end on the node circles, aimed at the control point.
        const s = toward(a, { x: cx, y: cy }, r);
        const t = toward(b, { x: cx, y: cy }, r + (directed ? 0.6 : 0));
        const d = curved ? `M${s.x},${s.y} Q${cx},${cy} ${t.x},${t.y}` : `M${s.x},${s.y} L${t.x},${t.y}`;
        const lx = curved ? (s.x + 2 * cx + t.x) / 4 : (s.x + t.x) / 2;
        const ly = curved ? (s.y + 2 * cy + t.y) / 4 : (s.y + t.y) / 2;
        const ang = Math.atan2(t.y - cy, t.x - cx);
        return (
          <g key={i} className={`edge st-${st}`}>
            <path d={d} />
            {directed && <polygon points={arrow(t, ang)} />}
            {!hideWeights && e.w != null && (
              <g className="edge-weight" transform={`translate(${lx} ${ly})`}>
                <rect x={-2.6 - String(e.w).length * 0.6} y={-2.2} width={5.2 + String(e.w).length * 1.2} height={4.4} rx={1} />
                <text dy="0.35em">{e.w}</text>
              </g>
            )}
          </g>
        );
      })}
      {nodes.map((n) => {
        const st = nodeStates[n.id] || 'none';
        const badge = badges[n.id];
        const label = String(n.label);
        const pill = view.shape === 'pill';
        const fs = pill ? r * 0.72 : r * (label.length > 3 ? 0.62 : 0.9);
        const w = Math.max(2 * r, label.length * fs * 0.62 + 3);
        return (
          <g key={n.id} className={`node st-${st}`} transform={`translate(${n.x} ${n.y})`}>
            {pill ? <rect x={-w / 2} y={-r * 0.9} width={w} height={r * 1.8} rx={r * 0.9} /> : <circle r={r} />}
            <text className="node-label" dy="0.35em" style={{ fontSize: `${fs}px` }}>
              {label}
            </text>
            {glyphFor(st) && (
              <text className="glyph node-glyph" x={pill ? w / 2 : r * 0.8} y={r * 1.15} aria-hidden="true">
                {glyphFor(st)}
              </text>
            )}
            {badge != null && (
              <text className="node-badge" y={-r - 1.6}>
                {badge}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function toward(from, to, dist) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: from.x + (dx / len) * dist, y: from.y + (dy / len) * dist };
}

function arrow(tip, ang) {
  const L = 2.6;
  const w = 1.3;
  const back = { x: tip.x - Math.cos(ang) * L, y: tip.y - Math.sin(ang) * L };
  const px = -Math.sin(ang) * w;
  const py = Math.cos(ang) * w;
  return `${tip.x},${tip.y} ${back.x + px},${back.y + py} ${back.x - px},${back.y - py}`;
}
