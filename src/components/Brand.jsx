import { useT } from '../lib/i18n.js';

export default function Brand({ onClick, className = '' }) {
  const t = useT();
  return (
    <a className={`brand ${className}`} href="#/" onClick={onClick}>
      <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
        <rect width="32" height="32" rx="8" />
        <path d="M6 26 C14 26 20.5 21.5 26 6" />
      </svg>
      <span className="brand-text">
        <span className="brand-name">Growth</span>
        <span className="brand-slogan">{t('brand.slogan')}</span>
      </span>
    </a>
  );
}
