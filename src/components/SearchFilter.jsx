import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ALGORITHMS, CATEGORIES, TECHNIQUES } from '../algorithms/index.js';
import { useT } from '../lib/i18n.js';
import { L } from '../lib/content.js';

// One field for the sidebar: typing filters the algorithm list below and opens
// a list of matching categories, techniques and algorithms; the arrow opens the
// full filter list; the cross clears both the search and the filter.
// It follows the ARIA combobox pattern (input + listbox, active descendant).
const MAX_ALGOS = 8;

export const filterName = (filter) =>
  !filter ? '' : filter.startsWith('c:') ? L(filter.slice(2)) : TECHNIQUES.find((x) => x.key === filter.slice(2))?.name || '';

export default function SearchFilter({ query, setQuery, filter, setFilter, onNavigate }) {
  const t = useT();
  const id = useId();
  const box = useRef(null);
  const input = useRef(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const q = query.trim().toLowerCase();
  const sections = useMemo(() => {
    const has = (s) => !q || s.toLowerCase().includes(q);
    const cats = CATEGORIES.filter((c) => has(L(c)) || has(c)).map((c) => ({ kind: 'filter', value: `c:${c}`, label: L(c) }));
    const techs = TECHNIQUES.filter((x) => has(x.name)).map((x) => ({ kind: 'filter', value: `t:${x.key}`, label: x.name }));
    const algos = q
      ? ALGORITHMS.filter((a) => has(a.name) || has(a.nameEn || ''))
          .slice(0, MAX_ALGOS)
          .map((a) => ({ kind: 'algo', value: a.id, label: a.name }))
      : [];
    return [
      [t('side.category'), cats],
      [t('side.technique'), techs],
      [t('side.tab.algos'), algos],
    ].filter(([, items]) => items.length);
  }, [q, t]);
  const flat = sections.flatMap(([, items]) => items);

  useEffect(() => setActive(-1), [q, open]);
  // Close when focus or a click leaves the control.
  useEffect(() => {
    if (!open) return;
    const away = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('focusin', away);
    };
  }, [open]);

  const choose = (item) => {
    if (item.kind === 'filter') {
      setFilter(item.value === filter ? '' : item.value);
      setQuery('');
    } else {
      location.hash = `#/a/${item.value}`;
      setQuery('');
      onNavigate?.();
    }
    setOpen(false);
    input.current?.focus();
  };
  const reset = () => {
    setQuery('');
    setFilter('');
    setOpen(false);
    input.current?.focus();
  };

  const onKey = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) return setOpen(true);
      const d = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => (flat.length ? (i + d + flat.length) % flat.length : -1));
    } else if (e.key === 'Enter' && open && flat[active]) {
      e.preventDefault();
      choose(flat[active]);
    } else if (e.key === 'Escape') {
      if (open) setOpen(false);
      else if (query || filter) reset();
    }
  };

  const optId = (i) => `${id}-opt-${i}`;
  const chosen = filterName(filter);
  let n = -1;

  return (
    <div className={`search-combo${filter ? ' is-filtered' : ''}${open ? ' is-open' : ''}`} ref={box}>
      <svg className="search-combo-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <circle cx="11" cy="11" r="6.5" />
        <path d="M16 16l4.5 4.5" />
      </svg>
      {chosen && (
        <span className="combo-chip" title={chosen}>
          {chosen}
        </span>
      )}
      <label className="visually-hidden" htmlFor="search">
        {chosen ? `${t('side.search')} (${chosen})` : t('side.search')}
      </label>
      <input
        ref={input}
        id="search"
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open && active >= 0 ? optId(active) : undefined}
        placeholder={chosen ? '' : t('side.search')}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={onKey}
        autoComplete="off"
        spellCheck={false}
      />
      {(query || filter) && (
        <button type="button" className="combo-btn combo-clear" onClick={reset} aria-label={t('side.reset')} title={t('side.reset')}>
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M4 4l8 8M12 4l-8 8" />
          </svg>
        </button>
      )}
      <button
        type="button"
        className="combo-btn combo-toggle"
        tabIndex={-1}
        aria-label={t('side.allCategories')}
        title={t('side.allCategories')}
        aria-expanded={open}
        aria-controls={`${id}-list`}
        onClick={() => {
          setOpen((o) => !o);
          input.current?.focus();
        }}
      >
        <svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true">
          <path d="M2 3.5l3 3 3-3" />
        </svg>
      </button>
      <div className="combo-pop" hidden={!open}>
        <ul id={`${id}-list`} role="listbox" aria-label={t('side.allCategories')}>
          {sections.map(([title, items]) => (
            <li key={title} role="presentation">
              <p className="combo-group" role="presentation" aria-hidden="true">
                {title}
              </p>
              <ul role="group" aria-label={title}>
                {items.map((item) => {
                  n += 1;
                  const i = n;
                  const selected = item.kind === 'filter' && item.value === filter;
                  return (
                    <li
                      key={item.value}
                      id={optId(i)}
                      role="option"
                      aria-selected={selected}
                      className={`combo-opt${i === active ? ' is-active' : ''}${item.kind === 'algo' ? ' is-algo' : ''}`}
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => choose(item)}
                      onPointerEnter={() => setActive(i)}
                    >
                      <span>{item.label}</span>
                      {selected && (
                        <span className="combo-check" aria-hidden="true">
                          ✓
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
          {!flat.length && (
            <li role="presentation" className="combo-empty">
              {t('side.nothing', { q: query })}
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
