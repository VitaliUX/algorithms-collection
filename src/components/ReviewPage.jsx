import { useEffect, useRef, useState } from 'react';
import { BY_ID } from '../algorithms/index.js';
import { questionsFor } from '../lib/quiz.js';
import { dueCards, nextDue, recordAnswer, useReview } from '../lib/review.js';
import { useT } from '../lib/i18n.js';
import { RichText } from './Tex.jsx';

export const whenText = (ts, t, now = Date.now()) => {
  const days = Math.round((ts - now) / 86400000);
  if (days <= 0) return t('when.today');
  if (days === 1) return t('when.tomorrow');
  return t('when.days', { n: days });
};

export default function ReviewPage() {
  const t = useT();
  const cards = useReview();
  // The session's questions are fixed when the page opens, so answering one
  // does not reshuffle the rest.
  const [queue] = useState(() =>
    dueCards(cards)
      .map((c) => ({ ...c, algo: BY_ID[c.algoId], q: BY_ID[c.algoId] && questionsFor(BY_ID[c.algoId])[c.index] }))
      .filter((c) => c.q),
  );
  const [pos, setPos] = useState(0);
  const [picked, setPicked] = useState(null);
  const heading = useRef(null);
  const card = queue[pos];

  useEffect(() => {
    if (pos > 0) heading.current?.focus();
  }, [pos]);

  const answer = (k) => {
    if (picked != null) return;
    setPicked(k);
    recordAnswer(card.algoId, card.index, k === card.q.answer);
  };
  const next = () => {
    setPicked(null);
    setPos((p) => p + 1);
  };
  const upcoming = Object.keys(cards).length ? nextDue(cards) : null;

  return (
    <div className="review-page">
      <header className="page-head">
        <h1>{t('review.title')}</h1>
        <p className="page-lede">{t('review.lede')}</p>
      </header>
      {card ? (
        <section className="review-card" aria-labelledby="review-q">
          <p className="review-meta">
            <span>
              {pos + 1} / {queue.length}
            </span>
            <a href={`#/a/${card.algoId}`}>{t('review.from', { name: card.algo.name })}</a>
          </p>
          <h2 id="review-q" ref={heading} tabIndex={-1}>
            <RichText>{card.q.q}</RichText>
          </h2>
          <div className="quiz-options">
            {card.q.options.map((o, k) => {
              const state = picked == null ? '' : k === card.q.answer ? 'is-right' : k === picked ? 'is-wrong' : '';
              return (
                <button key={k} type="button" className={`quiz-option ${state}`} aria-pressed={picked === k} disabled={picked != null} onClick={() => answer(k)}>
                  <RichText>{o}</RichText>
                </button>
              );
            })}
          </div>
          {picked != null && (
            <div aria-live="polite">
              <p className={`quiz-why ${picked === card.q.answer ? 'is-right' : 'is-wrong'}`}>
                <strong>{picked === card.q.answer ? t('quiz.correct') : t('review.wrong')}</strong>
                <RichText>{card.q.why}</RichText>
              </p>
              <button type="button" className="btn" onClick={next} autoFocus>
                {pos + 1 < queue.length ? t('review.next') : t('review.finish')}
              </button>
            </div>
          )}
        </section>
      ) : (
        <section className="review-card is-empty">
          {pos > 0 && <p className="review-done">{t('review.done', { n: pos })}</p>}
          <p>{t('review.empty')}</p>
          {upcoming && Number.isFinite(upcoming) && <p>{t('home.reviewSoon', { when: whenText(upcoming, t) })}</p>}
          <p>
            <a href="#/">← {t('pal.home')}</a>
          </p>
        </section>
      )}
    </div>
  );
}
