import { useT } from '../lib/i18n.js';
import { useRef, useState } from 'react';
import { formatField, parseField } from '../lib/input.js';
import { seededPoints } from '../algorithms/util.js';
import { MAZE } from '../algorithms/graphs.js';

// "Draw the input": edit an array by dragging bars, a point set by clicking,
// or a maze by painting walls. Each editor also works from the keyboard.

export function drawKind(algo) {
  const fields = algo.input.fields || [];
  if (fields.some((f) => f.key === 'a' && f.type === 'numbers')) return 'bars';
  const g = algo.input.generate?.();
  if (g && (Array.isArray(g.points) || Array.isArray(g.cities))) return 'points';
  if (g && Array.isArray(g.maze)) return 'maze';
  return null;
}

function BarsEditor({ algo, value, onApply }) {
  const t = useT();
  const field = algo.input.fields.find((f) => f.key === 'a');
  const lo = Math.max(field.min ?? 0, 0);
  const hi = field.max ?? 99;
  const [vals, setVals] = useState(() => [...value.a]);
  const plot = useRef(null);
  const drag = useRef(null);

  const valueAt = (clientY) => {
    const r = plot.current.getBoundingClientRect();
    const f = 1 - (clientY - r.top) / r.height;
    return Math.round(Math.min(hi, Math.max(lo || 1, lo + f * (hi - lo))));
  };
  const set = (i, v) => setVals((a) => a.map((x, k) => (k === i ? Math.min(hi, Math.max(lo, v)) : x)));

  return (
    <div className="draw draw-bars">
      <div
        className="draw-plot"
        ref={plot}
        onPointerMove={(e) => drag.current != null && set(drag.current, valueAt(e.clientY))}
        onPointerUp={() => (drag.current = null)}
        onPointerLeave={() => (drag.current = null)}
      >
        {vals.map((v, i) => (
          <div
            key={i}
            className="draw-col"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture?.(e.pointerId);
              drag.current = i;
              set(i, valueAt(e.clientY));
            }}
            onPointerMove={(e) => drag.current === i && set(i, valueAt(e.clientY))}
            onPointerUp={() => (drag.current = null)}
          >
            <div
              className="draw-bar"
              role="slider"
              tabIndex={0}
              aria-label={t('draw.value', { n: i + 1 })}
              aria-valuemin={lo}
              aria-valuemax={hi}
              aria-valuenow={v}
              style={{ height: `${Math.max(2, ((v - lo) / (hi - lo || 1)) * 100)}%` }}
              onKeyDown={(e) => {
                const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
                if (d) {
                  e.preventDefault();
                  e.stopPropagation();
                  set(i, v + d);
                } else if (e.key === 'Home' || e.key === 'End') {
                  e.preventDefault();
                  e.stopPropagation();
                  set(i, e.key === 'Home' ? lo : hi);
                }
              }}
            >
              <span>{v}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="draw-actions">
        <button type="button" className="btn is-quiet" disabled={vals.length >= (field.maxLen ?? 24)} onClick={() => setVals((a) => [...a, Math.round((lo + hi) / 2)])}>
          {t('draw.addBar')}
        </button>
        <button type="button" className="btn is-quiet" disabled={vals.length <= (field.minLen ?? 1)} onClick={() => setVals((a) => a.slice(0, -1))}>
          {t('draw.removeBar')}
        </button>
        <button type="button" className="btn" onClick={() => onApply({ ...value, a: parseField(field, formatField(field, vals)) })}>
          {t('draw.runArray')}
        </button>
      </div>
      <p className="draw-hint">
        {t('draw.barsHint')}
        {field.sorted ? ` ${t('draw.sortedHint')}` : ''}
      </p>
    </div>
  );
}

const H = 64;

function PointsEditor({ algo, value, onApply }) {
  const t = useT();
  const key = 'cities' in (algo.input.generate?.() || {}) ? 'cities' : 'points';
  const nField = algo.input.fields.find((f) => f.key === 'n');
  const min = nField?.min ?? 3;
  const max = nField?.max ?? 40;
  const start = value[key]?.length === value.n ? value[key] : seededPoints(value.n);
  const [pts, setPts] = useState(() => start.map((p) => [...p]));
  const svg = useRef(null);

  const add = (e) => {
    if (pts.length >= max) return;
    const r = svg.current.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) / r.width) * 100);
    const y = Math.round(H - ((e.clientY - r.top) / r.height) * H);
    if (pts.some((p) => p[0] === x && p[1] === y)) return;
    setPts((a) => [...a, [Math.min(97, Math.max(3, x)), Math.min(H - 3, Math.max(3, y))]]);
  };
  const remove = (i) => pts.length > min && setPts((a) => a.filter((_, k) => k !== i));

  return (
    <div className="draw draw-points">
      <svg ref={svg} className="planeview draw-plane" viewBox={`0 0 100 ${H}`} onClick={add} role="img" aria-label={t('draw.pointsLabel', { n: pts.length })}>
        {pts.map((p, i) => (
          <circle
            key={`${p[0]},${p[1]}`}
            cx={p[0]}
            cy={H - p[1]}
            r="1.8"
            className="draw-pt"
            onClick={(e) => {
              e.stopPropagation();
              remove(i);
            }}
          />
        ))}
      </svg>
      <details className="draw-list">
        <summary>{t('draw.pointsList', { n: pts.length })}</summary>
        <ul>
          {pts.map((p, i) => (
            <li key={`${p[0]},${p[1]}`}>
              ({p[0]}, {p[1]}){' '}
              <button type="button" className="text-btn" disabled={pts.length <= min} onClick={() => remove(i)}>
                {t('draw.remove')}
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="text-btn" disabled={pts.length >= max} onClick={() => setPts((a) => [...a, [5 + Math.floor(Math.random() * 90), 5 + Math.floor(Math.random() * 54)]])}>
          {t('draw.addPoint')}
        </button>
      </details>
      <div className="draw-actions">
        <button type="button" className="btn" onClick={() => onApply({ ...value, n: pts.length, [key]: pts })}>
          {t('draw.runPoints', { n: pts.length })}
        </button>
      </div>
      <p className="draw-hint">
        {t('draw.pointsHint', { min, max })}
      </p>
    </div>
  );
}

function MazeEditor({ value, onApply }) {
  const t = useT();
  const [rows, setRows] = useState(() => (value.maze || MAZE).map((r) => r.split('')));
  const painting = useRef(null);
  const grid = useRef(null);
  const [focus, setFocus] = useState([0, 0]);
  // One tab stop for the whole grid; arrow keys move between cells.
  const move = (r, c) => {
    const nr = Math.max(0, Math.min(rows.length - 1, r));
    const nc = Math.max(0, Math.min(rows[0].length - 1, c));
    setFocus([nr, nc]);
    grid.current?.querySelector(`[data-cell="${nr},${nc}"]`)?.focus();
  };
  const toggle = (r, c, to) =>
    setRows((g) =>
      g.map((row, i) => (i !== r ? row : row.map((ch, j) => (j !== c || ch === 'S' || ch === 'G' ? ch : to ?? (ch === '#' ? '.' : '#'))))),
    );
  return (
    <div className="draw draw-maze">
      <div className="draw-grid" ref={grid} role="group" aria-label={t('draw.maze')} onPointerUp={() => (painting.current = null)} onPointerLeave={() => (painting.current = null)}>
        {rows.map((row, r) => (
          <div key={r} className="draw-row">
            {row.map((ch, c) => (
              <button
                type="button"
                key={c}
                data-cell={`${r},${c}`}
                tabIndex={focus[0] === r && focus[1] === c ? 0 : -1}
                onFocus={() => setFocus([r, c])}
                className={`draw-cell ${ch === '#' ? 'is-wall' : ''} ${ch === 'S' || ch === 'G' ? 'is-end' : ''}`}
                aria-label={t('draw.cell', { r: r + 1, c: c + 1, what: t(`draw.${ch === '#' ? 'wall' : ch === 'S' ? 'start' : ch === 'G' ? 'goal' : 'open'}`) })}
                aria-pressed={ch === '#'}
                onPointerDown={() => {
                  painting.current = ch === '#' ? '.' : '#';
                  toggle(r, c, painting.current);
                }}
                onPointerEnter={() => painting.current && toggle(r, c, painting.current)}
                onKeyDown={(e) => {
                  const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
                  if (d) {
                    e.preventDefault();
                    e.stopPropagation();
                    move(r + d[0], c + d[1]);
                  } else if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation();
                    toggle(r, c);
                  }
                }}
              >
                {ch === 'S' || ch === 'G' ? ch : ''}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="draw-actions">
        <button type="button" className="btn is-quiet" onClick={() => setRows((g) => g.map((row) => row.map((ch) => (ch === '#' ? '.' : ch))))}>
          {t('draw.clear')}
        </button>
        <button type="button" className="btn" onClick={() => onApply({ ...value, maze: rows.map((r) => r.join('')) })}>
          {t('draw.runMaze')}
        </button>
      </div>
      <p className="draw-hint">{t('draw.mazeHint')}</p>
    </div>
  );
}

export default function InputCanvas({ algo, value, onApply }) {
  const kind = drawKind(algo);
  if (kind === 'bars') return <BarsEditor algo={algo} value={value} onApply={onApply} />;
  if (kind === 'points') return <PointsEditor algo={algo} value={value} onApply={onApply} />;
  if (kind === 'maze') return <MazeEditor value={value} onApply={onApply} />;
  return null;
}
