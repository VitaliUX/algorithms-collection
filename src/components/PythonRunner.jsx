import { useT } from '../lib/i18n.js';
import { useEffect, useState } from 'react';
import { runPython, isPythonLoaded } from '../lib/pyodide.js';

export default function PythonRunner({ initialCode }) {
  const t = useT();
  const [code, setCode] = useState(initialCode);
  const [edited, setEdited] = useState(false);
  const [status, setStatus] = useState('idle');
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!edited) setCode(initialCode);
  }, [initialCode, edited]);

  const run = async () => {
    setStatus(isPythonLoaded() ? 'running' : 'loading');
    setResult(null);
    const r = await runPython(code, { onStatus: setStatus });
    setResult(r);
    setStatus('idle');
  };

  const busy = status !== 'idle';
  return (
    <div className="runner">
      <label className="visually-hidden" htmlFor="runner-code">
        {t('py.editor')}
      </label>
      <textarea
        id="runner-code"
        className="runner-code"
        value={code}
        spellCheck={false}
        onChange={(e) => {
          setCode(e.target.value);
          setEdited(true);
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Escape' && e.key !== 'Tab') e.currentTarget.dataset.escaped = '';
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            e.preventDefault();
            if (!busy) run();
          } else if (e.key === 'Escape') {
            e.currentTarget.dataset.escaped = '1';
          } else if (e.key === 'Tab' && !e.shiftKey) {
            // Esc, then Tab, leaves the editor instead of indenting.
            if (e.currentTarget.dataset.escaped === '1') return;
            e.preventDefault();
            const el = e.currentTarget;
            const { selectionStart: a, selectionEnd: b } = el;
            const next = `${code.slice(0, a)}    ${code.slice(b)}`;
            setCode(next);
            setEdited(true);
            requestAnimationFrame(() => el.setSelectionRange(a + 4, a + 4));
          }
        }}
      />
      <div className="runner-bar">
        <button type="button" className="btn" onClick={run} disabled={busy}>
          {status === 'loading' ? t('turn.loading') : status === 'running' ? t('turn.running') : t('py.run')}
        </button>
        {edited && (
          <button
            type="button"
            className="btn is-quiet"
            onClick={() => {
              setEdited(false);
              setCode(initialCode);
            }}
          >
            {t('py.reset')}
          </button>
        )}
        <span className="runner-hint">
          {status === 'loading' ? t('py.firstRun') : t('py.hint')}
        </span>
      </div>
      {result && (
        <pre className={`runner-out ${result.ok ? '' : 'is-error'}`} aria-live="polite">
          {result.out || (result.ok ? t('py.noOutput') : '')}
        </pre>
      )}
    </div>
  );
}
