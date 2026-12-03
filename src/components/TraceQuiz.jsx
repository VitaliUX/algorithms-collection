import { useEffect, useState } from 'react';
import { TRACES } from '../algorithms/traces.js';
import { L } from '../lib/content.js';
import { useT } from '../lib/i18n.js';
import { RichText } from './Tex.jsx';

// One exam-style hand-trace question at a time, from a fresh random input.
export default function TraceQuiz({ algo }) {
  const t = useT();
  const make = TRACES[algo.id];
  const [q, setQ] = useState(() => (make ? make() : null));
  const [picked, setPicked] = useState(null);
  useEffect(() => {
    setQ(make ? make() : null);
    setPicked(null);
  }, [algo.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!q) return null;
  const next = () => {
    setQ(make());
    setPicked(null);
  };
  const right = picked === q.answer;
  return (
    <section className="quiz trace-quiz" aria-labelledby="trace-title">
      <header className="quiz-head">
        <h2 id="trace-title">{t('trace.title')}</h2>
        <p>{t('trace.intro')}</p>
      </header>
      <div className="quiz-q">
        <fieldset disabled={right}>
          <legend>
            <RichText>{L(q.q)}</RichText>
          </legend>
          <div className="quiz-options">
            {q.options.map((o, k) => (
              <button key={k} type="button" className={`quiz-option ${picked === k ? (k === q.answer ? 'is-right' : 'is-wrong') : ''}`} aria-pressed={picked === k} onClick={() => setPicked(k)}>
                {o}
              </button>
            ))}
          </div>
          {picked != null && (
            <p className={`quiz-why ${right ? 'is-right' : 'is-wrong'}`} aria-live="polite">
              <strong>{right ? t('quiz.correct') : t('quiz.wrong')}</strong>
              {right && <RichText>{L(q.why)}</RichText>}
            </p>
          )}
        </fieldset>
      </div>
      <button type="button" className="chip-btn trace-new" onClick={next}>
        {t('trace.new')}
      </button>
    </section>
  );
}
