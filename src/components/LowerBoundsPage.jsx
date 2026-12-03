import { useMemo, useState } from 'react';
import { BY_ID } from '../algorithms/index.js';
import { useT } from '../lib/i18n.js';
import { getSettings } from '../lib/settings.js';
import { Tex } from './Tex.jsx';

// The decision tree insertion sort follows on three elements (CLRS figure 8.1).
// Internal nodes compare positions i and j; leaves list positions in sorted order.
const TREE = {
  c: [0, 1],
  le: { c: [1, 2], le: { leaf: [0, 1, 2] }, gt: { c: [0, 2], le: { leaf: [0, 2, 1] }, gt: { leaf: [2, 0, 1] } } },
  gt: { c: [0, 2], le: { leaf: [1, 0, 2] }, gt: { c: [1, 2], le: { leaf: [1, 2, 0] }, gt: { leaf: [2, 1, 0] } } },
};
const INPUTS = [
  [4, 7, 9],
  [4, 9, 7],
  [7, 4, 9],
  [7, 9, 4],
  [9, 4, 7],
  [9, 7, 4],
];
const SUB = ['₁', '₂', '₃'];

// Lay the tree out: leaves evenly spaced, each parent above the middle of its children.
function layout(node, depth = 0, acc = { leaves: 0, nodes: [] }) {
  if (node.leaf) {
    const n = { orig: node, leaf: node.leaf, depth, x: acc.leaves++ };
    acc.nodes.push(n);
    return n;
  }
  const le = layout(node.le, depth + 1, acc);
  const gt = layout(node.gt, depth + 1, acc);
  const n = { orig: node, c: node.c, depth, x: (le.x + gt.x) / 2, kids: [le, gt] };
  acc.nodes.push(n);
  return n;
}

function walk(input) {
  const path = [];
  let node = TREE;
  while (!node.leaf) {
    const [i, j] = node.c;
    const le = input[i] <= input[j];
    path.push({ node, i, j, le });
    node = le ? node.le : node.gt;
  }
  return { path, leaf: node };
}

function DecisionTree({ input }) {
  const t = useT();
  const nodes = useMemo(() => {
    const acc = { leaves: 0, nodes: [] };
    layout(TREE, 0, acc);
    return acc.nodes;
  }, []);
  const { path, leaf } = walk(input);
  const onPath = new Set([...path.map((p) => p.node), leaf]);
  const W = 640;
  const H = 300;
  const sx = (x) => 50 + (x / 5) * (W - 100);
  const sy = (d) => 34 + d * 78;
  const edges = nodes.filter((n) => n.kids).flatMap((n) => n.kids.map((k, side) => ({ from: n, to: k, side })));
  return (
    <svg className="lb-tree" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('lb.chart')}>
      {edges.map((e, k) => {
        const on = onPath.has(e.from.orig) && onPath.has(e.to.orig);
        const mx = (sx(e.from.x) + sx(e.to.x)) / 2;
        const my = (sy(e.from.depth) + sy(e.to.depth)) / 2;
        return (
          <g key={k} className={`lb-edge ${on ? 'is-on' : ''}`}>
            <line x1={sx(e.from.x)} y1={sy(e.from.depth)} x2={sx(e.to.x)} y2={sy(e.to.depth)} />
            <text x={mx + (e.side ? 10 : -10)} y={my} dy="0.35em" textAnchor={e.side ? 'start' : 'end'}>
              {e.side ? '>' : '≤'}
            </text>
          </g>
        );
      })}
      {nodes.map((n, k) => {
        const on = onPath.has(n.orig);
        const x = sx(n.x);
        const y = sy(n.depth);
        return n.leaf ? (
          <g key={k} className={`lb-leaf ${on ? 'is-on' : ''}`}>
            <rect x={x - 34} y={y - 15} width="68" height="30" rx="6" />
            <text x={x} y={y} dy="0.35em" textAnchor="middle">
              {n.leaf.map((p) => p + 1).join(' ')}
            </text>
          </g>
        ) : (
          <g key={k} className={`lb-node ${on ? 'is-on' : ''}`}>
            <ellipse cx={x} cy={y} rx="34" ry="17" />
            <text x={x} y={y} dy="0.35em" textAnchor="middle">
              {`a${SUB[n.c[0]]} : a${SUB[n.c[1]]}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// Smallest h with 2^h ≥ n!, exactly, with BigInt.
const fact = (n) => {
  let f = 1n;
  for (let k = 2n; k <= BigInt(n); k++) f *= k;
  return f;
};
const ceilLog2 = (x) => (x <= 1n ? 0 : (x - 1n).toString(2).length);
const mergeWorst = (n) => {
  const c = Math.ceil(Math.log2(n));
  return n * c - 2 ** c + 1;
};
const ROWS = [2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 50, 100];

function FactCell({ n, fmt }) {
  const f = fact(n);
  const s = f.toString();
  if (s.length <= 16) return fmt.format(f);
  return <Tex>{`${s[0]}.${s.slice(1, 3)} \\times 10^{${s.length - 1}}`}</Tex>;
}

const link = (id) => <a href={`#/a/${id}`}>{BY_ID[id]?.name}</a>;

export default function LowerBoundsPage() {
  const t = useT();
  const [pick, setPick] = useState(2);
  const input = INPUTS[pick];
  const { path, leaf } = walk(input);
  const fmt = useMemo(() => new Intl.NumberFormat(getSettings().lang), []);
  const sorted = leaf.leaf.map((p) => input[p]);

  return (
    <div className="lb-page">
      <header className="page-head">
        <h1>{t('lb.title')}</h1>
        <p className="page-lede">{t('lb.lede')}</p>
      </header>

      <section className="lb-section" aria-labelledby="lb-tree">
        <h2 id="lb-tree">{t('lb.treeTitle')}</h2>
        <p>{t.rich('lb.treeP', { q: <Tex>{'a_i \\le a_j'}</Tex> })}</p>
        <div className="lb-demo">
          <fieldset className="lb-pick">
            <legend>{t('lb.pick')}</legend>
            {INPUTS.map((inp, k) => (
              <button key={k} type="button" className={`chip-btn ${k === pick ? 'is-on' : ''}`} aria-pressed={k === pick} onClick={() => setPick(k)}>
                {inp.join(', ')}
              </button>
            ))}
          </fieldset>
          <DecisionTree input={input} />
          <ol className="lb-path" aria-live="polite">
            {path.map((p, k) => (
              <li key={k}>
                <Tex>{`a_${p.i + 1} : a_${p.j + 1}`}</Tex>
                <span className="lb-cmp">
                  {input[p.i]} {p.le ? '≤' : '>'} {input[p.j]}
                </span>
              </li>
            ))}
            <li className="lb-result">
              {t('lb.sorted')}: {sorted.join(', ')}
            </li>
          </ol>
          <p className="lb-note">
            {t('lb.used', { n: path.length, h: 3 })} {t('lb.leafHint')}
          </p>
        </div>
        <p>{t.rich('lb.countP', { nfact: <Tex>n!</Tex>, n: <Tex>n</Tex>, h: <Tex>h</Tex>, twoh: <Tex>{'2^h'}</Tex> })}</p>
        <Tex block>{'2^h \\ge n! \\quad\\Longrightarrow\\quad h \\ge \\log_2 n!'}</Tex>
        <p>{t('lb.growsP')}</p>
        <Tex block>{'\\log_2 n! = \\sum_{k=1}^{n} \\log_2 k \\;\\ge\\; \\sum_{k=\\lceil n/2 \\rceil}^{n} \\log_2 \\frac{n}{2} \\;\\ge\\; \\frac{n}{2} \\log_2 \\frac{n}{2} = \\Omega(n \\log n)'}</Tex>
        <p>{t.rich('lb.conclusionP', { omega: <Tex>{'\\Omega(n \\log n)'}</Tex>, merge: link('merge-sort'), heap: link('heap-sort') })}</p>
      </section>

      <section className="lb-section" aria-labelledby="lb-table">
        <h2 id="lb-table">{t('lb.tableTitle')}</h2>
        <p>{t.rich('lb.tableIntro', { bound: <Tex>{'\\lceil \\log_2 n! \\rceil'}</Tex> })}</p>
        <div className="lb-table-wrap" tabIndex={0} role="group" aria-label={t('lb.tableTitle')}>
          <table className="lb-table">
            <thead>
              <tr>
                <th scope="col">
                  <Tex>n</Tex>
                </th>
                <th scope="col" className="num">
                  <Tex>n!</Tex>
                </th>
                <th scope="col" className="num">
                  {t('lb.colBound')}
                </th>
                <th scope="col" className="num">
                  {BY_ID['merge-sort'].name}
                </th>
                <th scope="col" className="num">
                  {BY_ID['insertion-sort'].name}
                </th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((n) => (
                <tr key={n}>
                  <th scope="row">{n}</th>
                  <td className="num">
                    <FactCell n={n} fmt={fmt} />
                  </td>
                  <td className="num">{fmt.format(ceilLog2(fact(n)))}</td>
                  <td className="num">{fmt.format(mergeWorst(n))}</td>
                  <td className="num">{fmt.format((n * (n - 1)) / 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="lb-note">{t.rich('lb.tableNote', { bound: <Tex>{'\\lceil \\log_2 n! \\rceil'}</Tex> })}</p>
      </section>

      <section className="lb-section" aria-labelledby="lb-escape">
        <h2 id="lb-escape">{t('lb.escapeTitle')}</h2>
        <p>{t.rich('lb.escapeP', { counting: link('counting-sort'), radix: link('radix-sort'), bucket: link('bucket-sort') })}</p>
      </section>

      <section className="lb-section" aria-labelledby="lb-other">
        <h2 id="lb-other">{t('lb.otherTitle')}</h2>
        <ul className="lb-list">
          <li>{t.rich('lb.readAll', { b: <Tex>{'\\Omega(n)'}</Tex> })}</li>
          <li>{t.rich('lb.search', { b: <Tex>{'\\lceil \\log_2 (n+1) \\rceil'}</Tex>, link: link('binary-search') })}</li>
          <li>{t.rich('lb.max', { b: <Tex>{'n - 1'}</Tex> })}</li>
          <li>{t.rich('lb.maxmin', { b: <Tex>{'\\lceil 3n/2 \\rceil - 2'}</Tex> })}</li>
          <li>{t.rich('lb.distinct', { b: <Tex>{'\\Omega(n \\log n)'}</Tex>, link: link('closest-pair') })}</li>
          <li>{t.rich('lb.hull', { b: <Tex>{'\\Omega(n \\log n)'}</Tex>, link: link('convex-hull') })}</li>
        </ul>
      </section>
    </div>
  );
}
