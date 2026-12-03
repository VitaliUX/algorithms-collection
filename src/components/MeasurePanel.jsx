import { useT } from '../lib/i18n.js';
import { useEffect, useRef, useState } from 'react';
import { fitFor, fitConstant, slope } from '../lib/measure.js';
import { CLASS_BY_KEY } from '../lib/complexity.js';
import { Tex, RichText } from './Tex.jsx';

export function useMeasure(algo) {
  const t = useT();
  const [points, setPoints] = useState([]);
  const [state, setState] = useState('idle');
  const [error, setError] = useState(null);
  const worker = useRef(null);
  const job = useRef(0);

  useEffect(() => {
    setPoints([]);
    setState('idle');
    setError(null);
    return () => worker.current?.terminate();
  }, [algo.id]);

  const start = () => {
    if (!algo.scale || algo.scale.none) return;
    worker.current?.terminate();
    worker.current = new Worker(new URL('../lib/measure.worker.js', import.meta.url), { type: 'module' });
    const my = ++job.current;
    setPoints([]);
    setError(null);
    setState('running');
    worker.current.onmessage = (e) => {
      if (e.data.job !== my) return;
      if (e.data.point) setPoints((p) => [...p, e.data.point]);
      if (e.data.done) setState('done');
      if (e.data.error) {
        setError(e.data.error);
        setState('idle');
      }
    };
    worker.current.onerror = (e) => {
      setError(e.message || t('m.crashed'));
      setState('idle');
    };
    worker.current.postMessage({ id: algo.id, job: my });
  };
  return { points, state, error, start };
}

const fmtN = (v) => (v >= 1e6 ? v.toExponential(1).replace('e+', 'e') : v >= 100 ? Math.round(v).toLocaleString('en-US') : String(Math.round(v * 100) / 100));

function LogLogChart({ series }) {
  const t = useT();
  const W = 560;
  const H = 300;
  const pad = { l: 56, r: 18, t: 16, b: 40 };
  const all = series.flatMap((s) => s.points);
  if (!all.length) return null;
  const fits = series.map((s) => {
    const f = fitFor(s.algo);
    const c = f ? fitConstant(s.points, f) : null;
    return { f, c };
  });
  const xs = all.map((p) => Math.max(p.n, 1));
  const ys = [...all.map((p) => p.value), ...series.flatMap((s, i) => (fits[i].c ? s.points.map((p) => fits[i].c * fits[i].f(Math.max(p.n, 1))) : []))].filter((v) => v > 0);
  let [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  let [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  if (x1 === x0) x1 = x0 * 2;
  if (y1 / y0 < 4) {
    y0 /= 2;
    y1 *= 2;
  }
  const lx = (v) => Math.log10(v);
  const sx = (v) => pad.l + ((lx(v) - lx(x0)) / (lx(x1) - lx(x0))) * (W - pad.l - pad.r);
  const sy = (v) => H - pad.b - ((lx(v) - lx(y0)) / (lx(y1) - lx(y0))) * (H - pad.t - pad.b);
  const decades = [];
  for (let e = Math.floor(lx(y0)); e <= Math.ceil(lx(y1)); e++) if (10 ** e >= y0 / 1.01 && 10 ** e <= y1 * 1.01) decades.push(10 ** e);
  const xTicks = [...new Set(series.flatMap((s) => s.points.map((p) => p.n)))].filter((n) => n > 0);
  return (
    <svg className="loglog" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('m.chart')}>
      <g className="loglog-grid">
        {decades.map((d) => (
          <g key={d}>
            <line x1={pad.l} x2={W - pad.r} y1={sy(d)} y2={sy(d)} />
            <text x={pad.l - 8} y={sy(d)} dy="0.35em" textAnchor="end">
              {fmtN(d)}
            </text>
          </g>
        ))}
        {xTicks.map((n) => (
          <text key={n} x={sx(n)} y={H - pad.b + 18} textAnchor="middle">
            {fmtN(n)}
          </text>
        ))}
      </g>
      {series.map((s, i) => {
        const { f, c } = fits[i];
        const pts = s.points.filter((p) => p.value > 0 && p.n > 0);
        const fitPath =
          c && pts.length > 1
            ? Array.from({ length: 41 }, (_, k) => {
                const n = Math.exp(Math.log(pts[0].n) + (k / 40) * (Math.log(pts[pts.length - 1].n) - Math.log(pts[0].n)));
                const v = c * f(n);
                return v > 0 ? `${k ? 'L' : 'M'}${sx(n).toFixed(1)},${sy(Math.min(Math.max(v, y0), y1)).toFixed(1)}` : '';
              }).join('')
            : null;
        return (
          <g key={s.algo.id} style={{ '--c': s.color }}>
            {fitPath && <path className="loglog-fit" d={fitPath} />}
            {pts.length > 1 && <path className="loglog-line" d={pts.map((p, k) => `${k ? 'L' : 'M'}${sx(p.n)},${sy(p.value)}`).join('')} />}
            {pts.map((p) => (
              <circle key={p.n} className="loglog-pt" cx={sx(p.n)} cy={sy(p.value)} r="4" />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

export default function MeasurePanel({ series }) {
  const t = useT();
  const unavailable = series.filter((s) => !s.algo.scale || s.algo.scale.none);
  const runnable = series.filter((s) => s.algo.scale && !s.algo.scale.none);
  const running = runnable.some((s) => s.m.state === 'running');
  const done = runnable.length && runnable.every((s) => s.m.state === 'done');
  const anyPoints = runnable.some((s) => s.m.points.length);
  const single = series.length === 1 ? series[0] : null;
  const label = (s) => s.algo.scale?.label || t('m.steps');

  return (
    <section className="measure" aria-labelledby="measure-title">
      <div className="measure-head">
        <div>
          <h2 id="measure-title">{t('algo.measured')}</h2>
          <p className="measure-lede">
            {t.rich('m.lede', { nk: <Tex>{'n^k'}</Tex>, k: <Tex>k</Tex> })}
          </p>
        </div>
        {runnable.length > 0 && (
          <button type="button" className="btn" onClick={() => runnable.forEach((s) => s.m.start())} disabled={running}>
            {running ? t('m.running') : done ? t('m.again') : t('m.start')}
          </button>
        )}
      </div>
      {unavailable.map((s) => (
        <p key={s.algo.id} className="measure-note">
          {series.length > 1 && <strong>{s.algo.name}: </strong>}
          {s.algo.scale?.none || t('m.none')}
        </p>
      ))}
      {runnable.some((s) => s.m.error) && <p className="measure-note is-error">{t('m.stopped', { msg: runnable.find((s) => s.m.error).m.error })}</p>}
      {anyPoints ? (
        <div className="measure-body">
          <figure className="measure-chart">
            <LogLogChart series={runnable.map((s) => ({ algo: s.algo, color: s.color, points: s.m.points }))} />
            <figcaption>
              <span>
                {t('m.axes', { x: single?.algo.scale.xLabel || t('m.inputSize'), y: single ? label(single) : t('m.work') })}
              </span>
              {series.length > 1 && (
                <span className="measure-legend">
                  {runnable.map((s) => (
                    <span key={s.algo.id} style={{ '--c': s.color }}>
                      <i aria-hidden="true" /> {s.algo.name}
                    </span>
                  ))}
                </span>
              )}
            </figcaption>
          </figure>
          <div className="measure-tables">
            {runnable.map((s) => {
              const f = fitFor(s.algo);
              const pts = s.m.points;
              const last = pts.length > 1 ? slope(pts[pts.length - 2], pts[pts.length - 1]) : null;
              const first = pts.length > 2 ? slope(pts[0], pts[1]) : null;
              const runaway = last != null && first != null && last > first + 1.5;
              return (
                <div key={s.algo.id} className="measure-table" style={{ '--c': s.color }}>
                  {series.length > 1 && <h3>{s.algo.name}</h3>}
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">n</th>
                        <th scope="col" className="num">
                          {label(s)}
                        </th>
                        {f && (
                          <th scope="col" className="num">
                            {t('m.predicted')}
                          </th>
                        )}
                        <th scope="col" className="num">
                          {t('m.slope')}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {pts.map((p, k) => {
                        const sl = k ? slope(pts[k - 1], p) : null;
                        return (
                          <tr key={p.n}>
                            <td>{fmtN(p.n)}</td>
                            <td className="num">{fmtN(p.value)}</td>
                            {f && <td className="num">{f(Math.max(p.n, 1)) > 0 ? (p.value / f(Math.max(p.n, 1))).toFixed(2) : '—'}</td>}
                            <td className="num">{sl == null ? '' : sl.toFixed(2)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {s.m.state === 'done' && (
                    <p className="measure-read">
                      {last != null &&
                        (runaway ? (
                          <>
                            {t.rich('m.runaway', { a: first.toFixed(1), b: <strong>{last.toFixed(1)}</strong> })}{' '}
                          </>
                        ) : (
                          <>
                            {t.rich('m.last', { s: <strong>{last.toFixed(2)}</strong>, tex: <Tex>{`n^{${last.toFixed(2)}}`}</Tex> })}{' '}
                          </>
                        ))}
                      {f && `${t('m.steady')} `}
                      {s.algo.scale.note && <RichText>{s.algo.scale.note}</RichText>}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        runnable.length > 0 && (
          <p className="measure-empty">
            {single
              ? t('m.sizes', { x: single.algo.scale.xLabel || 'n', sizes: single.algo.scale.sizes.map(fmtN).join(', ') })
              : t('m.both')}{' '}
            {single && t.rich('m.expected', { tex: <Tex>{CLASS_BY_KEY[single.algo.cls].tex}</Tex> })}
          </p>
        )
      )}
    </section>
  );
}
