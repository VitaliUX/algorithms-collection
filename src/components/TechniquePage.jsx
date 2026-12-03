import { TECHNIQUES, TECHNIQUE_BY_KEY } from '../algorithms/index.js';
import { CLASS_BY_KEY } from '../lib/complexity.js';
import { useProgress } from '../lib/progress.js';
import { useT } from '../lib/i18n.js';
import { L } from '../lib/content.js';
import { Tex, RichText } from './Tex.jsx';

// One technique's algorithms, slowest-growing first.
function AlgoList({ items }) {
  const t = useT();
  const progress = useProgress();
  return (
    <ul className="rung-list tech-list">
      {items.map((a) => {
        const cls = CLASS_BY_KEY[a.cls];
        return (
          <li key={a.id} style={{ '--c': `var(--c-${cls.key})` }}>
            <a href={`#/a/${a.id}`}>
              <span className="rung-item-name">
                {a.name}
                {progress.learned[a.id] && (
                  <span className="nav-tick" aria-label={t('home.learnedMark')}>
                    {' '}
                    ✓
                  </span>
                )}
              </span>
              <span className="rung-item-cat tech-item-cls">
                <Tex>{cls.tex}</Tex> · {L(a.category)}
              </span>
              <span className="rung-item-sum">{a.summary}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

export default function TechniquePage({ techKey }) {
  const t = useT();
  const tech = techKey ? TECHNIQUE_BY_KEY[techKey] : null;

  if (!tech) {
    return (
      <div className="tech-page">
        <header className="page-head">
          <h1>{t('tech.title')}</h1>
          <p className="page-lede">{t('tech.lede')}</p>
        </header>
        <ul className="tech-index">
          {TECHNIQUES.map((x) => (
            <li key={x.key}>
              <a href={`#/t/${x.key}`}>
                <span className="tech-index-name">{x.name}</span>
                <span className="tech-index-count">{t('tech.count', { n: x.items.length })}</span>
                <span className="tech-index-blurb">
                  <RichText>{x.blurb}</RichText>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="tech-page">
      <header className="page-head">
        <p className="tech-crumb">
          <a href="#/t">{t('tech.all')}</a>
        </p>
        <h1>{tech.name}</h1>
        <p className="page-lede">
          <RichText>{tech.blurb}</RichText>
        </p>
        <p className="tech-count">{t('tech.count', { n: tech.items.length })}</p>
      </header>
      <AlgoList items={tech.items} />
      <nav className="tech-others" aria-label={t('tech.others')}>
        <h2>{t('tech.others')}</h2>
        <ul className="tech-chips">
          {TECHNIQUES.filter((x) => x !== tech).map((x) => (
            <li key={x.key}>
              <a className="tech-chip" href={`#/t/${x.key}`}>
                {x.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
