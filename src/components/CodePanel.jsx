import { useEffect, useRef, useState } from 'react';
import { Highlight } from 'prism-react-renderer';
import PythonRunner from './PythonRunner.jsx';
import { useT } from '../lib/i18n.js';

export const codeTheme = {
  plain: { color: 'var(--code-ink)', backgroundColor: 'transparent' },
  styles: [
    { types: ['comment'], style: { color: 'var(--tok-comment)', fontStyle: 'italic' } },
    { types: ['keyword', 'boolean'], style: { color: 'var(--tok-keyword)' } },
    { types: ['string', 'char'], style: { color: 'var(--tok-string)' } },
    { types: ['number'], style: { color: 'var(--tok-number)' } },
    { types: ['function', 'class-name'], style: { color: 'var(--tok-function)' } },
    { types: ['builtin'], style: { color: 'var(--tok-builtin)' } },
    { types: ['operator', 'punctuation'], style: { color: 'var(--tok-punct)' } },
  ],
};

// counts: Map(line index -> times reached so far). guess: { pending, picked, expected } while predicting.
export default function CodePanel({ code, active, counts, guess, onPick, runnerCode, practice, compact = false, label }) {
  const t = useT();
  const scroller = useRef(null);
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState('code');
  const first = active.size ? Math.min(...active) : -1;

  useEffect(() => {
    const box = scroller.current;
    if (!box || first < 0 || tab !== 'code') return;
    const line = box.querySelector(`[data-line="${first}"]`);
    if (!line) return;
    const top = line.offsetTop;
    const bottom = top + line.offsetHeight;
    if (top < box.scrollTop + 8 || bottom > box.scrollTop + box.clientHeight - 8) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      box.scrollTo({ top: Math.max(0, top - box.clientHeight / 3), behavior: reduce ? 'auto' : 'smooth' });
    }
  }, [first, tab]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const picking = guess?.pending;
  const tabs = [['code', t('code.python')], runnerCode && ['run', t('code.run')], practice && ['turn', t('code.yourTurn')]].filter(Boolean);
  // Arrow keys move between tabs, as in the ARIA tabs pattern.
  const onTabKey = (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    const i = (tabs.findIndex(([id]) => id === tab) + d + tabs.length) % tabs.length;
    setTab(tabs[i][0]);
    e.currentTarget.querySelector(`#tab-${tabs[i][0]}`)?.focus();
  };
  return (
    <section className={`code-panel ${picking ? 'is-picking' : ''} ${compact ? 'is-compact' : ''}`} aria-label={label || t('code.label')}>
      <header className="panel-head">
        {runnerCode || practice ? (
          <div className="tabs" role="tablist" aria-label={t('code.view')} onKeyDown={onTabKey}>
            {tabs.map(([id, label]) => (
              <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls="code-tabpanel" tabIndex={tab === id ? 0 : -1} className="tab" onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>
        ) : (
          <h2>{t('code.python')}</h2>
        )}
        {tab === 'code' && (
          <button type="button" className="text-btn" onClick={copy}>
            {copied ? t('code.copied') : t('code.copy')}
          </button>
        )}
      </header>
      <div id="code-tabpanel" role={runnerCode || practice ? 'tabpanel' : undefined} aria-labelledby={runnerCode || practice ? `tab-${tab}` : undefined}>
      {tab === 'turn' && practice ? (
        practice
      ) : tab === 'run' && runnerCode ? (
        <PythonRunner initialCode={runnerCode} />
      ) : (
        <>
          {picking && <p className="pick-hint">{t('code.pick')}</p>}
          <div className="code-scroll" ref={scroller} tabIndex={0} role="group" aria-label={t('code.view')}>
            <Highlight code={code} language="python" theme={codeTheme}>
              {({ tokens, getLineProps, getTokenProps }) => (
                <pre className="code">
                  {tokens.map((line, i) => {
                    const { key: _k, ...lineProps } = getLineProps({ line, key: i });
                    const c = counts?.get(i);
                    let mark = '';
                    if (guess?.expected && !picking) {
                      if (guess.expected.has(i)) mark = 'is-expected';
                      else if (guess.picked === i) mark = 'is-wrong';
                    }
                    const Tag = picking ? 'button' : 'div';
                    return (
                      <Tag
                        {...lineProps}
                        key={i}
                        data-line={i}
                        type={picking ? 'button' : undefined}
                        onClick={picking ? () => onPick(i) : undefined}
                        className={`code-line ${active.has(i) && !picking ? 'is-active' : ''} ${mark}`}
                      >
                        <span className="code-ln" aria-hidden="true">
                          {i + 1}
                        </span>
                        {counts && (
                          <span className="code-count" title={c ? t('code.reached', { n: c }) : undefined}>
                            {c ? `${c}×` : ''}
                          </span>
                        )}
                        <span className="code-text">
                          {line.map((token, k) => {
                            const { key: _t, ...tokenProps } = getTokenProps({ token, key: k });
                            return <span key={k} {...tokenProps} />;
                          })}
                        </span>
                      </Tag>
                    );
                  })}
                </pre>
              )}
            </Highlight>
          </div>
        </>
      )}
      </div>
    </section>
  );
}
