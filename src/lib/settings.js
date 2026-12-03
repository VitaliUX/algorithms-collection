import { useSyncExternalStore } from 'react';

// Reader preferences, kept in localStorage and applied to <html>.
const KEY = 'growth-settings-v1';
export const TEXT_SIZES = [0.875, 1, 1.125, 1.25, 1.5];
export const DEFAULTS = { sound: false, textSize: 1, symbols: true, textView: false, motion: 'system', lang: 'en', skin: 'standard' };

const listeners = new Set();
const hasStorage = typeof localStorage !== 'undefined';

const load = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    const lang = saved.lang || (typeof navigator !== 'undefined' ? navigator.language?.slice(0, 2) : 'en');
    return { ...DEFAULTS, ...saved, lang };
  } catch {
    return { ...DEFAULTS };
  }
};

let state = hasStorage ? load() : { ...DEFAULTS };

export function applySettings(s = state) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.fontSize = s.textSize === 1 ? '' : `${s.textSize * 100}%`;
  root.dataset.symbols = s.symbols ? 'on' : 'off';
  if (s.skin === 'glass') root.dataset.skin = 'glass';
  else delete root.dataset.skin;
  if (s.motion === 'reduce') root.dataset.motion = 'reduce';
  else delete root.dataset.motion;
}

export function setSetting(key, value) {
  state = { ...state, [key]: value };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage may be unavailable; the setting then lasts for this visit.
  }
  applySettings();
  listeners.forEach((l) => l());
}

export const getSettings = () => state;

export const reducedMotion = () =>
  state.motion === 'reduce' || (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useSettings = () => useSyncExternalStore(subscribe, () => state, () => state);
