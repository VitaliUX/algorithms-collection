import { useMemo, useState } from 'react';
import { BY_ID } from '../algorithms/index.js';
import { PRESETS, levels, recurrenceTex, solve, fTex, fmtNum } from '../lib/master.js';
import { useT } from '../lib/i18n.js';
import { L } from '../lib/content.js';
import { Tex, RichText } from './Tex.jsx';

const big = (x) => (x >= 1e6 ? x.toExponential(2).replace('e+', ' × 10^') : x >= 100 ? Math.round(x).toLocaleString('en-US') : fmtNum(Math.round(x * 100) / 100));

function Tree({ rows, a, b }) {
  const t = useT();
  const W = 640;
  const rowH = 46;
  const H = rows.length * rowH + 8;
  const maxTotal = Math.max(...rows.map((r) => r.total));
  const treeW = 430;
  return (
    <svg className="rtree" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('master.treeLabel', { n: rows.length })}>
      {rows.map((r, i) => {
        const y = 8 + i * rowH + rowH / 2;
        const drawn = r.nodes <= 32;
        const count = drawn ? r.nodes : 0;
        const gap = treeW / Math.max(count, 1);
        const rad = Math.min(14, Math.max(3, gap / 2 - 1.5));
        const barW = maxTotal ? (r.total / maxTotal) * 150 : 0;
        return (
          <g key={i} className="rtree-level">
            {drawn ? (
              Array.from({ length: count }, (_, k) => {
                const cx = gap * (k + 0.5);
                const parent = i > 0 && rows[i - 1].nodes <= 32 ? Math.floor(k / a) : null;
                const pg = treeW / Math.max(rows[i - 1]?.nodes || 1, 1);
                return (
                  <g key={k}>
                    {parent != null && <line x1={pg * (parent + 0.5)} y1={y - rowH + rad} x2={cx} y2={y - rad} className="rtree-edge" />}
                    <circle cx={cx} cy={y} r={rad} className="rtree-node" />
                    {rad >= 9 && (
                      <text x={cx} y={y} dy="0.35em" className="rtree-label">
                        {big(r.size)}
                      </text>
                    )}
                  </g>
                );
              })
            ) : (
              <g>
                <rect x={0} y={y - 12} width={treeW} height={24} rx={6} className="rtree-band" />
                <text x={treeW / 2} y={y} dy="0.35em" className="rtree-band-label">
                  {t('master.band', { nodes: big(r.nodes), size: big(r.size) })}
                </text>
              </g>
            )}
            <rect x={W - 160} y={y - 9} width={Math.max(barW, 1.5)} height={18} rx={3} className="rtree-cost" />
            <text x={W - 165} y={y} dy="0.35em" textAnchor="end" className="rtree-cost-label">
              {big(r.total)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const fromHash = () => {
  const id = new URLSearchParams(window.location.hash.split('?')[1] || '').get('p');
  return PRESETS.find((p) => p.id === id) || PRESETS[1];
};

function NumberSelect({ id, label, value, options, onChange }) {
  return (
    <label className="master-field" htmlFor={id}>
      <span>{label}</span>
      <select id={id} value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function MasterPage() {
  const t = useT();
  const [p, setP] = useState(() => {
    const { a, b, d, k } = typeof window === 'undefined' ? PRESETS[1] : fromHash();
    return { a, b, d, k };
  });
  const [depth, setDepth] = useState(5);
  const n = p.b ** depth;
  const rows = useMemo(() => levels(p, n), [p, n]);
  const sol = useMemo(() => solve(p), [p]);
  const total = rows.reduce((s, r) => s + r.total, 0);
  const set = (k) => (v) => setP((q) => ({ ...q, [k]: v }));
  const preset = PRESETS.find((x) => x.a === p.a && x.b === p.b && x.d === p.d && x.k === p.k);
  const first = rows[0].total;
  const lastRow = rows[rows.length - 1].total;
  const trend = t(first > lastRow * 1.5 ? 'master.shrinks' : lastRow > first * 1.5 ? 'master.grows' : 'master.flat');

  return (
    <div className="master-page">
      <header className="page-head">
        <h1>{t('master.title')}</h1>
        <p className="page-lede">{t('master.lede')}</p>
      </header>

      <section className="master-setup" aria-label={t('master.recurrence')}>
        <div className="master-presets" role="group" aria-label={t('master.presets')}>
          {PRESETS.map((x) => (
            <button
              key={x.name}
              type="button"
              className={`chip-btn ${preset === x ? 'is-on' : ''}`}
              aria-pressed={preset === x}
              onClick={() => setP({ a: x.a, b: x.b, d: x.d, k: x.k })}
            >
              {x.name}
            </button>
          ))}
        </div>
        <div className="master-fields">
          <NumberSelect id="m-a" label={t('master.a')} value={p.a} options={[1, 2, 3, 4, 7, 8]} onChange={set('a')} />
          <NumberSelect id="m-b" label={t('master.b')} value={p.b} options={[2, 3, 4]} onChange={set('b')} />
          <NumberSelect id="m-d" label={t('master.d')} value={p.d} options={[0, 0.5, 1, 1.5, 2, 3]} onChange={set('d')} />
          <NumberSelect id="m-k" label={t('master.k')} value={p.k} options={[0, 1, 2]} onChange={set('k')} />
          <NumberSelect id="m-n" label={t('master.depth', { b: p.b })} value={depth} options={[2, 3, 4, 5, 6]} onChange={setDepth} />
        </div>
        <div className="master-recurrence">
          <Tex block>{recurrenceTex(p)}</Tex>
          {preset?.id && BY_ID[preset.id] && (
            <p>
              <a href={`#/a/${preset.id}`}>{BY_ID[preset.id].name}</a>
            </p>
          )}
        </div>
      </section>

      <section className="master-tree" aria-labelledby="tree-title">
        <div className="master-tree-head">
          <h2 id="tree-title">{t('master.tree')}</h2>
          <p>
            {t('master.explain', { n: big(n), a: big(p.a), b: p.b, trend })}
          </p>
        </div>
        <Tree rows={rows} a={p.a} b={p.b} />
        <table className="cost-table master-table">
          <caption className="visually-hidden">{t('master.levels')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('master.colLevel')}</th>
              <th scope="col" className="num">
                {t('master.colCalls')}
              </th>
              <th scope="col" className="num">
                {t('master.colSize')}
              </th>
              <th scope="col" className="num">
                {t('master.colPer')}
              </th>
              <th scope="col" className="num">
                {t('master.colLevelWork')}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.level}>
                <td>{r.level}</td>
                <td className="num">{big(r.nodes)}</td>
                <td className="num">{big(r.size)}</td>
                <td className="num">{big(r.perNode)}</td>
                <td className="num">{big(r.total)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={4}>
                {t('master.total')}
              </th>
              <td className="num">{big(total)}</td>
            </tr>
          </tfoot>
        </table>
      </section>

      <section className="master-verdict" aria-labelledby="verdict-title">
        <h2 id="verdict-title">{t('master.verdict')}</h2>
        <p>
          {t.rich('master.compare', {
            f: <Tex>{`f(n) = ${fTex(p)}`}</Tex>,
            crit: <Tex>{sol.crit.includes('\\log') ? sol.crit : `n^{\\log_{${p.b}} ${p.a}} = ${sol.crit}`}</Tex>,
          })}
        </p>
        <p className="master-case">
          <strong>{t('master.case', { n: sol.kase })}</strong> <RichText>{L(sol.why)}</RichText>
        </p>
        <Tex block>{`T(n) = ${sol.result}`}</Tex>
        <ol className="master-cases">
          <li className={sol.kase === 1 ? 'is-on' : ''}>
            {t.rich('master.case1', { cond: <Tex>{'f(n) = O(n^{c - \\varepsilon})'}</Tex>, c: <Tex>{'c = \\log_b a'}</Tex>, res: <Tex>{'T(n) = \\Theta(n^{c})'}</Tex> })}
          </li>
          <li className={sol.kase === 2 ? 'is-on' : ''}>
            {t.rich('master.case2', { cond: <Tex>{'f(n) = \\Theta(n^{c} \\log^{k} n)'}</Tex>, res: <Tex>{'T(n) = \\Theta(n^{c} \\log^{k+1} n)'}</Tex> })}
          </li>
          <li className={sol.kase === 3 ? 'is-on' : ''}>
            {t.rich('master.case3', {
              cond: <Tex>{'f(n) = \\Omega(n^{c + \\varepsilon})'}</Tex>,
              reg: <Tex>{'a f(n/b) \\le \\kappa f(n)'}</Tex>,
              kappa: <Tex>{'\\kappa < 1'}</Tex>,
              res: <Tex>{'T(n) = \\Theta(f(n))'}</Tex>,
            })}
          </li>
        </ol>
      </section>
    </div>
  );
}
