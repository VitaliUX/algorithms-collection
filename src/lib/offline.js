// Offline support: a service worker (public/sw.js) caches the app shell, every
// file the app loads, and Pyodide once it has been downloaded.
export function registerOffline() {
  if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        // Cache everything this page has already loaded (scripts, styles, fonts).
        const urls = performance
          .getEntriesByType('resource')
          .map((e) => e.name)
          .filter((u) => u.startsWith(location.origin));
        reg.active?.postMessage({ type: 'cache', urls: [location.href.split('#')[0], ...urls] });
      })
      .catch(() => {});
  });
}

export const offlineSupported = () => import.meta.env.PROD && typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
