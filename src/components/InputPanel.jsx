import { useEffect, useState } from 'react';
import { formatField, parseField } from '../lib/input.js';
import { useT } from '../lib/i18n.js';
import { L } from '../lib/content.js';

const toRaw = (fields, value) => Object.fromEntries(fields.map((f) => [f.key, formatField(f, value[f.key])]));

export default function InputPanel({ algo, value, onChange }) {
  const { fields = [], generate } = algo.input;
  const t = useT();
  const [raw, setRaw] = useState(() => toRaw(fields, value));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setRaw(toRaw(fields, value));
    setErrors({});
  }, [algo.id, value]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!fields.length && !generate) return null;

  const submit = (e) => {
    e.preventDefault();
    const next = { ...value };
    const errs = {};
    fields.forEach((f) => {
      try {
        next[f.key] = parseField(f, raw[f.key]);
      } catch (err) {
        errs[f.key] = L(err.message);
      }
    });
    setErrors(errs);
    if (!Object.keys(errs).length) onChange(next);
  };

  const randomize = () => onChange({ ...value, ...generate() });

  return (
    <form className="input-panel" onSubmit={submit} noValidate>
      {fields.map((f) => {
        const id = `in-${algo.id}-${f.key}`;
        const err = errors[f.key];
        return (
          <div className={`field ${f.type === 'numbers' || f.type === 'pairs' || (f.type === 'string' && (f.maxLen ?? 30) > 12) ? 'is-wide' : ''}`} key={f.key}>
            <label htmlFor={id}>{f.label}</label>
            {f.type === 'select' ? (
              <select id={id} value={raw[f.key]} onChange={(e) => onChange({ ...value, [f.key]: e.target.value })}>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={id}
                value={raw[f.key] ?? ''}
                inputMode={f.type === 'number' ? 'numeric' : undefined}
                spellCheck={false}
                autoComplete="off"
                aria-invalid={!!err}
                aria-describedby={err ? `${id}-err` : undefined}
                onChange={(e) => setRaw((r) => ({ ...r, [f.key]: e.target.value }))}
              />
            )}
            {err && (
              <p className="field-error" id={`${id}-err`}>
                {err}
              </p>
            )}
          </div>
        );
      })}
      <div className="input-actions">
        {fields.some((f) => f.type !== 'select') && (
          <button type="submit" className="btn">
            {t('in.run')}
          </button>
        )}
        {generate && (
          <button type="button" className="btn is-quiet" onClick={randomize}>
            {t('in.random')}
          </button>
        )}
      </div>
    </form>
  );
}
