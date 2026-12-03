import { BY_ID } from '../algorithms/index.js';
import { PATHS } from '../algorithms/paths.js';
import { CLASS_BY_KEY } from '../lib/complexity.js';
import { useProgress } from '../lib/progress.js';
import { useT } from '../lib/i18n.js';
import { L } from '../lib/content.js';
import { Tex } from './Tex.jsx';

const PAGES = { '#/lower': 'lb.title', '#/np': 'np.title', '#/lp': 'lp.title', '#/master': 'side.master' };
const algosOf = (path) => path.units.flatMap((u) => u.items).filter((x) => !x.startsWith('#'));

function Progress({ path }) {
  const t = useT();
  const progress = useProgress();
  const ids = [...new Set(algosOf(path))];
  const n = ids.filter((id) => progress.learned[id]).length;
  return (
    <p className="study-progress">
      <span className="study-bar" aria-hidden="true">
        <span style={{ width: `${(n / ids.length) * 100}%` }} />
      </span>
      {t('paths.progress', { n, total: ids.length })}
    </p>
  );
}

export default function PathsPage({ pathKey }) {
  const t = useT();
  const progress = useProgress();
  const path = PATHS.find((p) => p.key === pathKey);

  if (!path) {
    return (
      <div className="paths-page">
        <header className="page-head">
          <h1>{t('paths.title')}</h1>
          <p className="page-lede">{t('paths.lede')}</p>
        </header>
        <ul className="tech-index paths-index">
          {PATHS.map((p) => (
            <li key={p.key}>
              <a href={`#/paths/${p.key}`}>
                <span className="tech-index-name">{p.course}</span>
                <span className="tech-index-count">{L(p.level)}</span>
                <span className="tech-index-blurb">{L(p.blurb)}</span>
                <span className="tech-index-blurb">
                  <Progress path={p} />
                </span>
              </a>
            </li>
          ))}
        </ul>
        <p className="lb-note paths-note">{t('paths.note')}</p>
      </div>
    );
  }

  return (
    <div className="paths-page">
      <header className="page-head">
        <p className="tech-crumb">
          <a href="#/paths">{t('paths.all')}</a>
        </p>
        <h1>{path.course}</h1>
        <p className="page-lede">{L(path.blurb)}</p>
        <Progress path={path} />
      </header>
      <ol className="path-units">
        {path.units.map((u, i) => (
          <li key={i} className="path-unit">
            <h2>{L(u.name)}</h2>
            <ol className="path-items">
              {u.items.map((item) => {
                if (item.startsWith('#')) {
                  return (
                    <li key={item} className="path-item is-page">
                      <a href={item}>{t(PAGES[item])}</a>
                      <span className="path-kind">{t('paths.page')}</span>
                    </li>
                  );
                }
                const a = BY_ID[item];
                if (!a) return null;
                const cls = CLASS_BY_KEY[a.cls];
                return (
                  <li key={item} className="path-item" style={{ '--c': `var(--c-${cls.key})` }}>
                    <a href={`#/a/${a.id}`}>{a.name}</a>
                    <span className="path-kind">
                      <Tex>{cls.tex}</Tex>
                    </span>
                    {progress.learned[a.id] && (
                      <span className="nav-tick" aria-label={t('home.learnedMark')}>
                        ✓
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </li>
        ))}
      </ol>
      <p className="lb-note paths-note">{t('paths.note')}</p>
    </div>
  );
}
