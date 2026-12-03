import { useEffect, useId, useState } from 'react';
import { PROBLEMS } from '../algorithms/problems.js';
import { L } from '../lib/content.js';
import { useT } from '../lib/i18n.js';
import { RichText } from './Tex.jsx';

// A calculation with fresh numbers and a typed answer, checked on the spot.
const parse = (s) => Number(String(s).trim().replace(/[\s  ]/g, '').replace(',', '.'));

export default function WorkItOut({ algo }) {
  const t = useT();
  const id = useId();
  const make = PROBLEMS[algo.id];
  const [p, setP] = useState(() => (make ? make() : null));
  const [value, setValue] = useState('');
  const [result, setResult] = useState(null);
  useEffect(() => {
    setP(make ? make() : null);
    setValue('');
    setResult(null);
  }, [algo.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p) return null;
  const check = (e) => {
    e.preventDefault();
    const v = parse(value);
    if (!Number.isFinite(v)) return setResult('invalid');
    const tol = p.dp ? 10 ** -p.dp : 0;
    setResult(Math.abs(v - p.a) <= tol + 1e-9 ? 'right' : 'wrong');
  };
  const next = () => {
    setP(make());
    setValue('');
    setResult(null);
  };
  return (
    <section className="quiz work-it-out" aria-labelledby="work-title">
      <header className="quiz-head">
        <h2 id="work-title">{t('work.title')}</h2>
        <p>{t('work.intro')}</p>
      </header>
      <form className="quiz-q work-form" onSubmit={check}>
        <label htmlFor={id} className="work-q">
          <RichText>{L(p.q)}</RichText>
        </label>
        <div className="work-row">
          <input id={id} type="text" inputMode="decimal" autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} aria-describedby={result ? `${id}-result` : undefined} />
          <button type="submit" className="btn">
            {t('work.check')}
          </button>
          <button type="button" className="chip-btn" onClick={next}>
            {t('work.new')}
          </button>
        </div>
        {result && (
          <p id={`${id}-result`} className={`quiz-why ${result === 'right' ? 'is-right' : 'is-wrong'}`} aria-live="polite">
            <strong>{result === 'right' ? t('work.right') : result === 'invalid' ? t('work.invalid') : t('work.wrong', { a: p.a })}</strong>{' '}
            {result !== 'invalid' && <RichText>{L(p.why)}</RichText>}
          </p>
        )}
      </form>
    </section>
  );
}
