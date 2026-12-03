import { useT } from '../lib/i18n.js';
import { Tex } from './Tex.jsx';

// The textbook cost table: each marked line, how often it ran on this input
// (so far and in total), and, where written, its worst-case count as a formula.
export default function LineCostTable({ algo, soFar, total }) {
  const t = useT();
  const lines = algo.parsed.code.split('\n');
  const rows = Object.entries(algo.parsed.markers)
    .flatMap(([name, idx]) => idx.map((i) => ({ name, i })))
    .sort((a, b) => a.i - b.i)
    .filter((r, k, arr) => k === 0 || arr[k - 1].i !== r.i);
  const formulas = algo.lineCosts?.lines || {};
  return (
    <div className="linecost">
      <table>
        <thead>
          <tr>
            <th scope="col">{t('lc.line')}</th>
            <th scope="col">{t('lc.code')}</th>
            <th scope="col" className="num">
              {t('lc.soFar')}
            </th>
            <th scope="col" className="num">
              {t('lc.whole')}
            </th>
            {algo.lineCosts && <th scope="col">{t('lc.worst')}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ name, i }) => (
            <tr key={i}>
              <td className="num">{i + 1}</td>
              <td>
                <code>{lines[i].trim()}</code>
              </td>
              <td className="num">{soFar.get(i) || 0}</td>
              <td className="num">{total.get(i) || 0}</td>
              {algo.lineCosts && <td>{formulas[name] ? <Tex>{formulas[name]}</Tex> : <span className="muted">—</span>}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {algo.lineCosts && (
        <div className="linecost-total">
          <p>
            {t.rich('lc.formula', { i: <Tex>i</Tex>, c: <Tex>{'c_i'}</Tex>, t: <Tex>{'t_i'}</Tex>, T: <Tex>{'T(n) = \\sum_i c_i\\, t_i'}</Tex> })}
          </p>
          <Tex block>{algo.lineCosts.total}</Tex>
        </div>
      )}
      <p className="linecost-note">{t('lc.note')}</p>
    </div>
  );
}
