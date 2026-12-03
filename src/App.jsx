import { useCallback, useEffect, useMemo, useState } from 'react';
import { TEA_URL } from './lib/donate.js';
import { BY_ID } from './algorithms/index.js';
import { decodeInput, parseQuery } from './lib/share.js';
import Sidebar from './components/Sidebar.jsx';
import Home from './components/Home.jsx';
import AlgorithmPage from './components/AlgorithmPage.jsx';
import ComparePage from './components/ComparePage.jsx';
import Brand from './components/Brand.jsx';
import { routeMeta, applyMeta } from './lib/seo.js';
import { useT } from './lib/i18n.js';
import { getSettings, setSetting } from './lib/settings.js';
import RacePage from './components/RacePage.jsx';
import MasterPage from './components/MasterPage.jsx';
import ReviewPage from './components/ReviewPage.jsx';
import TechniquePage from './components/TechniquePage.jsx';
import LowerBoundsPage from './components/LowerBoundsPage.jsx';
import NpPage from './components/NpPage.jsx';
import LpPage from './components/LpPage.jsx';
import PathsPage from './components/PathsPage.jsx';
import EmbedPage from './components/EmbedPage.jsx';
import PrintPage from './components/PrintPage.jsx';
import CommandPalette from './components/CommandPalette.jsx';
import { SettingsDialog, ShortcutsDialog } from './components/Settings.jsx';

const MOBILE = '(max-width: 960px)';
const isMobile = () => window.matchMedia(MOBILE).matches;

// Desktop: the list is docked and its open/closed state is remembered.
// Mobile: it is a drawer that starts closed and closes after navigating.
function useNav() {
  const [open, setOpen] = useState(() => !isMobile() && localStorage.getItem('nav') !== 'closed');
  const toggle = () =>
    setOpen((o) => {
      if (!isMobile()) localStorage.setItem('nav', o ? 'closed' : 'open');
      return !o;
    });
  const afterNavigate = () => isMobile() && setOpen(false);
  return [open, toggle, afterNavigate];
}

const Icon = ({ children }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

// #/a/<id>?in=…&step=…   #/c/<class>   #/compare/<a>/<b>   #/
const parseHash = () => {
  const [path, query] = window.location.hash.replace(/^#/, '').split('?');
  const parts = path.split('/').filter(Boolean);
  // A prerendered page (a/<id>/index.html) opens its algorithm until the hash says otherwise.
  const page = window.location.pathname.match(/\/a\/([\w-]+)\/(?:index\.html)?$/);
  if (!parts.length && page) return { kind: 'a', id: page[1], query: parseQuery(query) };
  if (parts[0] === 'a' && parts[1]) return { kind: 'a', id: parts[1], query: parseQuery(query) };
  if (parts[0] === 'c' && parts[1]) return { kind: 'c', id: parts[1] };
  if (parts[0] === 't') return { kind: 't', id: parts[1] || '' };
  if (parts[0] === 'paths') return { kind: 'paths', id: parts[1] || '' };
  if (parts[0] === 'print' && parts[1]) return { kind: 'print', id: parts[1], query: parseQuery(query) };
  if (parts[0] === 'embed' && parts[1]) return { kind: 'embed', id: parts[1], query: parseQuery(query) };
  if (['race', 'master', 'review', 'lower', 'np', 'lp'].includes(parts[0])) return { kind: parts[0] };
  if (parts[0] === 'compare') return { kind: 'compare', a: parts[1] || 'bubble-sort', b: parts[2] || 'merge-sort' };
  return { kind: 'home' };
};

function useRoute() {
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const on = () => setRoute(parseHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

function useTheme() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    if (saved) return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  const toggle = () =>
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark';
      localStorage.setItem('theme', next);
      return next;
    });
  return [theme, toggle];
}

// Keys that work everywhere: ⌘K, Ctrl+K or / for search, ? for help, S for sound, D for descriptions.
function useGlobalKeys(open) {
  useEffect(() => {
    const onKey = (e) => {
      const typing = e.target.closest?.('input, textarea, select, [contenteditable]');
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        open('palette');
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
      if (e.key === '/') {
        e.preventDefault();
        open('palette');
      } else if (e.key === '?') open('keys');
      else if (e.key === 's' || e.key === 'S') setSetting('sound', !getSettings().sound);
      else if (e.key === 'd' || e.key === 'D') setSetting('textView', !getSettings().textView);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
}

export default function App() {
  const route = useRoute();
  const t = useT();
  const [dialog, setDialog] = useState(null);
  const open = useCallback((d) => setDialog(d), []);
  const closeDialog = useCallback(() => setDialog(null), []);
  useGlobalKeys(open);
  useEffect(() => {
    document.documentElement.lang = t.lang;
  }, [t.lang]);
  const [theme, toggleTheme] = useTheme();
  const [navOpen, toggleNav, afterNavigate] = useNav();
  const algo = ['a', 'embed', 'print'].includes(route.kind) ? BY_ID[route.id] : null;
  const shared = useMemo(() => (algo && route.query?.in ? decodeInput(algo, route.query.in) : null), [algo, route.query?.in]);
  const step = Number(route.query?.step) || 0;
  const pageKey = route.kind === 'compare' ? `${route.a}/${route.b}` : route.kind === 't' || route.kind === 'paths' ? `${route.kind}/${route.id}` : algo ? `${algo.id}?${route.query?.in || ''}` : route.kind;

  useEffect(() => {
    if (route.kind !== 'c') window.scrollTo(0, 0);
    applyMeta(routeMeta(route, algo));
  }, [route.kind, pageKey, algo]);

  if (route.kind === 'print' && algo) return <PrintPage key={pageKey} algo={algo} startInput={shared} autoPrint={route.query?.auto === '1'} />;
  if (route.kind === 'embed' && algo) return <EmbedPage key={pageKey} algo={algo} startInput={shared} startStep={shared ? step : 0} />;

  let page;
  if (['a', 'embed', 'print'].includes(route.kind) && !algo)
    page = (
      <div className="missing">
        <h1>No algorithm called “{route.id}”</h1>
        <p>
          It may have been renamed. <a href="#/">Browse all algorithms</a> instead.
        </p>
      </div>
    );
  else if (algo) page = <AlgorithmPage key={pageKey} algo={algo} startInput={shared} startStep={shared ? step : 0} />;
  else if (route.kind === 'compare') page = <ComparePage key={pageKey} aId={route.a} bId={route.b} />;
  else if (route.kind === 'race') page = <RacePage />;
  else if (route.kind === 'master') page = <MasterPage key={window.location.hash} />;
  else if (route.kind === 'review') page = <ReviewPage />;
  else if (route.kind === 'lower') page = <LowerBoundsPage />;
  else if (route.kind === 'np') page = <NpPage />;
  else if (route.kind === 'lp') page = <LpPage />;
  else if (route.kind === 'paths') page = <PathsPage key={route.id} pathKey={route.id} />;
  else if (route.kind === 't') page = <TechniquePage key={route.id} techKey={route.id} />;
  else page = <Home focusClass={route.kind === 'c' ? route.id : null} />;

  return (
    <div className={`app ${navOpen ? 'nav-open' : 'nav-closed'}`}>
      <a className="skip-link" href="#main" onClick={(e) => (e.preventDefault(), document.getElementById('main')?.focus())}>
        {t('skip')}
      </a>
      <header className="topbar">
        <button type="button" className="icon-btn topbar-btn" aria-expanded={navOpen} aria-controls="sidebar" aria-label={navOpen ? t('nav.hide') : t('nav.show')} title={navOpen ? t('nav.hide') : t('nav.show')} onClick={toggleNav}>
          <Icon>
            <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
            <path d="M9.5 4.5v15" />
            {navOpen ? <path d="M15.5 10l-2 2 2 2" /> : <path d="M13.5 10l2 2-2 2" />}
          </Icon>
        </button>
        <Brand className="topbar-brand" />
        <button type="button" className="topbar-search" onClick={() => open('palette')} aria-keyshortcuts="Meta+K Control+K /">
          <Icon>
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4.5 4.5" />
          </Icon>
          <span className="topbar-search-text">{t('top.search')}</span>
          <kbd aria-hidden="true">{/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘K' : 'Ctrl K'}</kbd>
        </button>
        <button type="button" className="icon-btn topbar-btn theme-btn" onClick={toggleTheme} aria-label={theme === 'dark' ? t('theme.toLight') : t('theme.toDark')} title={theme === 'dark' ? t('theme.toLight') : t('theme.toDark')}>
          {theme === 'dark' ? (
            <Icon>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
            </Icon>
          ) : (
            <Icon>
              <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
            </Icon>
          )}
        </button>
        <button type="button" className="icon-btn topbar-btn" onClick={() => open('settings')} aria-label={t('top.settings')} title={t('top.settings')} aria-haspopup="dialog">
          <Icon>
            <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
            <circle cx="16" cy="7" r="2" />
            <circle cx="10" cy="17" r="2" />
          </Icon>
        </button>
        {TEA_URL && (
          <a className="tea-link" href={TEA_URL} target="_blank" rel="noopener noreferrer" title={t('top.teaTitle')}>
            <Icon>
              <path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" />
              <path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16" />
              <path d="M8.5 3.5c-.8 1 .8 2-.1 3.2M12 3.5c-.8 1 .8 2-.1 3.2" />
            </Icon>
            <span className="tea-text">{t('top.tea')}</span>
            <span className="visually-hidden"> {t('top.newTab')}</span>
          </a>
        )}
      </header>
      <CommandPalette open={dialog === 'palette'} onClose={closeDialog} />
      <SettingsDialog open={dialog === 'settings'} onClose={closeDialog} onShortcuts={() => setDialog('keys')} />
      <ShortcutsDialog open={dialog === 'keys'} onClose={closeDialog} />
      <div id="sidebar" className="sidebar-wrap" inert={!navOpen}>
        <Sidebar currentId={algo?.id} current={route.kind} onNavigate={afterNavigate} />
      </div>
      {navOpen && <div className="scrim" onClick={toggleNav} aria-hidden="true" />}
      <main id="main" className="main" tabIndex={-1}>
        {page}
      </main>
    </div>
  );
}
