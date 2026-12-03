import { useMemo, useLayoutEffect, useRef, Fragment } from 'react';
import katex from 'katex';

// Formulas never scroll: a block formula wider than its box is scaled down
// (by font size, so it stays crisp) until it fits.
const MIN_SCALE = 0.4;
function useFit(ref, enabled, html) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!enabled || !el || typeof ResizeObserver === 'undefined') return;
    const fit = () => {
      el.style.fontSize = '';
      const inner = el.querySelector('.katex');
      if (!inner) return;
      const avail = el.clientWidth;
      const need = inner.scrollWidth;
      if (avail > 0 && need > avail) el.style.fontSize = `${Math.max(MIN_SCALE, (avail / need) * 0.98)}em`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, enabled, html]);
}

export function Tex({ children, block = false, fit = block, className = '' }) {
  const html = useMemo(
    () => katex.renderToString(children, { displayMode: block, throwOnError: false, strict: 'ignore' }),
    [children, block],
  );
  const ref = useRef(null);
  useFit(ref, fit, html);
  const Tag = block ? 'div' : 'span';
  return <Tag ref={ref} className={`${block ? 'tex-block' : 'tex'} ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
}

// Plain text with $inline math$ and `code` spans.
export function RichText({ children }) {
  const parts = String(children).split(/(\$[^$]+\$|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith('$') && p.endsWith('$') && p.length > 1) return <Tex key={i}>{p.slice(1, -1)}</Tex>;
    if (p.startsWith('`') && p.endsWith('`') && p.length > 1) return <code key={i} className="inline-code">{p.slice(1, -1)}</code>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}
