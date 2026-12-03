// The review page is hidden from navigation for now; #/review still works.
export const REVIEW_ENABLED = false;

import { useSyncExternalStore } from 'react';

// Spaced repetition for quiz questions (a Leitner schedule). A question answered
// right on the first try moves up a box and comes back later; a wrong first try
// sends it back to box 0, due tomorrow.
const KEY = 'growth-review-v1';
export const INTERVALS = [1, 3, 7, 21, 60]; // days
const DAY = 86400000;
const listeners = new Set();

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
};
let cards = typeof localStorage === 'undefined' ? {} : load();

const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(cards));
  } catch {
    // Without storage, the schedule lasts for this visit.
  }
  listeners.forEach((l) => l());
};

export const cardKey = (algoId, index) => `${algoId}#${index}`;
export const parseKey = (key) => {
  const [algoId, i] = key.split('#');
  return { algoId, index: Number(i) };
};

// Next state of a card after an answer. Pure, so it can be tested.
export function schedule(card, right, now = Date.now()) {
  const box = right ? Math.min((card?.box ?? -1) + 1, INTERVALS.length - 1) : 0;
  return { box, due: now + INTERVALS[box] * DAY, seen: (card?.seen || 0) + 1 };
}

export function recordAnswer(algoId, index, right, now = Date.now()) {
  const key = cardKey(algoId, index);
  cards = { ...cards, [key]: schedule(cards[key], right, now) };
  save();
}

export const dueCards = (all = cards, now = Date.now()) =>
  Object.entries(all)
    .filter(([, c]) => c.due <= now)
    .sort((a, b) => a[1].due - b[1].due)
    .map(([key, c]) => ({ key, ...parseKey(key), ...c }));

export const nextDue = (all = cards) => Math.min(...Object.values(all).map((c) => c.due));

export function resetReview() {
  cards = {};
  save();
}

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useReview = () => useSyncExternalStore(subscribe, () => cards, () => cards);
