import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { ALGORITHMS, BY_ID, initialInput } from '../algorithms/index.js';
import { describeFrame, statesIn, glyphFor } from './describe.js';
import { starterFrom, checkProgram, parseResults, sameOutput } from './practice.js';
import { schedule, dueCards, INTERVALS } from './review.js';
import { PRESETS, solve, levels } from './master.js';
import { score, paletteItems } from '../components/CommandPalette.jsx';
import { raceFrames, RACERS, fitValues } from '../components/RacePage.jsx';
import { drawKind } from '../components/InputCanvas.jsx';
import { DICTS, translate } from './i18n.js';

const hasPython = spawnSync('python3', ['--version']).status === 0;
const py = (code) => spawnSync('python3', ['-I', '-c', code], { encoding: 'utf8', timeout: 60000 });

describe('step descriptions', () => {
  it.each(ALGORITHMS.map((a) => [a.id, a]))('%s describes every frame in words', (_, algo) => {
    for (const frame of algo.run(initialInput(algo))) {
      const text = describeFrame(frame);
      expect(text.length).toBeGreaterThan(5);
      expect(text).not.toMatch(/undefined|NaN|\[object/);
      for (const s of statesIn(frame)) expect(typeof glyphFor(s)).toBe('string');
    }
  });
});

describe('your turn', () => {
  it('blanks every function body but keeps the signatures', () => {
    const s = starterFrom(BY_ID['merge-sort'].parsed.code);
    expect(s).toContain('def merge_sort(a, lo=0, hi=None):');
    expect(s).toContain('def merge(a, lo, mid, hi):');
    expect(s).not.toContain('left[i]');
  });

  it.runIf(hasPython)('every starter is valid Python', () => {
    const files = ALGORITHMS.map((a) => starterFrom(a.parsed.code));
    const r = spawnSync('python3', ['-I', '-c', 'import ast, json, sys\nfor src in json.load(sys.stdin):\n    ast.parse(src)\nprint("ok")'], { input: JSON.stringify(files), encoding: 'utf8' });
    expect(r.stderr).toBe('');
    expect(r.stdout.trim()).toBe('ok');
  });

  it.runIf(hasPython)('the harness runs every reference against itself and counts lines', { timeout: 120000 }, () => {
    for (const algo of ALGORITHMS) {
      const call = algo.example(initialInput(algo));
      const r = py(checkProgram(algo.parsed.code, algo.parsed.code, [call]));
      const res = parseResults(r.stdout);
      expect(res, `${algo.id}: ${r.stderr}`).toBeTruthy();
      expect(res[0].ref.ok, `${algo.id}: ${res[0].ref.error}`).toBe(true);
      expect(sameOutput(res[0].user.out, res[0].ref.out), algo.id).toBe(true);
      expect(res[0].ref.lines, algo.id).toBeGreaterThan(0);
    }
  });

  it.runIf(hasPython)('reports a wrong answer and an error', () => {
    const algo = BY_ID['linear-search'];
    const call = algo.example(initialInput(algo));
    const res = parseResults(py(checkProgram(starterFrom(algo.parsed.code), algo.parsed.code, [call])).stdout);
    expect(sameOutput(res[0].user.out, res[0].ref.out)).toBe(false);
    const broken = parseResults(py(checkProgram('def linear_search(a, x):\n    return 1 / 0\n', algo.parsed.code, [call])).stdout);
    expect(broken[0].user.ok).toBe(false);
    expect(broken[0].user.error).toMatch(/ZeroDivisionError/);
    expect(broken[0].user.line).toBe(2);
  });
});

describe('spaced review', () => {
  it('moves a card up a box when right and back to the start when wrong', () => {
    const now = 0;
    const a = schedule(undefined, true, now);
    expect(a.box).toBe(0);
    expect(a.due).toBe(INTERVALS[0] * 86400000);
    const b = schedule(a, true, now);
    expect(b.box).toBe(1);
    expect(schedule(b, false, now).box).toBe(0);
    expect(dueCards({ 'x#0': { due: 5 }, 'y#1': { due: 50 } }, 10).map((c) => c.algoId)).toEqual(['x']);
  });
});

describe('master theorem', () => {
  const byName = Object.fromEntries(PRESETS.map((p) => [p.name, p]));
  it.each([
    ['Merge sort', 2, '\\Theta(n \\log n)'],
    ['Binary search', 2, '\\Theta(\\log n)'],
    ['Karatsuba', 1, 'n^{1.585}'],
    ['Strassen', 1, 'n^{2.807}'],
    ['Quickselect (average)', 3, '\\Theta(n)'],
    ['Naive matrix multiply', 1, '\\Theta(n^{3})'],
  ])('%s is case %i', (name, kase, result) => {
    const s = solve(byName[name]);
    expect(s.kase).toBe(kase);
    expect(s.result).toContain(result);
  });
  it('adds up the levels of merge sort to n log n + n', () => {
    const rows = levels(byName['Merge sort'], 64);
    expect(rows).toHaveLength(7);
    expect(rows.reduce((s, r) => s + r.total, 0)).toBe(64 * 7);
  });
});

describe('command palette', () => {
  const items = paletteItems((k) => translate('en', k));
  const top = (q) => items.map((i) => ({ i, s: score(i, q) })).filter((r) => r.s).sort((a, b) => b.s - a.s)[0]?.i.name;
  it('finds algorithms by name, word and class', () => {
    expect(top('merge')).toBe('Merge sort');
    expect(top('dijk')).toMatch(/Dijkstra/);
    expect(items.some((i) => score(i, 'n log n') && i.href.startsWith('#/a/'))).toBe(true);
  });
});

describe('sorting race', () => {
  it('runs every sorting algorithm on the same values and they all finish sorted', () => {
    const values = [42, 7, 93, 15, 61, 28, 84, 3, 50, 77];
    for (const lane of raceFrames(values)) {
      if (!lane.frames) continue;
      const last = lane.frames[lane.frames.length - 1];
      const bars = last.views.find((v) => v.type === 'bars');
      if (!bars || /Stopped after/.test(last.note || '')) continue;
      const sorted = [...bars.values].sort((a, b) => a - b);
      expect(bars.values, lane.algo.id).toEqual(sorted);
    }
    expect(RACERS.length).toBeGreaterThanOrEqual(10);
  });
  it('fits values into a narrow range without changing their order', () => {
    const fitted = fitValues(BY_ID['counting-sort'], [99, 5, 50]);
    expect(Math.max(...fitted)).toBeLessThanOrEqual(12);
    expect(fitted[0] > fitted[2] && fitted[2] > fitted[1]).toBe(true);
  });
});

describe('draw the input', () => {
  it('offers an editor for arrays, point sets and the maze', () => {
    expect(drawKind(BY_ID['bubble-sort'])).toBe('bars');
    expect(drawKind(BY_ID['convex-hull'])).toBe('points');
    expect(drawKind(BY_ID['tsp-brute-force'])).toBe('points');
    expect(drawKind(BY_ID['a-star'])).toBe('maze');
  });
});

describe('translations', () => {
  it('every language has every key, with the same placeholders', () => {
    const keys = Object.keys(DICTS.en);
    for (const [lang, dict] of Object.entries(DICTS)) {
      for (const k of keys) {
        expect(dict[k], `${lang}: ${k}`).toBeTruthy();
        const want = (DICTS.en[k].match(/\{\w+\}/g) || []).sort().join();
        expect((dict[k].match(/\{\w+\}/g) || []).sort().join(), `${lang}: ${k}`).toBe(want);
      }
    }
  });
});
