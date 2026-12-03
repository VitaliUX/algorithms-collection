import { useState } from 'react';
import { BY_ID } from '../algorithms/index.js';
import { useT } from '../lib/i18n.js';
import { Tex } from './Tex.jsx';

// Karp-style reductions: an arrow A → B means A reduces to B (B is at least as hard).
const PROBLEMS = [
  { key: 'sat', x: 70, y: 150 },
  { key: '3sat', x: 215, y: 150 },
  { key: 'is', x: 370, y: 50, algo: null },
  { key: 'color', x: 370, y: 125, algo: 'graph-coloring' },
  { key: 'subset', x: 370, y: 200, algo: 'subset-sum' },
  { key: 'ham', x: 370, y: 275 },
  { key: 'vc', x: 535, y: 20, algo: 'vertex-cover-approx' },
  { key: 'clique', x: 535, y: 90 },
  { key: 'knap', x: 535, y: 200, algo: 'knapsack-01' },
  { key: 'tsp', x: 535, y: 275, algo: 'tsp-brute-force' },
  { key: 'setcover', x: 700, y: 20, algo: 'set-cover-greedy' },
];
const ARROWS = [
  ['sat', '3sat'],
  ['3sat', 'is'],
  ['3sat', 'color'],
  ['3sat', 'subset'],
  ['3sat', 'ham'],
  ['is', 'vc'],
  ['is', 'clique'],
  ['vc', 'setcover'],
  ['subset', 'knap'],
  ['ham', 'tsp'],
];
const BY_KEY = Object.fromEntries(PROBLEMS.map((p) => [p.key, p]));
const BW = 126;
const BH = 34;

function ReductionMap({ selected, onSelect }) {
  const t = useT();
  return (
    <svg className="np-map" viewBox="0 0 780 300" role="group" aria-label={t('np.mapLabel')}>
      <defs>
        <marker id="np-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" />
        </marker>
      </defs>
      {ARROWS.map(([a, b]) => {
        const p = BY_KEY[a];
        const q = BY_KEY[b];
        const on = selected === a || selected === b;
        return <line key={`${a}-${b}`} className={`np-arrow ${on ? 'is-on' : ''}`} x1={p.x + BW / 2} y1={p.y} x2={q.x - BW / 2 - 2} y2={q.y} markerEnd="url(#np-arrow)" />;
      })}
      {PROBLEMS.map((p) => (
        <g
          key={p.key}
          className={`np-node ${selected === p.key ? 'is-on' : ''}`}
          role="button"
          tabIndex={0}
          aria-pressed={selected === p.key}
          aria-label={t(`np.p.${p.key}.name`)}
          onClick={() => onSelect(p.key)}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onSelect(p.key))}
        >
          <rect x={p.x - BW / 2} y={p.y - BH / 2} width={BW} height={BH} rx="8" />
          <text x={p.x} y={p.y} dy="0.35em" textAnchor="middle" {...(t(`np.p.${p.key}.name`).length > 15 ? { textLength: BW - 14, lengthAdjust: 'spacingAndGlyphs' } : {})}>
            {t(`np.p.${p.key}.name`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

// A hexagon with two chords: small enough to reason about by eye.
const DEMO_NODES = [
  ['1', 70, 20],
  ['2', 130, 20],
  ['3', 160, 72],
  ['4', 130, 124],
  ['5', 70, 124],
  ['6', 40, 72],
];
const DEMO_EDGES = [['1', '2'], ['2', '3'], ['3', '4'], ['4', '5'], ['5', '6'], ['6', '1'], ['1', '4'], ['2', '5']];

function CoverDemo() {
  const t = useT();
  const [s, setS] = useState(() => new Set(['1', '3', '5']));
  const toggle = (id) =>
    setS((old) => {
      const next = new Set(old);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const independent = DEMO_EDGES.every(([a, b]) => !(s.has(a) && s.has(b)));
  const rest = DEMO_NODES.map(([id]) => id).filter((id) => !s.has(id));
  const covers = DEMO_EDGES.every(([a, b]) => !s.has(a) || !s.has(b));
  const pos = Object.fromEntries(DEMO_NODES.map(([id, x, y]) => [id, [x, y]]));
  return (
    <div className="np-demo">
      <svg className="np-demo-graph" viewBox="0 0 200 144" role="img" aria-label={t('np.demoLabel')}>
        {DEMO_EDGES.map(([a, b]) => (
          <line key={a + b} className={`np-demo-edge ${s.has(a) && s.has(b) ? 'is-bad' : ''}`} x1={pos[a][0]} y1={pos[a][1]} x2={pos[b][0]} y2={pos[b][1]} />
        ))}
        {DEMO_NODES.map(([id, x, y]) => (
          <g key={id} className={`np-demo-node ${s.has(id) ? 'is-in' : 'is-out'}`}>
            <circle cx={x} cy={y} r="13" />
            <text x={x} y={y} dy="0.35em" textAnchor="middle">
              {id}
            </text>
          </g>
        ))}
      </svg>
      <div className="np-demo-side">
        <fieldset className="np-demo-pick">
          <legend>{t('np.demoPick')}</legend>
          {DEMO_NODES.map(([id]) => (
            <button key={id} type="button" className={`chip-btn ${s.has(id) ? 'is-on' : ''}`} aria-pressed={s.has(id)} onClick={() => toggle(id)}>
              {id}
            </button>
          ))}
        </fieldset>
        <p className="np-demo-sets">
          <Tex>{`S = \\{${[...s].sort().join(', ')}\\}`}</Tex>
          <br />
          <Tex>{`V \\setminus S = \\{${rest.join(', ')}\\}`}</Tex>
        </p>
        <ul className="np-demo-status" aria-live="polite">
          <li className={independent ? 'is-yes' : 'is-no'}>{t(independent ? 'np.isYes' : 'np.isNo')}</li>
          <li className={covers ? 'is-yes' : 'is-no'}>{t(covers ? 'np.vcYes' : 'np.vcNo')}</li>
        </ul>
      </div>
    </div>
  );
}

const link = (id) => (BY_ID[id] ? <a href={`#/a/${id}`}>{BY_ID[id].name}</a> : null);

export default function NpPage() {
  const t = useT();
  const [selected, setSelected] = useState('vc');
  const sel = BY_KEY[selected];
  const parent = ARROWS.find(([, b]) => b === selected)?.[0];
  const B = (k) => <strong>{t(k)}</strong>;

  return (
    <div className="np-page">
      <header className="page-head">
        <h1>{t('np.title')}</h1>
        <p className="page-lede">{t('np.lede')}</p>
      </header>

      <section className="lb-section" aria-labelledby="np-check">
        <h2 id="np-check">{t('np.checkTitle')}</h2>
        <p>{t.rich('np.checkP1', { p: <strong>P</strong>, np: <strong>NP</strong> })}</p>
        <p>{t.rich('np.checkP2', { link: link('subset-sum') })}</p>
      </section>

      <section className="lb-section" aria-labelledby="np-red">
        <h2 id="np-red">{t('np.redTitle')}</h2>
        <p>{t.rich('np.redP', { a: <em>A</em>, b: <em>B</em> })}</p>
        <div className="lb-demo">
          <ReductionMap selected={selected} onSelect={setSelected} />
          <div className="np-detail" aria-live="polite">
            <h3>{t(`np.p.${selected}.name`)}</h3>
            <p>{t(`np.p.${selected}.what`)}</p>
            <p className="np-how">
              {parent ? t('np.from', { p: t(`np.p.${parent}.name`) }) : null} {t(`np.p.${selected}.how`)}
            </p>
            {sel.algo && <p className="np-onsite">{t.rich('np.onSite', { link: link(sel.algo) })}</p>}
          </div>
        </div>
      </section>

      <section className="lb-section" aria-labelledby="np-demo">
        <h2 id="np-demo">{t('np.demoTitle')}</h2>
        <p>{t('np.demoP')}</p>
        <CoverDemo />
      </section>

      <section className="lb-section" aria-labelledby="np-live">
        <h2 id="np-live">{t('np.liveTitle')}</h2>
        <p>{t('np.liveIntro')}</p>
        <ul className="lb-list">
          <li>{t.rich('np.exact', { b: B('np.exactB'), a1: link('tsp-brute-force'), a2: link('held-karp'), a3: link('sudoku-backtracking') })}</li>
          <li>{t.rich('np.pseudo', { b: B('np.pseudoB'), a1: link('knapsack-01'), a2: link('subset-sum') })}</li>
          <li>{t.rich('np.approx', { b: B('np.approxB'), a1: link('vertex-cover-approx'), a2: link('set-cover-greedy'), a3: link('tsp-mst-approx') })}</li>
          <li>{t.rich('np.special', { b: B('np.specialB'), a1: link('tarjan-scc'), a2: link('edmonds-karp') })}</li>
        </ul>
      </section>

      <section className="lb-section" aria-labelledby="np-ratio">
        <h2 id="np-ratio">{t('np.ratioTitle')}</h2>
        <p>{t('np.ratioIntro')}</p>
        <div className="lb-table-wrap" tabIndex={0} role="group" aria-label={t('np.ratioTitle')}>
          <table className="lb-table np-table">
            <thead>
              <tr>
                <th scope="col">{t('np.colProblem')}</th>
                <th scope="col">{t('np.colAlgo')}</th>
                <th scope="col">{t('np.colRatio')}</th>
                <th scope="col">{t('np.colLimit')}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">{t('np.p.vc.name')}</th>
                <td>{link('vertex-cover-approx')}</td>
                <td>
                  <Tex>2</Tex>
                </td>
                <td>{t.rich('np.r.vcLimit', { a: <Tex>{'\\sqrt{2}'}</Tex>, b: <Tex>2</Tex> })}</td>
              </tr>
              <tr>
                <th scope="row">{t('np.p.setcover.name')}</th>
                <td>{link('set-cover-greedy')}</td>
                <td>
                  <Tex>{'H(s) \\le \\ln s + 1'}</Tex>
                </td>
                <td>
                  <Tex>{'(1 - \\varepsilon) \\ln n'}</Tex>
                </td>
              </tr>
              <tr>
                <th scope="row">{t('np.r.mtsp')}</th>
                <td>
                  {link('tsp-mst-approx')}; {t('np.r.christofides')}
                </td>
                <td>
                  <Tex>{'2;\\ 1.5'}</Tex>
                </td>
                <td>
                  <Tex>{'123/122'}</Tex>
                </td>
              </tr>
              <tr>
                <th scope="row">{t('np.r.gtsp')}</th>
                <td>—</td>
                <td>{t('np.r.none')}</td>
                <td>{t('np.r.none')}</td>
              </tr>
              <tr>
                <th scope="row">{t('np.p.knap.name')}</th>
                <td>{t('np.r.fptas')}</td>
                <td>
                  <Tex>{'1 + \\varepsilon'}</Tex>
                </td>
                <td>
                  <Tex>{'1 + \\varepsilon'}</Tex>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
