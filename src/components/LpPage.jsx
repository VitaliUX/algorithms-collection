import { useId, useMemo, useState } from 'react';
import { BY_ID } from '../algorithms/index.js';
import { feasiblePolygon, simplex } from '../algorithms/lp.js';
import { useT } from '../lib/i18n.js';
import { Tex } from './Tex.jsx';

const r2 = (x) => Math.round(x * 100) / 100;
const link = (id) => (BY_ID[id] ? <a href={`#/a/${id}`}>{BY_ID[id].name}</a> : null);

// The Wyndor Glass factory: x doors, y windows; plants 1 and 2 are fixed,
// plant 3's hours come from the slider.
const rowsFor = (b3) => [
  [1, 0, 4],
  [0, 2, 12],
  [3, 2, b3],
];

function Plot({ rows, c, best }) {
  const t = useT();
  const W = 320;
  const H = 230;
  const X = 7;
  const Y = 10;
  const pad = { l: 34, b: 30, t: 10, r: 12 };
  const sx = (x) => pad.l + (x / X) * (W - pad.l - pad.r);
  const sy = (y) => H - pad.b - (y / Y) * (H - pad.b - pad.t);
  const poly = feasiblePolygon(rows, 50);
  const z = c[0] * best[0] + c[1] * best[1];
  // Equal-profit line through the best corner, clipped to the drawing.
  const ends = [];
  if (c[1]) [0, X].forEach((x) => ends.push([x, (z - c[0] * x) / c[1]]));
  if (c[0]) [0, Y].forEach((y) => ends.push([(z - c[1] * y) / c[0], y]));
  const inBox = ends.filter(([x, y]) => x >= -1e-9 && y >= -1e-9 && x <= X + 1e-9 && y <= Y + 1e-9);
  return (
    <svg className="lp-plot" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('lp.chart')}>
      {[0, 2, 4, 6].map((x) => (
        <text key={`x${x}`} className="lp-tick" x={sx(x)} y={H - pad.b + 14} textAnchor="middle">
          {x}
        </text>
      ))}
      {[0, 2, 4, 6, 8, 10].map((y) => (
        <text key={`y${y}`} className="lp-tick" x={pad.l - 8} y={sy(y)} dy="0.35em" textAnchor="end">
          {y}
        </text>
      ))}
      <line className="lp-axis" x1={sx(0)} y1={sy(0)} x2={sx(X)} y2={sy(0)} />
      <line className="lp-axis" x1={sx(0)} y1={sy(0)} x2={sx(0)} y2={sy(Y)} />
      <text className="lp-axis-name" x={sx(X)} y={H - 4} textAnchor="end">
        {t('lp.axisX')}
      </text>
      <text className="lp-axis-name" x={pad.l + 4} y={pad.t + 4} dy="0.7em">
        {t('lp.axisY')}
      </text>
      <polygon className="lp-region" points={poly.map(([x, y]) => `${sx(Math.min(x, X))},${sy(Math.min(y, Y))}`).join(' ')} />
      {inBox.length >= 2 && <line className="lp-level" x1={sx(inBox[0][0])} y1={sy(inBox[0][1])} x2={sx(inBox[inBox.length - 1][0])} y2={sy(inBox[inBox.length - 1][1])} />}
      {poly.map(([x, y], i) => (
        <circle key={i} className="lp-corner" cx={sx(x)} cy={sy(y)} r="3" />
      ))}
      <circle className="lp-best" cx={sx(best[0])} cy={sy(best[1])} r="6" />
    </svg>
  );
}

function Slider({ label, value, min, max, onChange }) {
  const id = useId();
  return (
    <div className="lp-slider">
      <label htmlFor={id}>
        {label} <output htmlFor={id}>{value}</output>
      </label>
      <input id={id} type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

export default function LpPage() {
  const t = useT();
  const [c1, setC1] = useState(3);
  const [c2, setC2] = useState(5);
  const [b3, setB3] = useState(18);
  const rows = rowsFor(b3);
  const sol = useMemo(() => simplex([c1, c2], rows.map((r) => [r[0], r[1]]), rows.map((r) => r[2])), [c1, c2, b3]); // eslint-disable-line react-hooks/exhaustive-deps
  const [y1, y2, y3] = sol.duals.map(r2);
  const rent = r2(4 * sol.duals[0] + 12 * sol.duals[1] + b3 * sol.duals[2]);
  const B = (k) => <strong>{t(k)}</strong>;

  return (
    <div className="lp-page">
      <header className="page-head">
        <h1>{t('lp.title')}</h1>
        <p className="page-lede">{t('lp.lede')}</p>
      </header>

      <section className="lb-section" aria-labelledby="lp-what">
        <h2 id="lp-what">{t('lp.whatTitle')}</h2>
        <p>{t('lp.whatP')}</p>
        <Tex block>{`\\max\\ ${c1}x + ${c2}y \\quad \\text{s.t.}\\quad x \\le 4,\\ \\ 2y \\le 12,\\ \\ 3x + 2y \\le ${b3},\\ \\ x, y \\ge 0`}</Tex>
        <div className="lp-demo">
          <Plot rows={rows} c={[c1, c2]} best={sol.x} />
          <div className="lp-side">
            <Slider label={t('lp.c1')} value={c1} min={1} max={9} onChange={setC1} />
            <Slider label={t('lp.c2')} value={c2} min={1} max={9} onChange={setC2} />
            <Slider label={t('lp.b3')} value={b3} min={10} max={30} onChange={setB3} />
            <div aria-live="polite">
              <p className="lp-best-text">{t('lp.best', { x: r2(sol.x[0]), y: r2(sol.x[1]), z: r2(sol.z) })}</p>
              <p>{t('lp.prices', { y1, y2, y3 })}</p>
              <p className="lp-check">{t('lp.check', { rent })}</p>
            </div>
          </div>
        </div>
        <p>{t.rich('lp.geomP', { simplex: <a href="#/a/simplex">{t('lp.simplexName')}</a> })}</p>
      </section>

      <section className="lb-section" aria-labelledby="lp-dual">
        <h2 id="lp-dual">{t('lp.dualTitle')}</h2>
        <p>{t.rich('lp.dualP1', { y1: <Tex>{'y_1'}</Tex>, y2: <Tex>{'y_2'}</Tex>, y3: <Tex>{'y_3'}</Tex> })}</p>
        <Tex block>{`\\min\\ 4y_1 + 12y_2 + ${b3}y_3 \\quad \\text{s.t.}\\quad y_1 + 3y_3 \\ge ${c1},\\ \\ 2y_2 + 2y_3 \\ge ${c2},\\ \\ y \\ge 0`}</Tex>
        <p>{t('lp.dualP2')}</p>
        <Tex block>{'c^{\\mathsf T} x \\;\\le\\; b^{\\mathsf T} y \\quad \\text{(weak)}, \\qquad c^{\\mathsf T} x^* = b^{\\mathsf T} y^* \\quad \\text{(strong)}, \\qquad y_i^* \\,(b_i - a_i x^*) = 0'}</Tex>
      </section>

      <section className="lb-section" aria-labelledby="lp-faces">
        <h2 id="lp-faces">{t('lp.facesTitle')}</h2>
        <ul className="lb-list">
          <li>{t.rich('lp.flow', { b: B('lp.flowB'), link: link('edmonds-karp') })}</li>
          <li>{t.rich('lp.match', { b: B('lp.matchB'), link: link('bipartite-matching') })}</li>
          <li>{t.rich('lp.games', { b: B('lp.gamesB') })}</li>
        </ul>
      </section>

      <section className="lb-section" aria-labelledby="lp-solve">
        <h2 id="lp-solve">{t('lp.solveTitle')}</h2>
        <p>{t.rich('lp.solveP', { simplex: <a href="#/a/simplex">{t('lp.simplexName')}</a>, np: <a href="#/np">{t('np.title')}</a> })}</p>
      </section>
    </div>
  );
}
