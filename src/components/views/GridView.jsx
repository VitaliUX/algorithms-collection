import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import { glyphFor } from '../../lib/describe.js';

const show = (v) => {
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '−∞';
  if (v === true) return '✓';
  if (v === false) return '';
  return v == null ? '' : String(v);
};

// A wide table scrolls sideways; only then does it become a tab stop, so
// keyboard users can scroll it too.
function useOverflow() {
  const ref = useRef(null);
  const [over, setOver] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const check = () => setOver(el.scrollWidth > el.clientWidth + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, []);
  return [ref, over];
}

export default function GridView({ view }) {
  const [scrollRef, overflows] = useOverflow();
  const { rows, states, rowLabels, colLabels, pointers, pointerRow = 0, cellSize = 'md', gaps, title } = view;
  const width = Math.max(...rows.map((r) => r.length), colLabels?.length || 0);
  const byCol = {};
  Object.entries(pointers || {}).forEach(([name, c]) => (byCol[c] ||= []).push(name));
  const hasPointers = Object.keys(byCol).length > 0;
  const lead = rowLabels ? 1 : 0;

  return (
    <figure className={`gridview size-${cellSize}`}>
      {title && <figcaption className="view-title">{title}</figcaption>}
      <div className="gridview-scroll" ref={scrollRef} tabIndex={overflows ? 0 : undefined} role={overflows ? 'group' : undefined} aria-label={overflows ? title || undefined : undefined}>
        <table>
          {colLabels && (
            <thead>
              <tr>
                {lead > 0 && <td />}
                {colLabels.map((l, c) => (
                  <th key={c} scope="col" className="col-label">
                    {l}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {rows.map((row, r) => (
              <Fragment key={r}>
                <tr>
                  {lead > 0 && (
                    <th scope="row" className="row-label">
                      {rowLabels[r]}
                    </th>
                  )}
                  {Array.from({ length: width }, (_, c) => {
                    const v = row[c];
                    const gap = c >= row.length || (gaps && v == null);
                    const st = states[`${r},${c}`];
                    return (
                      <td key={c} className={gap ? 'cell is-gap' : `cell st-${st || 'none'}`} data-glyph={!gap && glyphFor(st) ? glyphFor(st) : undefined}>
                        {gap ? '' : show(v)}
                      </td>
                    );
                  })}
                </tr>
                {hasPointers && r === pointerRow && (
                  <tr className="pointer-row" aria-hidden="true">
                    {lead > 0 && <th />}
                    {Array.from({ length: width }, (_, c) => (
                      <td key={c}>{byCol[c]?.join(' ')}</td>
                    ))}
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
