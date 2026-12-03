import { useMemo, useState } from 'react';
import { ALGORITHMS } from '../algorithms/index.js';
import { CLASS_BY_KEY } from '../lib/complexity.js';
import { rand, shuffle } from '../algorithms/util.js';
import { useT, translate } from '../lib/i18n.js';
import { getSettings } from '../lib/settings.js';
import { Tex } from './Tex.jsx';
import Stage from './Stage.jsx';
import { usePlayer, Controls } from './Player.jsx';
import { runSafely } from './AlgorithmPage.jsx';
import { normalise } from './ComparePage.jsx';

export const RACERS = ALGORITHMS.filter((a) => a.category === 'Sorting' && a.input.fields?.[0]?.key === 'a');

const SHAPES = {
  random: (n) => Array.from({ length: n }, () => rand(5, 99)),
  nearly: (n) => {
    const a = Array.from({ length: n }, (_, i) => Math.round(5 + (i * 94) / Math.max(1, n - 1)));
    for (let k = 0; k < Math.max(1, Math.floor(n / 6)); k++) {
      const i = rand(0, n - 2);
      [a[i], a[i + 1]] = [a[i + 1], a[i]];
    }
    return a;
  },
  reversed: (n) => Array.from({ length: n }, (_, i) => Math.round(99 - (i * 94) / Math.max(1, n - 1))),
  few: (n) => shuffle(Array.from({ length: n }, (_, i) => [20, 55, 90][i % 3])),
};

// Fit the shared values into one algorithm's allowed range, keeping their order.
export function fitValues(algo, values) {
  const f = algo.input.fields[0];
  const lo = f.min ?? 0;
  const hi = f.max ?? 99;
  if (values.every((v) => v >= lo && v <= hi)) return values;
  const vmin = Math.min(...values);
  const vmax = Math.max(...values);
  return values.map((v) => Math.round(lo + ((v - vmin) / (vmax - vmin || 1)) * (hi - lo)));
}

export function raceFrames(values) {
  return RACERS.map((algo) => {
    const f = algo.input.fields[0];
    if ((f.maxLen ?? 24) < values.length) return { algo, out: translate(getSettings().lang, 'race.sitsOut', { n: f.maxLen }) };
    const input = normalise(algo, { ...algo.input.initial, a: fitValues(algo, values) });
    return { algo, frames: runSafely(algo, input) };
  });
}

function Lane({ algo, frames, out, tick, place, t }) {
  const cls = CLASS_BY_KEY[algo.cls];
  const style = { '--accent': `var(--c-${cls.key})`, '--accent-soft': `var(--c-${cls.key}-soft)` };
  if (!frames)
    return (
      <li className="race-lane is-out" style={style}>
        <h2 className="race-name">
          <a href={`#/a/${algo.id}`}>{algo.name}</a>
        </h2>
        <p className="race-status">{out}</p>
      </li>
    );
  const last = frames.length - 1;
  const i = Math.min(tick, last);
  const done = tick >= last;
  const capped = /Stopped after/.test(frames[last]?.note || '');
  return (
    <li className={`race-lane ${done ? 'is-done' : ''}`} style={style}>
      <header className="race-head">
        <h2 className="race-name">
          <a href={`#/a/${algo.id}`}>{algo.name}</a>
        </h2>
        <span className="class-chip is-static">
          <Tex>{cls.tex}</Tex>
        </span>
      </header>
      <div className="race-stage">
        <Stage frame={frames[i]} />
      </div>
      <p className="race-status">
        {done ? (capped ? t('race.gaveUp', { n: frames.length }) : t('race.place', { p: place, n: frames.length })) : t('race.running', { n: i + 1 })}
      </p>
      <div className="race-progress" aria-hidden="true">
        <span style={{ width: `${(i / Math.max(1, last)) * 100}%` }} />
      </div>
    </li>
  );
}

export default function RacePage() {
  const t = useT();
  const [size, setSize] = useState(12);
  const [shape, setShape] = useState('random');
  const [values, setValues] = useState(() => SHAPES.random(12));
  const lanes = useMemo(() => raceFrames(values), [values]);
  const running = lanes.filter((l) => l.frames);
  const longest = useMemo(() => running.reduce((m, l) => (l.frames.length > m.length ? l.frames : m), running[0]?.frames || [{}]), [lanes]); // eslint-disable-line react-hooks/exhaustive-deps
  const player = usePlayer(longest);
  const order = [...running].sort((a, b) => a.frames.length - b.frames.length);
  const placeOf = (l) => 1 + order.filter((o) => o.frames.length < l.frames.length).length;
  const finished = player.index >= player.last;

  const remake = (nextShape = shape, nextSize = size) => {
    setShape(nextShape);
    setSize(nextSize);
    setValues(SHAPES[nextShape](nextSize));
  };

  return (
    <div className="race-page">
      <header className="page-head">
        <h1>{t('race.title')}</h1>
        <p className="page-lede">{t('race.lede')}</p>
      </header>
      <div className="race-setup">
        <fieldset className="segmented-field">
          <legend>{t('race.input')}</legend>
          <div className="segmented">
            {[
              ['random', t('race.random')],
              ['nearly', t('race.nearly')],
              ['reversed', t('race.reversed')],
              ['few', t('race.few')],
            ].map(([k, label]) => (
              <label key={k}>
                <input type="radio" name="race-shape" checked={shape === k} onChange={() => remake(k)} />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="race-size">
          <span>
            {t('race.size')}: {size}
          </span>
          <input type="range" min={4} max={20} value={size} onChange={(e) => remake(shape, Number(e.target.value))} />
        </label>
        <button type="button" className="btn is-quiet" onClick={() => remake()}>
          {t('race.new')}
        </button>
      </div>
      <p className="race-values">
        <span className="visually-hidden">{t('race.values')}</span>
        <code>{values.join(', ')}</code>
      </p>
      <div className="stage-card race-controls">
        <Controls player={player} />
      </div>
      <ol className="race-grid">
        {lanes.map((l) => (
          <Lane key={l.algo.id} algo={l.algo} frames={l.frames} out={l.out} tick={player.index} place={l.frames ? placeOf(l) : 0} t={t} />
        ))}
      </ol>
      <section className="race-results" aria-live="polite">
        {finished && (
          <>
            <h2>{t('race.results')}</h2>
            <ol>
              {order.map((l) => (
                <li key={l.algo.id}>
                  <a href={`#/a/${l.algo.id}`}>{l.algo.name}</a>: {t('race.result', { n: l.frames.length })}, <Tex>{CLASS_BY_KEY[l.algo.cls].tex}</Tex>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
    </div>
  );
}
