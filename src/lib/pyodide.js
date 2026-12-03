// Runs Python in the browser with Pyodide, inside a worker so an endless loop
// can be stopped without freezing the page. Pyodide (about 10 MB) is fetched
// from the jsDelivr CDN the first time someone presses Run.
const PYODIDE_VERSION = '0.27.2';
const BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

const WORKER_SOURCE = `
let ready = null;
async function boot() {
  importScripts('${BASE}pyodide.js');
  const py = await loadPyodide({ indexURL: '${BASE}' });
  return py;
}
self.onmessage = async (e) => {
  const { code, id } = e.data;
  const out = [];
  try {
    if (!ready) {
      self.postMessage({ id, status: 'loading' });
      ready = boot();
    }
    const py = await ready;
    self.postMessage({ id, status: 'running' });
    py.setStdout({ batched: (s) => out.push(s) });
    py.setStderr({ batched: (s) => out.push(s) });
    const ns = py.globals.get('dict')();
    await py.runPythonAsync(code, { globals: ns });
    ns.destroy();
    self.postMessage({ id, ok: true, out: out.join('\\n') });
  } catch (err) {
    out.push(String(err && err.message ? err.message : err));
    self.postMessage({ id, ok: false, out: out.join('\\n') });
  }
};
`;

let worker = null;
let loaded = false;
let seq = 0;

const spawn = () => {
  const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: 'text/javascript' }));
  worker = new Worker(url);
  URL.revokeObjectURL(url);
  loaded = false;
};

// onStatus receives 'loading' (downloading Python) or 'running'.
export function runPython(code, { onStatus, timeout = 10000, loadTimeout = 90000 } = {}) {
  if (!worker) spawn();
  const id = ++seq;
  return new Promise((resolve) => {
    let timer = null;
    const arm = (ms, message) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        worker.terminate();
        worker = null;
        resolve({ ok: false, out: message, stopped: true });
      }, ms);
    };
    arm(loaded ? timeout : loadTimeout, 'Python could not be downloaded. Check the connection and try again.');
    const onMessage = (e) => {
      if (e.data.id !== id) return;
      if (e.data.status) {
        onStatus?.(e.data.status);
        if (e.data.status === 'running') {
          loaded = true;
          arm(timeout, `Stopped after ${timeout / 1000} seconds. Look for a loop that never ends, or use a smaller input.`);
        }
        return;
      }
      clearTimeout(timer);
      worker?.removeEventListener('message', onMessage);
      resolve(e.data);
    };
    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', () => {
      clearTimeout(timer);
      worker = null;
      resolve({ ok: false, out: 'Python failed to start in this browser.' });
    }, { once: true });
    worker.postMessage({ id, code });
  });
}

export const isPythonLoaded = () => loaded;
