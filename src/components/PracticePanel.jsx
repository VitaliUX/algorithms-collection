import { useEffect, useMemo, useState } from 'react';
import { runPython, isPythonLoaded } from '../lib/pyodide.js';
import { checkProgram, parseResults, sameOutput, starterFrom } from '../lib/practice.js';
import { useT } from '../lib/i18n.js';

const storeKey = (id) => `growth-practice-${id}`;
const clipText = (s, n = 600) => (s.length > n ? `${s.slice(0, n)}…` : s);
const slope = (a, b) => Math.log(b.v / a.v) / Math.log(b.n / a.n);

export default function PracticePanel({ algo, input }) {
  const t = useT();
  const starter = useMemo(() => starterFrom(algo.parsed.code), [algo]);
  const [code, setCode] = useState(() => (typeof localStorage !== 'undefined' && localStorage.getItem(storeKey(algo.id))) || starter);
  const [status, setStatus] = useState('idle');
  const [tests, setTests] = useState(null);
  const [growth, setGrowth] = useState(null);
  const [failure, setFailure] = useState(null);

  useEffect(() => {
    try {
      if (code === starter) localStorage.removeItem(storeKey(algo.id));
      else localStorage.setItem(storeKey(algo.id), code);
    } catch {
      // Unsaved drafts are fine.
    }
  }, [code, starter, algo.id]);

  const run = async (calls, timeout) => {
    setStatus(isPythonLoaded() ? 'running' : 'loading');
    setFailure(null);
    const r = await runPython(checkProgram(code, algo.parsed.code, calls), { onStatus: setStatus, timeout });
    setStatus('idle');
    const res = parseResults(r.out);
    if (!res) setFailure(r.out || t('turn.stopped'));
    return res;
  };

  const check = async () => {
    const inputs = [input];
    for (let i = 0; i < 2 && algo.input.generate; i++) inputs.push({ ...input, ...algo.input.generate() });
    const calls = inputs.map((v) => algo.example(v));
    const res = await run(calls, 15000);
    if (res) setTests(res.map((r, i) => ({ ...r, call: calls[i], pass: r.user.ok && r.ref.ok && sameOutput(r.user.out, r.ref.out) })));
  };

  const measure = async () => {
    const sizes = (algo.scale?.sizes || []).filter((n) => n <= 512).slice(0, 4);
    const calls = sizes.map((n) => algo.example(algo.scale.input(n)));
    const res = await run(calls, 30000);
    if (res) setGrowth(res.map((r, i) => ({ n: sizes[i], yours: r.user.ok ? r.user.lines : null, ref: r.ref.lines, error: r.user.ok ? null : r.user.error })));
  };

  const busy = status !== 'idle';
  const passed = tests?.filter((x) => x.pass).length ?? 0;
  const canMeasure = algo.scale && !algo.scale.none && (algo.scale.sizes || []).some((n) => n <= 512);
  const ys = growth?.filter((g) => g.yours > 0) || [];
  const rs = growth?.filter((g) => g.ref > 0) || [];

  return (
    <div className="practice">
      <p className="practice-lede">{t('turn.lede')}</p>
      <label className="visually-hidden" htmlFor={`practice-${algo.id}`}>
        {t('turn.editor')}
      </label>
      <textarea
        id={`practice-${algo.id}`}
        className="runner-code practice-code"
        value={code}
        spellCheck={false}
        onChange={(e) => setCode(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            e.preventDefault();
            if (!busy) check();
          } else if (e.key === 'Tab' && !e.shiftKey && !e.altKey) {
            // Tab indents; Esc then Tab leaves the editor (see the hint below).
            if (e.currentTarget.dataset.escaped === '1') return;
            e.preventDefault();
            const el = e.currentTarget;
            const { selectionStart: a, selectionEnd: b } = el;
            setCode(`${code.slice(0, a)}    ${code.slice(b)}`);
            requestAnimationFrame(() => el.setSelectionRange(a + 4, a + 4));
          } else if (e.key === 'Escape') {
            e.currentTarget.dataset.escaped = '1';
          } else {
            e.currentTarget.dataset.escaped = '';
          }
        }}
        aria-describedby={`practice-hint-${algo.id}`}
      />
      <p className="runner-hint" id={`practice-hint-${algo.id}`}>
        {t('turn.hint')}
      </p>
      <div className="runner-bar">
        <button type="button" className="btn" onClick={check} disabled={busy}>
          {status === 'loading' ? t('turn.loading') : status === 'running' ? t('turn.running') : t('turn.check')}
        </button>
        {canMeasure && (
          <button type="button" className="btn is-quiet" onClick={measure} disabled={busy}>
            {t('turn.measure')}
          </button>
        )}
        <button type="button" className="btn is-quiet practice-reset" onClick={() => setCode(starter)} disabled={busy || code === starter}>
          {t('turn.reset')}
        </button>
      </div>

      <div aria-live="polite">
        {failure && <pre className="runner-out is-error">{clipText(failure, 1200)}</pre>}
        {tests && (
          <div className="practice-results">
            <p className={`practice-summary ${passed === tests.length ? 'is-pass' : 'is-fail'}`}>
              {passed === tests.length ? t('turn.allPass', { n: tests.length }) : t('turn.someFail', { p: passed, n: tests.length })}
            </p>
            <ol className="practice-tests">
              {tests.map((r, i) => (
                <li key={i} className={r.pass ? 'is-pass' : 'is-fail'}>
                  <p className="practice-test-head">
                    <strong>{r.pass ? `✓ ${t('turn.pass')}` : r.user.ok ? `✕ ${t('turn.fail')}` : `✕ ${t('turn.error')}`}</strong>
                    <span>
                      {t('turn.lines')}: {r.user.lines.toLocaleString()} {t('turn.yours')} · {r.ref.lines.toLocaleString()} {t('turn.ref')}
                    </span>
                  </p>
                  {!r.pass && (
                    <div className="practice-diff">
                      {r.user.ok ? (
                        <>
                          <div>
                            <span>{t('turn.expected')}</span>
                            <pre>{clipText(r.ref.out) || '(nothing printed)'}</pre>
                          </div>
                          <div>
                            <span>{t('turn.got')}</span>
                            <pre>{clipText(r.user.out) || '(nothing printed)'}</pre>
                          </div>
                        </>
                      ) : (
                        <pre className="is-error">
                          {r.user.error}
                          {r.user.line ? ` (line ${r.user.line})` : ''}
                        </pre>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </div>
        )}
        {growth && (
          <div className="practice-growth">
            <p>{t('turn.growthLede')}</p>
            <table className="cost-table">
              <thead>
                <tr>
                  <th scope="col">n</th>
                  <th scope="col" className="num">
                    {t('turn.yours')}
                  </th>
                  <th scope="col" className="num">
                    {t('turn.ref')}
                  </th>
                  <th scope="col" className="num">
                    ÷
                  </th>
                </tr>
              </thead>
              <tbody>
                {growth.map((g) => (
                  <tr key={g.n}>
                    <td>{g.n}</td>
                    <td className="num">{g.yours == null ? g.error?.split(':')[0] || '—' : g.yours.toLocaleString()}</td>
                    <td className="num">{g.ref.toLocaleString()}</td>
                    <td className="num">{g.yours && g.ref ? (g.yours / g.ref).toFixed(2) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {ys.length > 1 && rs.length > 1 && (
              <p className="practice-slopes">
                {t.rich('turn.exponent', {
                  a: <strong>{slope({ n: ys.at(-2).n, v: ys.at(-2).yours }, { n: ys.at(-1).n, v: ys.at(-1).yours }).toFixed(2)}</strong>,
                  b: <strong>{slope({ n: rs.at(-2).n, v: rs.at(-2).ref }, { n: rs.at(-1).n, v: rs.at(-1).ref }).toFixed(2)}</strong>,
                })}
              </p>
            )}
          </div>
        )}
      </div>

      <details className="practice-ref">
        <summary>{t('turn.reference')}</summary>
        <pre className="runner-out">{algo.parsed.code}</pre>
      </details>
    </div>
  );
}
