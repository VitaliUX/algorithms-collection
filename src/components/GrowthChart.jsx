import { useT } from '../lib/i18n.js';
import { useMemo, useState } from 'react';
import { CLASSES } from '../lib/complexity.js';

const X_MAX = 16;
const Y_MAX = 64;
const LABELS = {
  const: '1',
  loglog: 'log log n',
  subquad: 'n¹·⁵⁸',
  subcubic: 'n²·⁸¹',
  log: 'log n',
  sqrt: '√n',
  linear: 'n',
  nlogn: 'n log n',
  quad: 'n²',
  cubic: 'n³',
  exp: '2ⁿ',
  fact: 'n!',
};

// Smooth x! for the curve: Stirling's series for Γ(x + 1).
const fact = (x) => Math.sqrt(2 * Math.PI * x) * (x / Math.E) ** x * (1 + 1 / (12 * x) + 1 / (288 * x * x));

function curve(c, sx, sy) {
  const f = c.key === 'fact' ? fact : c.f;
  const pts = [];
  let exit = null;
  for (let x = 1; x <= X_MAX + 1e-9; x += 0.05) {
    const y = f(x);
    if (y > Y_MAX) {
      // Find where the curve crosses the top edge, so the line reaches it and
      // the label can sit right above that point.
      let lo = pts.length ? pts[pts.length - 1].x : 1;
      let hi = x;
      for (let k = 0; k < 30; k++) {
        const mid = (lo + hi) / 2;
        if (f(mid) > Y_MAX) hi = mid;
        else lo = mid;
      }
      exit = { x: lo, y: Y_MAX };
      pts.push(exit);
      break;
    }
    pts.push({ x, y });
  }
  const end = exit || pts[pts.length - 1];
  return { d: pts.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(''), end, top: !!exit };
}

// Place labels as close as possible to where their curves end without
// overlapping: labels that collide form a group centred on their curves' mean
// position, so each label moves as little as it can.
function spread(items, gap, min, max) {
  const groups = [];
  for (const it of [...items].sort((a, b) => a.want - b.want)) {
    groups.push({ items: [it], start: it.want });
    for (;;) {
      const g = groups[groups.length - 1];
      const prev = groups[groups.length - 2];
      g.start = Math.min(Math.max(g.start, min), max - (g.items.length - 1) * gap);
      if (!prev || prev.start + prev.items.length * gap <= g.start) break;
      const merged = [...prev.items, ...g.items];
      const mean = merged.reduce((s, m) => s + m.want, 0) / merged.length;
      groups.splice(-2, 2, { items: merged, start: mean - ((merged.length - 1) * gap) / 2 });
    }
  }
  for (const g of groups) g.items.forEach((it, k) => (it.at = g.start + k * gap));
}

// The region between a lower and an upper bound curve, clipped at the top.
function bandPath(lo, hi, sx, sy) {
  const flo = lo.key === 'fact' ? fact : lo.f;
  const fhi = hi.key === 'fact' ? fact : hi.f;
  const top = [];
  const bottom = [];
  for (let x = 1; x <= X_MAX + 1e-9; x += 0.05) {
    const yl = Math.min(flo(x), Y_MAX);
    if (yl >= Y_MAX) break;
    top.push(`${sx(x).toFixed(1)},${sy(Math.min(fhi(x), Y_MAX)).toFixed(1)}`);
    bottom.push(`${sx(x).toFixed(1)},${sy(yl).toFixed(1)}`);
  }
  return top.length ? `M${top.join('L')}L${bottom.reverse().join('L')}Z` : null;
}

// `band` ({ low, mid, high } class keys) marks one algorithm's best-case (Ω),
// average-case (Θ, or O when that case has no tight bound) and worst-case (O)
// curves and shades every running time between best and worst.
export default function GrowthChart({ highlight, band, onSelect, size = 'small', compact = false, title }) {
  const t = useT();
  const [hover, setHover] = useState(null);
  const hero = size === 'hero' && !compact;
  const W = hero ? 960 : 360;
  const H = hero ? 440 : 220;
  const pad = hero ? { l: 44, r: 92, t: 40, b: 40 } : { l: 30, r: band ? 76 : 58, t: 26, b: 28 };
  const sx = (x) => pad.l + ((x - 1) / (X_MAX - 1)) * (W - pad.l - pad.r);
  const sy = (y) => H - pad.b - (y / Y_MAX) * (H - pad.t - pad.b);
  const focus = hover ? [hover] : [highlight, band?.low, band?.mid, band?.high].flat().filter(Boolean);
  const byKey = (k) => CLASSES.find((c) => c.key === k && c.f);
  const lo = band && byKey(band.low);
  const hi = band && byKey(band.high);
  const tight = lo && hi && lo === hi;
  const area = lo && hi && !tight && hi.f(X_MAX) > lo.f(X_MAX) ? bandPath(lo, hi, sx, sy) : null;
  // Every bound that lands on a curve is named on it, so a tight bound reads Ω Θ O.
  const mark = (key) => {
    if (!band) return '';
    const s = [];
    if (lo && key === lo.key) s.push('Ω');
    if (band.mid && key === band.mid) s.push(band.midSym || 'Θ');
    if (hi && key === hi.key) s.push('O');
    return s.length ? `${s.join('\u2009')} ` : '';
  };

  const series = useMemo(() => {
    const list = CLASSES.filter((c) => c.f).map((c) => ({ c, ...curve(c, sx, sy) }));
    const edge = sx(X_MAX);
    const right = list.filter((s) => !s.top).map((s) => ({ s, want: sy(s.end.y) }));
    const top = list.filter((s) => s.top).map((s) => ({ s, want: sx(s.end.x) }));
    spread(right, hero ? 19 : 13, pad.t, H - pad.b + (hero ? 6 : 4));
    // Labels that carry Ω/Θ/O marks are wider, so the top row gets more room.
    spread(top, hero ? 40 : band ? 40 : 26, pad.l + 12, W - pad.r);
    const gapX = hero ? 18 : 12;
    right.forEach((r) => {
      const moved = Math.abs(r.at - r.want) > 2;
      r.s.label = { x: edge + (moved ? gapX : 6), y: r.at, anchor: 'start' };
      r.s.leader = moved ? { x1: edge + 2, y1: r.want, x2: edge + gapX - 3, y2: r.at } : null;
    });
    // Top labels sit just above the point where their curve leaves the chart;
    // a moved label is lifted a little to make room for its leader line.
    const lift = hero ? 22 : 16;
    top.forEach((t) => {
      const moved = Math.abs(t.at - t.want) > 2;
      const y = pad.t - (moved ? lift : hero ? 12 : 9);
      t.s.label = { x: t.at, y, anchor: 'middle' };
      t.s.leader = moved ? { x1: t.want, y1: pad.t - 2, x2: t.at, y2: y + (hero ? 9 : 7) } : null;
    });
    return list;
  }, [W, H]); // eslint-disable-line react-hooks/exhaustive-deps

  const ticks = [1, 4, 8, 12, 16];
  return (
    <figure className={`growth growth-${size} ${compact ? 'is-compact' : ''}`}>
      <svg viewBox={`0 0 ${W} ${H}`} role={onSelect ? 'group' : 'img'} aria-label={title || t('chart.title')}>
        <g className="growth-grid">
          {[0, 16, 32, 48, 64].map((y) => (
            <g key={y}>
              <line x1={pad.l} x2={W - pad.r} y1={sy(y)} y2={sy(y)} />
              <text x={pad.l - 8} y={sy(y)} dy="0.35em" textAnchor="end">
                {y}
              </text>
            </g>
          ))}
          {ticks.map((x) => (
            <text key={x} x={sx(x)} y={H - pad.b + (hero ? 22 : 16)} textAnchor="middle">
              {x}
            </text>
          ))}
          <text x={W - pad.r} y={H - pad.b + (hero ? 22 : 16)} dx={hero ? 18 : 12} className="axis-name">
            n
          </text>
        </g>
        {area && <path className="growth-band" d={area} style={{ '--c': `var(--c-${band.high})` }} />}
        {series.map(({ c, d, label, leader }, i) => {
          const on = focus.includes(c.key);
          const dim = focus.length > 0 && !on;
          const props = onSelect
            ? {
                role: 'link',
                tabIndex: 0,
                'aria-label': `${c.name}, ${LABELS[c.key]}`,
                onClick: () => onSelect(c.key),
                onKeyDown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(c.key)),
                onMouseEnter: () => setHover(c.key),
                onMouseLeave: () => setHover(null),
                onFocus: () => setHover(c.key),
                onBlur: () => setHover(null),
              }
            : {};
          return (
            <g key={c.key} className={`growth-series ${on ? 'is-on' : ''} ${dim ? 'is-dim' : ''} ${onSelect ? 'is-link' : ''}`} style={{ '--c': `var(--c-${c.key})`, '--i': i }} {...props}>
              <path className="growth-hit" d={d} />
              <path className="growth-line" d={d} pathLength="1" />
              {leader && <line className="growth-leader" {...leader} />}
              <text className="growth-label" x={label.x} y={label.y} dy="0.35em" textAnchor={label.anchor}>
                {mark(c.key)}
                {LABELS[c.key]}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
