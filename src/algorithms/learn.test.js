import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { ALGORITHMS, initialInput } from './index.js';
import { measureAt } from '../lib/measure.js';

const hasPython = spawnSync('python3', ['--version']).status === 0;

describe.each(ALGORITHMS.map((a) => [a.id, a]))('%s', { timeout: 30000 }, (_, algo) => {
  it('has an example, a quiz and a scale', () => {
    expect(typeof algo.example).toBe('function');
    expect(algo.quiz.length).toBeGreaterThan(0);
    for (const q of algo.quiz) {
      expect(q.options[q.answer]).toBeTruthy();
      expect(q.why).toBeTruthy();
    }
    expect(algo.scale).toBeTruthy();
    if (algo.lineCosts) for (const m of Object.keys(algo.lineCosts.lines)) expect(algo.parsed.markers[m], m).toBeTruthy();
  });

  it.runIf(hasPython)('runs its Python example', () => {
    const code = `${algo.parsed.code}\n\n${algo.example(initialInput(algo))}\n`;
    const r = spawnSync('python3', ['-I', '-c', code], { encoding: 'utf8', timeout: 20000 });
    expect(r.stderr, r.stderr).toBe('');
    expect(r.status).toBe(0);
    expect(r.stdout.trim().length).toBeGreaterThan(0);
  });

  it('measures growth on its two smallest sizes', () => {
    if (algo.scale.none) return;
    const [a, b] = algo.scale.sizes.map((n) => measureAt(algo, n));
    expect(a.value).toBeGreaterThan(0);
    expect(b.value).toBeGreaterThan(0);
  });
});
