import { BY_ID } from '../algorithms/index.js';
import { measureAt } from './measure.js';

self.onmessage = (e) => {
  const { id, job } = e.data;
  const algo = BY_ID[id];
  try {
    for (const n of algo.scale.sizes) self.postMessage({ job, point: measureAt(algo, n) });
    self.postMessage({ job, done: true });
  } catch (err) {
    self.postMessage({ job, error: String(err?.message || err) });
  }
};
