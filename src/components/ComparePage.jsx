import { useT } from '../lib/i18n.js';
import { useMemo, useState } from 'react';
import { GROUPS, BY_ID, initialInput } from '../algorithms/index.js';
import { CLASS_BY_KEY } from '../lib/complexity.js';
import { activeLines } from '../lib/python.js';
import { PRESETS, sameInput, compareHref } from '../lib/compare.js';
import { Tex, RichText } from './Tex.jsx';
import Stage from './Stage.jsx';
import { usePlayer, Controls } from './Player.jsx';
import CodePanel from './CodePanel.jsx';
import InputPanel from './InputPanel.jsx';
import GrowthChart from './GrowthChart.jsx';
import MeasurePanel, { useMeasure } from './MeasurePanel.jsx';
import { runSafely, CostTable, lineCounts } from './AlgorithmPage.jsx';
import { formatField, parseField } from '../lib/input.js';

// A shared input still goes through each algorithm's own field rules,
// so binary search receives the shared array sorted.
export const normalise = (algo, value) => {
  const out = { ...value };
  for (const f of algo.input.fields || []) {
    try {
      out[f.key] = parseField(f, formatField(f, value[f.key]));
    } catch {
      // Keep the raw value; the algorithm reports anything it cannot run.
    }
  }
  return out;
};

function Picker({ id, value, onChange, label }) {
  return (
    <label className="picker">
      <span>{label}</span>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {GROUPS.map((g) => (
          <optgroup key={g.key} label={`${g.name}: ${g.tex.replace(/\\/g, '').replace(/[{}]/g, '')}`}>
            {g.items.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

function Lane({ algo, frames, index, side }) {
  const t = useT();
  const cls = CLASS_BY_KEY[algo.cls];
  const i = Math.min(index, frames.length - 1);
  const frame = frames[i];
  const finished = index >= frames.length - 1;
  const active = activeLines(algo.parsed, frame?.line);
  const counts = useMemo(() => lineCounts(algo, frames, i), [algo, frames, i]);
  return (
    <section className={`lane lane-${side}`} style={{ '--accent': `var(--c-${cls.key})`, '--accent-soft': `var(--c-${cls.key}-soft)` }} aria-label={algo.name}>
      <header className="lane-head">
        <h2>
          <a href={`#/a/${algo.id}`}>{algo.name}</a>
        </h2>
        <span className="class-chip is-static">
          <Tex>{cls.tex}</Tex>
        </span>
      </header>
      <div className="lane-stage">
        <Stage frame={frame} />
      </div>
      <p className="note">
        <RichText>{frame?.note || ''}</RichText>
      </p>
      <p className={`lane-status ${finished ? 'is-done' : ''}`}>
        {finished ? t('cmp.finished', { n: frames.length }) : t('ctl.stepOf', { i: i + 1, n: frames.length })}
      </p>
      <CodePanel code={algo.parsed.code} active={active} counts={counts} compact label={t('code.inPython', { name: algo.name })} />
    </section>
  );
}

export default function ComparePage({ aId, bId }) {
  const t = useT();
  const a = BY_ID[aId] || BY_ID['bubble-sort'];
  const b = BY_ID[bId] || BY_ID['merge-sort'];
  const shared = sameInput(a, b);
  const [inputs, setInputs] = useState(() => {
    const ia = initialInput(a);
    return { a: ia, b: shared ? ia : initialInput(b) };
  });
  const framesA = useMemo(() => runSafely(a, normalise(a, inputs.a)), [a, inputs.a]);
  const framesB = useMemo(() => runSafely(b, normalise(b, inputs.b)), [b, inputs.b]);
  const both = useMemo(() => (framesA.length >= framesB.length ? framesA : framesB), [framesA, framesB]);
  const player = usePlayer(both);
  const ma = useMeasure(a);
  const mb = useMeasure(b);
  const go = (x, y) => (window.location.hash = compareHref(x, y));

  const ratio = framesA.length && framesB.length ? Math.max(framesA.length, framesB.length) / Math.min(framesA.length, framesB.length) : 1;
  const faster = framesA.length === framesB.length ? null : framesA.length < framesB.length ? a : b;

  return (
    <div className="compare">
      <header className="compare-head">
        <h1>{t('side.compare')}</h1>
        <p className="algo-summary">{t('cmp.lede')} {shared ? t('cmp.shared') : t('cmp.separate')}</p>
        <div className="pickers">
          <Picker id="pick-a" label={t('cmp.left')} value={a.id} onChange={(v) => go(v, b.id)} />
          <button type="button" className="btn is-quiet swap-btn" onClick={() => go(b.id, a.id)} aria-label={t('cmp.swap')}>
            ⇄
          </button>
          <Picker id="pick-b" label={t('cmp.right')} value={b.id} onChange={(v) => go(a.id, v)} />
        </div>
      </header>

      <div className="race-bar" style={{ '--a': `var(--c-${a.cls})`, '--b': `var(--c-${b.cls})` }}>
        <div className="race-track">
          <span className="race-name">{a.name}</span>
          <span className="race-fill is-a" style={{ width: `${(Math.min(player.index + 1, framesA.length) / Math.max(framesA.length, framesB.length)) * 100}%` }} />
          <span className="race-total">{t('cmp.steps', { n: framesA.length })}</span>
        </div>
        <div className="race-track">
          <span className="race-name">{b.name}</span>
          <span className="race-fill is-b" style={{ width: `${(Math.min(player.index + 1, framesB.length) / Math.max(framesA.length, framesB.length)) * 100}%` }} />
          <span className="race-total">{t('cmp.steps', { n: framesB.length })}</span>
        </div>
        <p className="race-verdict">
          {faster
            ? t('cmp.faster', { name: faster.name, r: ratio.toFixed(ratio < 10 ? 1 : 0) })
            : t('cmp.same')}
        </p>
      </div>

      <div className="compare-controls">
        <Controls player={player} />
        {shared ? (
          <InputPanel algo={a} value={inputs.a} onChange={(v) => setInputs({ a: v, b: v })} />
        ) : (
          <div className="compare-inputs">
            <div>
              <h3>{a.name}</h3>
              <InputPanel algo={a} value={inputs.a} onChange={(v) => setInputs((s) => ({ ...s, a: v }))} />
            </div>
            <div>
              <h3>{b.name}</h3>
              <InputPanel algo={b} value={inputs.b} onChange={(v) => setInputs((s) => ({ ...s, b: v }))} />
            </div>
          </div>
        )}
      </div>

      <div className="lanes">
        <Lane algo={a} frames={framesA} index={player.index} side="a" />
        <Lane algo={b} frames={framesB} index={player.index} side="b" />
      </div>

      <div className="details compare-details">
        <section>
          <h2>{t('algo.cost')}</h2>
          <CostTable algos={[a, b]} />
        </section>
        <aside className="cost">
          <h2>{t('cmp.classes')}</h2>
          <GrowthChart highlight={[a.cls, b.cls]} title={t('cmp.chart', { a: a.name, b: b.name })} />
        </aside>
      </div>

      <MeasurePanel
        series={[
          { algo: a, m: ma, color: `var(--c-${a.cls})` },
          { algo: b, m: mb, color: a.cls === b.cls ? 'var(--s-compare)' : `var(--c-${b.cls})` },
        ]}
      />

      <section className="section presets" aria-labelledby="presets-title">
        <h2 id="presets-title">{t('cmp.pairs')}</h2>
        <ul className="preset-list">
          {PRESETS.map((p) => (
            <li key={`${p.a}-${p.b}`}>
              <a href={compareHref(p.a, p.b)} aria-current={p.a === a.id && p.b === b.id ? 'page' : undefined}>
                <span>
                  {BY_ID[p.a].name} <span className="vs">vs</span> {BY_ID[p.b].name}
                </span>
                <small>{p.why}</small>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

