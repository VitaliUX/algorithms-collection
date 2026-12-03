import { useEffect, useMemo, useRef, useState } from 'react';
import { GROUPS, ALGORITHMS, CATEGORIES } from '../algorithms/index.js';
import { CLASSES } from '../lib/complexity.js';
import { Tex } from './Tex.jsx';
import { useProgress } from '../lib/progress.js';
import Brand from './Brand.jsx';
import SearchFilter from './SearchFilter.jsx';
import { useT } from '../lib/i18n.js';
import { REVIEW_ENABLED } from '../lib/review.js';
import { L } from '../lib/content.js';

// Small line icons for the tool links above the algorithm list.
const ToolIcon = ({ d }) => (
  <svg className="nav-tool-icon" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ICONS = {
  // Two small bar charts split by a divider: two algorithms side by side.
  compare: 'M10 3v14M3.5 16V12M6.5 16V8M13.5 16V10M16.5 16V5',
  race: 'M4 17V3M4 4h10l-2 3 2 3H4',
  master: 'M10 3v4M10 7l-5 4M10 7l5 4M5 11v3M15 11v3M3 17h4M13 17h4',
  review: 'M15.5 8A6 6 0 1 0 16 12M16 4v4h-4',
  techniques: 'M3 4h6v5H3zM11 4h6v5h-6zM3 11h6v5H3zM11 11h6v5h-6z',
  lower: 'M3 16h14M5 16V9M10 16V5M15 16v-4M3 3l14 0',
  np: 'M4 5h4v4H4zM12 11h4v4h-4zM8 7l4 6',
  lp: 'M3 16L6 5l9 2 2 9zM3 12l14-6',
  paths: 'M4 16c4 0 4-5 8-5s4-6 4-6M4 16h0M16 5h0',
};

const SHOW_FOOT = false;

// Secondary pages, listed on the sidebar's Tools tab.
const TOOLS = [
  { key: 'paths', href: '#/paths', route: 'paths' },
  { key: 'compare', href: '#/compare/bubble-sort/merge-sort', route: 'compare' },
  { key: 'race', href: '#/race', route: 'race' },
  { key: 'techniques', href: '#/t', route: 't' },
  { key: 'master', href: '#/master', route: 'master' },
  { key: 'lower', href: '#/lower', route: 'lower' },
  { key: 'np', href: '#/np', route: 'np' },
  { key: 'lp', href: '#/lp', route: 'lp' },
  { key: 'review', href: '#/review', route: 'review', on: REVIEW_ENABLED },
];

// 'topic' (default): groups are categories, each row tagged with its class;
// 'growth': groups are complexity classes. Remembered between visits.
const GROUP_KEY = 'growth-nav-group';
const readGroupBy = () => {
  try {
    return localStorage.getItem(GROUP_KEY) === 'growth' ? 'growth' : 'topic';
  } catch {
    return 'topic';
  }
};
const CLASS_BY_KEY = Object.fromEntries(CLASSES.map((c) => [c.key, c]));
// 'O(n \\log n)' -> 'n \\log n', for the small tag on each row.
const classTag = (key) => CLASS_BY_KEY[key]?.tex.replace(/^O\((.*)\)$/, '$1') || '';
// Algorithms in growth order, so each topic lists slowest-growing first.
const BY_GROWTH = GROUPS.flatMap((g) => g.items);

const matches = (a, filter) =>
  !filter || (filter.startsWith('c:') ? a.category === filter.slice(2) : a.techniques.includes(filter.slice(2)));

export default function Sidebar({ currentId, current, onNavigate }) {
  const progress = useProgress();
  const t = useT();
  const learnedCount = ALGORITHMS.filter((a) => progress.learned[a.id]).length;
  const [query, setQuery] = useState('');
  // '' | 'c:<category>' | 't:<technique>'
  const [filter, setFilter] = useState('');

  const [groupBy, setGroupBy] = useState(readGroupBy);
  const chooseGroupBy = (v) => {
    setGroupBy(v);
    try {
      localStorage.setItem(GROUP_KEY, v);
    } catch {}
  };

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const keep = (a) => matches(a, filter) && (!q || a.name.toLowerCase().includes(q) || L(a.category).toLowerCase().includes(q) || (a.nameEn || '').toLowerCase().includes(q) || a.summary.toLowerCase().includes(q));
    const base =
      groupBy === 'topic'
        ? CATEGORIES.map((c) => ({ key: c, topic: true, name: L(c), items: BY_GROWTH.filter((a) => a.category === c) })).sort((x, y) => x.name.localeCompare(y.name))
        : GROUPS;
    return base.map((g) => ({ ...g, items: g.items.filter(keep) })).filter((g) => g.items.length);
  }, [query, filter, groupBy]);
  const shown = groups.reduce((n, g) => n + g.items.length, 0);

  const tools = TOOLS.filter((x) => x.on !== false);
  const onTool = tools.some((x) => x.route === current);
  const [tab, setTab] = useState(onTool ? 'tools' : 'algos');
  // Follow the route: opening a tool page shows the Tools tab, an algorithm the list.
  useEffect(() => {
    if (onTool) setTab('tools');
    else if (currentId) setTab('algos');
  }, [onTool, currentId]);
  const tabRow = useRef(null);
  const TABS = [
    ['algos', t('side.tab.algos')],
    ['tools', t('side.tab.tools')],
  ];
  // Arrow keys move between tabs, as in the ARIA tabs pattern.
  const onTabKey = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = tab === 'algos' ? 'tools' : 'algos';
    setTab(next);
    tabRow.current?.querySelector(`#side-tab-${next}`)?.focus();
  };

  return (
    <nav className="sidebar" aria-label={t('side.label')}>
      <Brand onClick={onNavigate} className="sidebar-brand" />
      <div className="side-tabs" role="tablist" aria-label={t('side.label')} ref={tabRow} onKeyDown={onTabKey}>
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`side-tab-${id}`}
            className="side-tab"
            aria-selected={tab === id}
            aria-controls={`side-panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="side-panel" id="side-panel-algos" role="tabpanel" aria-labelledby="side-tab-algos" hidden={tab !== 'algos'}>
      <div className="filters">
        <SearchFilter query={query} setQuery={setQuery} filter={filter} setFilter={setFilter} onNavigate={onNavigate} />
        <div className="group-by" role="radiogroup" aria-label={t('side.groupBy')}>
          <span className="group-by-label" aria-hidden="true">
            {t('side.groupBy')}
          </span>
          {[
            ['topic', t('side.byTopic')],
            ['growth', t('side.byGrowth')],
          ].map(([v, label]) => (
            <button key={v} type="button" role="radio" aria-checked={groupBy === v} className="group-by-opt" onClick={() => chooseGroupBy(v)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="nav-groups">
        {groups.map((g) => (
          <section className={`nav-group${g.topic ? ' is-topic' : ''}`} key={g.key} style={g.topic ? undefined : { '--c': `var(--c-${g.key})` }}>
            <h2 className="nav-group-head">
              {g.topic ? (
                <span className="nav-topic-name">{g.name}</span>
              ) : (
                <a href={`#/c/${g.key}`} onClick={onNavigate}>
                  <Tex>{g.tex}</Tex>
                  <span className="nav-group-name">{g.name}</span>
                </a>
              )}
            </h2>
            <ul>
              {g.items.map((a) => (
                <li key={a.id} style={g.topic ? { '--c': `var(--c-${a.cls})` } : undefined}>
                  <a href={`#/a/${a.id}`} aria-current={a.id === currentId ? 'page' : undefined} onClick={onNavigate}>
                    <span>{a.name}</span>
                    {g.topic && (
                      <span className="nav-cls" aria-hidden="true">
                        <Tex>{classTag(a.cls)}</Tex>
                      </span>
                    )}
                    {progress.learned[a.id] && (
                      <span className="nav-tick" aria-label="learned">
                        ✓
                      </span>
                    )}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {!shown && (
          <p className="nav-empty">
            {t('side.nothing', { q: query })}{' '}
            <button
              type="button"
              className="text-btn"
              onClick={() => {
                setQuery('');
                setFilter('');
              }}
            >
              {t('side.clear')}
            </button>
          </p>
        )}
      </div>
      </div>
      <div className="side-panel" id="side-panel-tools" role="tabpanel" aria-labelledby="side-tab-tools" hidden={tab !== 'tools'}>
        <ul className="nav-toollist">
          {tools.map((x) => (
            <li key={x.key}>
              <a href={x.href} aria-current={current === x.route ? 'page' : undefined} onClick={onNavigate}>
                <ToolIcon d={ICONS[x.key]} />
                <span>{t(`side.${x.key}`)}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      {/* Hidden for now: learned / shown count. */}
      {SHOW_FOOT && (
        <div className="sidebar-foot">
          <span>
            {shown === ALGORITHMS.length ? t('side.learned', { n: learnedCount, total: ALGORITHMS.length }) : t('side.shown', { n: shown, total: ALGORITHMS.length })}
          </span>
        </div>
      )}
    </nav>
  );
}
