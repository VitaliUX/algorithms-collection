import { useT } from '../../lib/i18n.js';
import { glyphFor } from '../../lib/describe.js';

export default function BarsView({ view }) {
  const t = useT();
  const { values, states, pointers } = view;
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const span = max - min || 1;
  const zero = (max / span) * 100;
  const byIndex = {};
  Object.entries(pointers || {}).forEach(([name, i]) => (byIndex[i] ||= []).push(name));
  const hasPointers = Object.keys(byIndex).length > 0;

  return (
    <div className="bars" role="img" aria-label={t('view.array', { values: values.join(', ') })}>
      <div className="bars-plot">
        {min < 0 && <div className="bars-zero" style={{ top: `${zero}%` }} />}
        {values.map((v, i) => {
          const h = (Math.abs(v) / span) * 100;
          const top = v >= 0 ? zero - h : zero;
          return (
            <div className="bars-col" key={i}>
              <div className={`bar st-${states[i] || 'none'}`} style={{ top: `${top}%`, height: `${Math.max(h, 0.8)}%` }}>
                <span className={`bar-value ${v < 0 ? 'is-neg' : ''}`}>{v}</span>
                {glyphFor(states[i]) && (
                  <span className="glyph bar-glyph" aria-hidden="true">
                    {glyphFor(states[i])}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {hasPointers && (
        <div className="bars-pointers" aria-hidden="true">
          {values.map((_, i) => (
            <div className="bars-pointer" key={i}>
              {byIndex[i]?.join(' ')}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
