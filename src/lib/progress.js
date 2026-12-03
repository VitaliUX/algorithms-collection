import { useSyncExternalStore } from 'react';

// Learned algorithms (all quiz questions answered correctly), kept in localStorage.
const KEY = 'growth-progress-v1';
const listeners = new Set();

const load = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { learned: raw.learned || {} };
  } catch {
    return { learned: {} };
  }
};

let state = typeof localStorage === 'undefined' ? { learned: {} } : load();

const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage can be full or disabled; progress then lasts for this visit only.
  }
  listeners.forEach((l) => l());
};

export function markLearned(id) {
  if (state.learned[id]) return;
  state = { ...state, learned: { ...state.learned, [id]: Date.now() } };
  save();
}

export function resetProgress() {
  state = { learned: {} };
  save();
}

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useProgress = () => useSyncExternalStore(subscribe, () => state, () => state);
