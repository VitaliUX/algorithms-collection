import { useMemo, useState } from 'react';
import Dialog from './Dialog.jsx';
import { ALGORITHMS } from '../algorithms/index.js';
import { CLASSES, CLASS_BY_KEY } from '../lib/complexity.js';
import { texToText } from '../lib/seo.js';
import { useT } from '../lib/i18n.js';
import { Tex } from './Tex.jsx';
import { L } from '../lib/content.js';
import { REVIEW_ENABLED } from '../lib/review.js';

const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}!^ ]/gu, ' ').replace(/\s+/g, ' ').trim();

// Scores a query against an item: 3 = name starts with it, 2 = a word starts
// with it, 1 = found anywhere in the name or keywords, 0 = no match.
export function score(item, q) {
  if (!q) return 1;
  const name = norm(item.name);
  if (name.startsWith(q)) return 3;
  if (name.split(' ').some((w) => w.startsWith(q))) return 2;
  return name.includes(q) || item.keys.includes(q) ? 1 : 0;
}

export function paletteItems(t) {
  const pages = [
    { href: '#/', name: t('pal.home'), group: t('pal.pages'), keys: 'home start' },
    { href: '#/race', name: t('side.race'), group: t('pal.pages'), keys: 'race sorting all' },
    { href: '#/master', name: t('side.master'), group: t('pal.pages'), keys: 'master theorem recurrence divide conquer' },
    ...(REVIEW_ENABLED ? [{ href: '#/review', name: t('side.review'), group: t('pal.pages'), keys: 'review spaced repetition quiz' }] : []),
    { href: '#/compare/bubble-sort/merge-sort', name: t('side.compare'), group: t('pal.pages'), keys: 'compare versus vs' },
  ];
  const classes = CLASSES.filter((c) => ALGORITHMS.some((a) => a.cls === c.key)).map((c) => ({
    href: `#/c/${c.key}`,
    name: t('pal.classTime', { name: c.name }),
    tex: c.tex,
    group: t('pal.classes'),
    keys: norm(`${texToText(c.tex)} ${c.tex} ${c.name} ${c.nameEn || ''}`),
  }));
  const algos = ALGORITHMS.map((a) => ({
    href: `#/a/${a.id}`,
    name: a.name,
    tex: CLASS_BY_KEY[a.cls].tex,
    group: L(a.category),
    keys: norm(`${a.nameEn || ''} ${L(a.category)} ${a.category} ${CLASS_BY_KEY[a.cls].name} ${texToText(CLASS_BY_KEY[a.cls].tex)} ${a.summary}`),
  }));
  return [...algos, ...classes, ...pages];
}

export default function CommandPalette({ open, onClose }) {
  const t = useT();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const all = useMemo(() => paletteItems(t), [t.lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const results = useMemo(() => {
    const q = norm(query);
    return all
      .map((item) => ({ item, s: score(item, q) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 12)
      .map((r) => r.item);
  }, [all, query]);

  const close = () => {
    setQuery('');
    setActive(0);
    onClose();
  };
  const go = (item) => {
    if (!item) return;
    window.location.hash = item.href.slice(1);
    close();
  };

  const onKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      go(results[active]);
    }
  };

  return (
    <Dialog open={open} onClose={close} className="palette" labelledBy="palette-label">
      <label id="palette-label" htmlFor="palette-input" className="visually-hidden">
        {t('pal.label')}
      </label>
      <input
        id="palette-input"
        className="palette-input"
        role="combobox"
        aria-expanded="true"
        aria-controls="palette-list"
        aria-autocomplete="list"
        aria-activedescendant={results[active] ? `pal-${active}` : undefined}
        placeholder={t('pal.placeholder')}
        value={query}
        autoFocus
        autoComplete="off"
        spellCheck={false}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={onKey}
      />
      <ul id="palette-list" role="listbox" className="palette-list" aria-label={t('pal.label')}>
        {results.map((r, i) => (
          <li
            key={r.href}
            id={`pal-${i}`}
            role="option"
            aria-selected={i === active}
            className={i === active ? 'is-active' : ''}
            onMouseMove={() => setActive(i)}
            onClick={() => go(r)}
          >
            <span className="palette-name">{r.name}</span>
            <span className="palette-meta">
              {r.tex && <Tex>{r.tex}</Tex>}
              <span>{r.group}</span>
            </span>
          </li>
        ))}
      </ul>
      {!results.length && (
        <p className="palette-empty" role="status">
          {t('pal.none')}
        </p>
      )}
      <p className="palette-hint" aria-hidden="true">
        {t('pal.hint')}
      </p>
    </Dialog>
  );
}
