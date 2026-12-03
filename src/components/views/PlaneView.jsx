import { glyphFor } from '../../lib/describe.js';
import { translate } from '../../lib/i18n.js';
import { getSettings } from '../../lib/settings.js';

const H = 64;
const flip = (p) => ({ x: p.x, y: H - p.y });

export default function PlaneView({ view }) {
  const { points, states = {}, segments = [], polygon, labels } = view;
  return (
    <svg className="planeview" viewBox={`0 0 100 ${H}`} role="img" aria-label={translate(getSettings().lang, 'view.plane', { n: points.length })}>
      {polygon && <polygon className="plane-hull" points={polygon.map((p) => { const q = flip(p); return `${q.x},${q.y}`; }).join(' ')} />}
      {segments.map((s, i) => {
        const a = flip(s.a);
        const b = flip(s.b);
        return <line key={i} className={`plane-seg st-${s.s || 'none'}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
      })}
      {points.map((p, i) => {
        const q = flip(p);
        return (
          <g key={i} className={`plane-pt st-${states[i] || 'none'}`} transform={`translate(${q.x} ${q.y})`}>
            <circle r={labels ? 2.6 : 1.5} />
            {!labels && glyphFor(states[i]) && (
              <text className="glyph plane-glyph" x={1.8} y={-1.6} aria-hidden="true">
                {glyphFor(states[i])}
              </text>
            )}
            {labels && (
              <text dy="0.35em" className="plane-label">
                {labels[i]}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
