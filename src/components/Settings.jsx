import { useState } from 'react';
import Dialog from './Dialog.jsx';
import { TEXT_SIZES, setSetting, useSettings } from '../lib/settings.js';
import { LANGUAGES, useT } from '../lib/i18n.js';
import { offlineSupported } from '../lib/offline.js';
import { runPython, isPythonLoaded } from '../lib/pyodide.js';

function Toggle({ id, label, hint, checked, onChange }) {
  return (
    <div className="setting">
      <div className="setting-row">
        <label htmlFor={id}>{label}</label>
        <input id={id} type="checkbox" role="switch" className="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-describedby={hint ? `${id}-hint` : undefined} />
      </div>
      {hint && (
        <p className="setting-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
    </div>
  );
}

export function SettingsDialog({ open, onClose, onShortcuts }) {
  const s = useSettings();
  const t = useT();
  const [py, setPy] = useState(isPythonLoaded() ? 'done' : 'idle');
  const sizeIndex = TEXT_SIZES.indexOf(s.textSize);

  const warmPython = async () => {
    setPy('loading');
    const r = await runPython('pass', { loadTimeout: 180000 });
    setPy(r.ok ? 'done' : 'idle');
  };

  return (
    <Dialog open={open} onClose={onClose} title={t('set.title')} className="settings-dialog">
      <Toggle id="set-sound" label={t('set.sound')} hint={t('set.soundHint')} checked={s.sound} onChange={(v) => setSetting('sound', v)} />
      <Toggle id="set-symbols" label={t('set.symbols')} hint={t('set.symbolsHint')} checked={s.symbols} onChange={(v) => setSetting('symbols', v)} />
      <Toggle id="set-text" label={t('set.textView')} checked={s.textView} onChange={(v) => setSetting('textView', v)} />

      <div className="setting">
        <div className="setting-row">
          <span id="set-size-label">{t('set.textSize')}</span>
          <div className="stepper" role="group" aria-labelledby="set-size-label">
            <button type="button" className="icon-btn" onClick={() => setSetting('textSize', TEXT_SIZES[sizeIndex - 1])} disabled={sizeIndex <= 0} aria-label={t('set.smaller')}>
              <span aria-hidden="true">A−</span>
            </button>
            <output aria-live="polite">{Math.round(s.textSize * 100)}%</output>
            <button type="button" className="icon-btn" onClick={() => setSetting('textSize', TEXT_SIZES[sizeIndex + 1])} disabled={sizeIndex >= TEXT_SIZES.length - 1} aria-label={t('set.larger')}>
              <span aria-hidden="true">A+</span>
            </button>
          </div>
        </div>
      </div>

      <fieldset className="setting">
        <legend>{t('set.skin')}</legend>
        <div className="segmented">
          {[
            ['standard', t('set.skinStandard')],
            ['glass', t('set.skinGlass')],
          ].map(([v, label]) => (
            <label key={v}>
              <input type="radio" name="skin" value={v} checked={(s.skin || 'standard') === v} onChange={() => setSetting('skin', v)} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="setting">
        <legend>{t('set.motion')}</legend>
        <div className="segmented">
          {[
            ['system', t('set.motionSystem')],
            ['reduce', t('set.motionReduce')],
            ['full', t('set.motionFull')],
          ].map(([v, label]) => (
            <label key={v}>
              <input type="radio" name="motion" value={v} checked={s.motion === v} onChange={() => setSetting('motion', v)} />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="setting">
        <div className="setting-row">
          <label htmlFor="set-lang">{t('set.language')}</label>
          <select id="set-lang" value={t.lang} onChange={(e) => setSetting('lang', e.target.value)} aria-describedby="set-lang-hint">
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} lang={l.code}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
        <p className="setting-hint" id="set-lang-hint">
          {t('set.languageHint')}
        </p>
      </div>

      <div className="setting">
        <span className="setting-title">{t('set.offline')}</span>
        <p className="setting-hint">{offlineSupported() ? t('set.offlineReady') : t('set.offlineDev')}</p>
        {py === 'done' ? (
          <p className="setting-hint is-ok">{t('set.offlinePythonDone')}</p>
        ) : (
          <button type="button" className="btn is-quiet" onClick={warmPython} disabled={py === 'loading'}>
            {py === 'loading' ? t('turn.loading') : t('set.offlinePython')}
          </button>
        )}
      </div>

      <button type="button" className="text-btn settings-keys" onClick={onShortcuts}>
        {t('set.shortcuts')} (?)
      </button>
    </Dialog>
  );
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

export function ShortcutsDialog({ open, onClose }) {
  const t = useT();
  const rows = [
    [['Space'], t('keys.play')],
    [['→'], t('keys.next')],
    [['←'], t('keys.prev')],
    [['Home'], t('keys.first')],
    [['End'], t('keys.last')],
    [[isMac ? '⌘' : 'Ctrl', 'K'], t('keys.palette')],
    [['/'], t('keys.palette')],
    [['S'], t('keys.sound')],
    [['D'], t('keys.text')],
    [['?'], t('keys.help')],
    [['Esc'], t('keys.close')],
  ];
  return (
    <Dialog open={open} onClose={onClose} title={t('keys.title')} className="keys-dialog">
      <dl className="keys-list">
        {rows.map(([keys, what], i) => (
          <div key={i}>
            <dt>
              {keys.map((k, j) => (
                <kbd key={j}>{k}</kbd>
              ))}
            </dt>
            <dd>{what}</dd>
          </div>
        ))}
      </dl>
    </Dialog>
  );
}
