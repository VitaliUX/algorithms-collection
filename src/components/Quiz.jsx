import { useEffect, useMemo, useState } from 'react';
import { questionsFor } from '../lib/quiz.js';
import { markLearned, useProgress } from '../lib/progress.js';
import { RichText } from './Tex.jsx';
import { recordAnswer } from '../lib/review.js';
import { useT } from '../lib/i18n.js';

export default function Quiz({ algo }) {
  const questions = useMemo(() => questionsFor(algo), [algo]);
  const [answers, setAnswers] = useState({});
  const progress = useProgress();
  const t = useT();
  const learned = !!progress.learned[algo.id];
  const correct = questions.filter((q, i) => answers[i] === q.answer).length;
  const answered = Object.keys(answers).length;

  useEffect(() => setAnswers({}), [algo.id]);
  useEffect(() => {
    if (answered === questions.length && correct === questions.length) markLearned(algo.id);
  }, [answered, correct, questions.length, algo.id]);

  return (
    <section className="quiz" aria-labelledby="quiz-title">
      <header className="quiz-head">
        <h2 id="quiz-title">{t('quiz.title')}</h2>
        <p>
          {learned
            ? t('quiz.learned')
            : t('quiz.intro')}
        </p>
      </header>
      <ol className="quiz-list">
        {questions.map((q, i) => {
          const picked = answers[i];
          const done = picked != null;
          return (
            <li key={i} className="quiz-q">
              <fieldset disabled={done && picked === q.answer}>
                <legend>
                  <RichText>{q.q}</RichText>
                </legend>
                <div className="quiz-options">
                  {q.options.map((o, k) => {
                    const state = done && k === picked ? (k === q.answer ? 'is-right' : 'is-wrong') : '';
                    return (
                      <button key={k} type="button" className={`quiz-option ${state}`} aria-pressed={picked === k} onClick={() => {
                          // The first answer to each question schedules its review.
                          if (answers[i] == null) recordAnswer(algo.id, i, k === q.answer);
                          setAnswers((a) => ({ ...a, [i]: k }));
                        }}>
                        <RichText>{o}</RichText>
                      </button>
                    );
                  })}
                </div>
                {done && (
                  <p className={`quiz-why ${picked === q.answer ? 'is-right' : 'is-wrong'}`} aria-live="polite">
                    <strong>{picked === q.answer ? t('quiz.correct') : t('quiz.wrong')}</strong>
                    {picked === q.answer && <RichText>{q.why}</RichText>}
                  </p>
                )}
              </fieldset>
            </li>
          );
        })}
      </ol>
      {answered > 0 && (
        <p className="quiz-score">
          {t('quiz.score', { c: correct, n: questions.length })}
          {correct < answered && t('quiz.retry')}
        </p>
      )}
    </section>
  );
}
