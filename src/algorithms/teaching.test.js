import { describe, it, expect } from 'vitest';
import { BY_ID } from './index.js';
import { TRACES } from './traces.js';
import { PATHS } from './paths.js';
import { INVARIANTS } from './invariants.js';

describe('trace questions', () => {
  for (const [id, make] of Object.entries(TRACES)) {
    it(`${id} gives four distinct options with one right answer`, () => {
      expect(BY_ID[id], id).toBeTruthy();
      for (let k = 0; k < 40; k++) {
        const q = make();
        expect(q, 'generator gave up').toBeTruthy();
        expect(new Set(q.options).size).toBe(4);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(4);
        expect(q.q.length).toBeGreaterThan(10);
      }
    });
  }
});

describe('study paths and invariants', () => {
  it('every path item exists', () => {
    const pages = new Set(['#/lower', '#/np', '#/lp', '#/master']);
    for (const p of PATHS) for (const u of p.units) for (const item of u.items) expect(item.startsWith('#') ? pages.has(item) : !!BY_ID[item], `${p.key}: ${item}`).toBe(true);
  });
  it('every invariant belongs to an algorithm', () => {
    for (const id of Object.keys(INVARIANTS)) expect(BY_ID[id], id).toBeTruthy();
  });
});

import { PROBLEMS } from './problems.js';
describe('math problems', () => {
  for (const [id, make] of Object.entries(PROBLEMS)) {
    it(`${id} gives a finite numeric answer`, () => {
      expect(BY_ID[id], id).toBeTruthy();
      for (let k = 0; k < 30; k++) {
        const p = make();
        expect(Number.isFinite(p.a), `${id}: ${p.q}`).toBe(true);
        expect(p.q.length).toBeGreaterThan(10);
        expect(p.why.length).toBeGreaterThan(5);
      }
    });
  }
});
