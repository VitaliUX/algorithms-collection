import { useT } from '../lib/i18n.js';
import { useEffect, useRef } from 'react';

// A modal built on <dialog>: the browser traps focus, Esc closes it, and focus
// returns to whatever opened it.
export default function Dialog({ open, onClose, title, className = '', children, labelledBy }) {
  const t = useT();
  const ref = useRef(null);
  const opener = useRef(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      opener.current = document.activeElement;
      d.showModal();
    } else if (!open && d.open) {
      d.close();
    }
  }, [open]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return undefined;
    const onCancel = (e) => {
      e.preventDefault();
      onClose();
    };
    const onClosed = () => opener.current?.focus?.();
    d.addEventListener('cancel', onCancel);
    d.addEventListener('close', onClosed);
    return () => {
      d.removeEventListener('cancel', onCancel);
      d.removeEventListener('close', onClosed);
    };
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      className={`dialog ${className}`}
      aria-labelledby={labelledBy || (title ? 'dialog-title' : undefined)}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {open && (
        <div className="dialog-body">
          {title && (
            <header className="dialog-head">
              <h2 id="dialog-title">{title}</h2>
              <button type="button" className="icon-btn dialog-close" onClick={onClose} aria-label={t('set.close')}>
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </header>
          )}
          {children}
        </div>
      )}
    </dialog>
  );
}
