import { useEffect, useState } from 'react';
import { GROUPS, ALGORITHMS, BY_ID } from '../algorithms/index.js';
import { useProgress } from '../lib/progress.js';
import { PRESETS, compareHref } from '../lib/compare.js';
import { CLASS_BY_KEY } from '../lib/complexity.js';
import { Tex, RichText } from './Tex.jsx';
import GrowthChart from './GrowthChart.jsx';
import { useT } from '../lib/i18n.js';
import { dueCards, nextDue, useReview, REVIEW_ENABLED } from '../lib/review.js';
import { whenText } from './ReviewPage.jsx';
import { L } from '../lib/content.js';

function useNarrow(query = '(max-width: 640px)') {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return narrow;
}

// A suggested order for a first pass through the library.
const PATH = [
  'linear-search',
  'binary-search',
  'bubble-sort',
  'insertion-sort',
  'merge-sort',
  'quick-sort',
  'hash-table',
  'breadth-first-search',
  'depth-first-search',
  'dijkstra',
  'fibonacci-recursive',
  'fibonacci-iterative',
  'longest-common-subsequence',
  'knapsack-01',
  'n-queens',
  'tsp-brute-force',
];

export default function Home({ focusClass }) {
  const narrow = useNarrow();
  const progress = useProgress();
  const t = useT();
  const cards = useReview();
  const due = dueCards(cards).length;
  const anyCards = Object.keys(cards).length > 0;
  const learned = (id) => !!progress.learned[id];
  const pathDone = PATH.filter((id) => learned(id)).length;
  const nextUp = PATH.find((id) => !learned(id));
  useEffect(() => {
    if (!focusClass) return undefined;
    const el = document.getElementById(`class-${focusClass}`);
    if (!el) return undefined;
    // Wait for fonts and KaTeX so the layout above the section has settled.
    let cancelled = false;
    document.fonts.ready.then(() =>
      requestAnimationFrame(() => {
        if (cancelled) return;
        el.scrollIntoView({ block: 'start' });
        el.focus({ preventScroll: true });
      }),
    );
    return () => {
      cancelled = true;
    };
  }, [focusClass]);

  return (
    <div className="home">
      <header className="hero">
        <h1>{t('home.title')}</h1>
        <p className="hero-lede">
          {t('home.lede', { n: ALGORITHMS.length })}
        </p>
        <GrowthChart size="hero" compact={narrow} onSelect={(key) => (window.location.hash = `#/c/${key}`)} title={t('home.chart')} />
      </header>

      <section className="path" aria-labelledby="path-title">
        <div className="path-head">
          <h2 id="path-title">{t('home.start')}</h2>
          <p>
            {t('home.pathLede')}
          </p>
          <div className="path-progress" role="progressbar" aria-valuemin={0} aria-valuemax={PATH.length} aria-valuenow={pathDone} aria-label={t('home.pathProgress')}>
            <span style={{ width: `${(pathDone / PATH.length) * 100}%` }} />
          </div>
          <p className="path-count">
            {t('home.pathCount', { n: pathDone, total: PATH.length })}
            {nextUp && (
              <>
                {' '}
                {t('home.nextUp')} <a href={`#/a/${nextUp}`}>{BY_ID[nextUp].name}</a>
              </>
            )}
          </p>
        </div>
        <ol className="path-list">
          {PATH.map((id) => {
            const a = BY_ID[id];
            return (
              <li key={id} className={learned(id) ? 'is-done' : ''} style={{ '--c': `var(--c-${a.cls})` }}>
                <a href={`#/a/${id}`}>
                  <span className="path-name">{a.name}</span>
                  <span className="path-hint">{t(`path.${id}`)}</span>
                  <span className="path-class">
                    <Tex>{CLASS_BY_KEY[a.cls].tex}</Tex>
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="home-compare" aria-labelledby="home-compare-title">
        <h2 id="home-compare-title">{t('home.compare')}</h2>
        <p>{t('home.compareLede')}</p>
        <ul className="preset-list">
          {PRESETS.slice(0, 6).map((p) => (
            <li key={`${p.a}-${p.b}`}>
              <a href={compareHref(p.a, p.b)}>
                <span>
                  {BY_ID[p.a].name} <span className="vs">vs</span> {BY_ID[p.b].name}
                </span>
                <small>{p.why}</small>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="home-more" aria-labelledby="home-more-title">
        <h2 id="home-more-title">{t('home.more')}</h2>
        <ul className="more-list">
          {REVIEW_ENABLED && (
          <li>
            <a href="#/review">
              <span className="more-name">
                {t('home.review')}
                {due > 0 && <span className="nav-due">{due}</span>}
              </span>
              <span className="more-text">{due > 0 ? t('home.reviewDue', { n: due }) : anyCards ? t('home.reviewSoon', { when: whenText(nextDue(cards), t) }) : t('home.reviewNone')}</span>
            </a>
          </li>
          )}
          <li>
            <a href="#/race">
              <span className="more-name">{t('side.race')}</span>
              <span className="more-text">{t('home.raceText')}</span>
            </a>
          </li>
          <li>
            <a href="#/master">
              <span className="more-name">{t('side.master')}</span>
              <span className="more-text">{t('home.masterText')}</span>
            </a>
          </li>
          <li>
            <a href={`#/a/${PATH[2]}`}>
              <span className="more-name">{t('code.yourTurn')}</span>
              <span className="more-text">{t('home.turnText')}</span>
            </a>
          </li>
        </ul>
      </section>

      <div className="ladder">
        {GROUPS.map((g) => (
          <section className="rung" id={`class-${g.key}`} tabIndex={-1} key={g.key} style={{ '--c': `var(--c-${g.key})`, '--c-soft': `var(--c-${g.key}-soft)` }} aria-labelledby={`rung-${g.key}`}>
            <header className="rung-head">
              <h2 id={`rung-${g.key}`}>
                <Tex className="rung-tex" fit>{g.tex}</Tex>
                <span className="rung-name">{g.name}</span>
              </h2>
              <p>
                <RichText>{g.blurb}</RichText>
              </p>
              <p className="rung-progress">
                {t('side.learned', { n: g.items.filter((a) => learned(a.id)).length, total: g.items.length })}
              </p>
            </header>
            <ul className="rung-list">
              {g.items.map((a) => (
                <li key={a.id}>
                  <a href={`#/a/${a.id}`}>
                    <span className="rung-item-name">
                      {a.name}
                      {learned(a.id) && (
                        <span className="nav-tick" aria-label={t('home.learnedMark')}>
                          {' '}
                          ✓
                        </span>
                      )}
                    </span>
                    <span className="rung-item-cat">{L(a.category)}</span>
                    <span className="rung-item-sum">{a.summary}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
