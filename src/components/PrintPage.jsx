import { useEffect, useMemo } from 'react';
import { Highlight } from 'prism-react-renderer';
import { CLASS_BY_KEY } from '../lib/complexity.js';
import { questionsFor } from '../lib/quiz.js';
import { algoLink } from '../lib/share.js';
import { formatField } from '../lib/input.js';
import { initialInput } from '../algorithms/index.js';
import { runStats } from '../algorithms/calcs.js';
import { Tex, RichText } from './Tex.jsx';
import Stage from './Stage.jsx';
import { codeTheme } from './CodePanel.jsx';
import { CostTable, lineCounts, runSafely, showVar } from './AlgorithmPage.jsx';
import LineCostTable from './LineCostTable.jsx';
import { useT } from '../lib/i18n.js';
import { L } from '../lib/content.js';

// Evenly spaced steps, always including the first and the last.
export function pickSteps(count, want = 6) {
  const n = Math.min(want, count);
  if (n <= 1) return [0];
  return [...new Set(Array.from({ length: n }, (_, i) => Math.round((i * (count - 1)) / (n - 1))))];
}

// A printable handout of one algorithm: #/print/<id>?in=…  Opened from
// "Save as PDF", it starts the browser's print dialog, where the reader
// picks "Save as PDF".
export default function PrintPage({ algo, startInput, autoPrint = false }) {
  const t = useT();
  const cls = CLASS_BY_KEY[algo.cls];
  const input = startInput || initialInput(algo);
  const frames = useMemo(() => runSafely(algo, input), [algo, input]);
  const steps = useMemo(() => pickSteps(frames.length), [frames]);
  const totals = useMemo(() => lineCounts(algo, frames), [algo, frames]);
  const calcRows = useMemo(() => {
    try {
      return algo.calc ? algo.calc(input, runStats(frames)) : [];
    } catch {
      return [];
    }
  }, [algo, input, frames]);
  const questions = useMemo(() => questionsFor(algo), [algo]);
  const link = typeof window === 'undefined' ? '' : algoLink(algo.id, startInput).replace('/print/', '/a/');
  const fields = (algo.input.fields || []).filter((f) => input[f.key] != null);

  // Print in the light theme, whatever the reader uses on screen.
  useEffect(() => {
    const root = document.documentElement;
    const before = root.dataset.theme;
    root.dataset.theme = 'light';
    document.title = t('print.docTitle', { name: algo.name });
    let cancelled = false;
    if (autoPrint) document.fonts.ready.then(() => setTimeout(() => !cancelled && window.print(), 400));
    return () => {
      cancelled = true;
      root.dataset.theme = before;
    };
  }, [algo, autoPrint]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <main className="handout algo" style={{ '--accent': `var(--c-${cls.key})`, '--accent-soft': `var(--c-${cls.key}-soft)` }}>
      <p className="handout-bar no-print">
        {t.rich('print.bar', { pdf: <strong>{t('print.savePdf')}</strong> })}{' '}
        <button type="button" className="btn" onClick={() => window.print()}>
          {t('print.button')}
        </button>
      </p>

      <header className="handout-head">
        <p className="handout-brand">{t('print.brand')}</p>
        <h1>{algo.name}</h1>
        <p className="handout-meta">
          <span className="class-chip is-static">
            <Tex>{cls.tex}</Tex>
            <span>{cls.name}</span>
          </span>
          <span>{L(algo.category)}</span>
        </p>
        <p className="handout-summary">{algo.summary}</p>
      </header>

      <section className="handout-section">
        <h2>{t('algo.cost')}</h2>
        <CostTable algos={[algo]} />
      </section>

      <section className="handout-section">
        <h2>{t('algo.how')}</h2>
        {algo.description.map((p, k) => (
          <p key={k}>
            <RichText>{p}</RichText>
          </p>
        ))}
      </section>

      {algo.invariant && (
        <section className="handout-section">
          <h2>{t('algo.invariant')}</h2>
          <p>
            <RichText>{algo.invariant}</RichText>
          </p>
        </section>
      )}

      {algo.uses.length > 0 && (
        <section className="handout-section">
          <h2>{t('algo.uses')}</h2>
          <ul className="uses">
            {algo.uses.map((u, k) => (
              <li key={k}>
                <RichText>{u}</RichText>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="handout-section">
        <h2>{t('algo.formulas')}</h2>
        <dl className="formulas">
          {algo.formulas.map((f, k) => (
            <div className="formula" key={k}>
              <dt>
                <RichText>{f.label}</RichText>
              </dt>
              <dd>
                <Tex block>{f.tex}</Tex>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="handout-section handout-run">
        <h2>{t('print.steps')}</h2>
        {fields.length > 0 && (
          <p className="handout-input">
            {t('print.input')}{' '}
            {fields.map((f, k) => (
              <span key={f.key}>
                {k > 0 && '; '}
                {f.label.toLowerCase()} <code>{formatField(f, input[f.key])}</code>
              </span>
            ))}
            .
            <span className="handout-count">
              {t('print.showing', { n: steps.length, total: frames.length })}
            </span>
          </p>
        )}
        <ol className="handout-steps">
          {steps.map((i) => {
            const vars = Object.entries(frames[i].vars || {});
            return (
              <li key={i} className="handout-step">
                <p className="handout-step-no">
                  {t('ctl.stepOf', { i: i + 1, n: frames.length })}
                </p>
                <Stage frame={frames[i]} legend />
                <p className="handout-note">
                  <RichText>{frames[i].note || ''}</RichText>
                </p>
                {vars.length > 0 && (
                  <p className="handout-vars">
                    {vars.map(([k, v]) => (
                      <code key={k}>
                        {k.includes(' ') ? L(k) : k} = {showVar(v)}
                      </code>
                    ))}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {calcRows.length > 0 && (
        <section className="handout-section">
          <h2>{t('algo.inNumbersTitle')}</h2>
          <ul className="calc-list">
            {calcRows.map((c, k) => (
              <li key={k} className="calc-row">
                <p className="calc-label">
                  <RichText>{c.label}</RichText>
                </p>
                <Tex block>{c.tex}</Tex>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="handout-section handout-code">
        <h2>Python</h2>
        <Highlight code={algo.parsed.code} language="python" theme={codeTheme}>
          {({ tokens, getLineProps, getTokenProps }) => (
            <pre className="code">
              {tokens.map((line, i) => {
                const { key: _k, ...lineProps } = getLineProps({ line, key: i });
                return (
                  <div {...lineProps} key={i} className="code-line">
                    <span className="code-ln">{i + 1}</span>
                    <span className="code-text">
                      {line.map((token, k) => {
                        const { key: _t, ...tokenProps } = getTokenProps({ token, key: k });
                        return <span key={k} {...tokenProps} />;
                      })}
                    </span>
                  </div>
                );
              })}
            </pre>
          )}
        </Highlight>
      </section>

      <section className="handout-section">
        <h2>{t('print.lines')}</h2>
        <LineCostTable algo={algo} soFar={totals} total={totals} />
      </section>

      <section className="handout-section handout-quiz">
        <h2>{t('algo.check')}</h2>
        <ol>
          {questions.map((q, i) => (
            <li key={i}>
              <p className="handout-q">
                <RichText>{q.q}</RichText>
              </p>
              <ol type="a">
                {q.options.map((o, k) => (
                  <li key={k}>
                    <RichText>{o}</RichText>
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ol>
        <div className="handout-answers">
          <h3>{t('print.answers')}</h3>
          <ol>
            {questions.map((q, i) => (
              <li key={i}>
                <strong>{'abcdefgh'[q.answer]}.</strong> <RichText>{q.why}</RichText>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="handout-foot">
        {t('print.link')} <a href={link}>{link}</a>
      </footer>
    </main>
  );
}
