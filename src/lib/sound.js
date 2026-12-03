// "Hear the algorithm": each step plays short tones. In an array, every
// highlighted value sounds at a pitch set by its size, so a sort rises in pitch
// as it finishes. Other views play one soft tick per step.
let ctx = null;

const audio = () => {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
};

function tone(freq, when, dur = 0.09, type = 'triangle', gain = 0.08) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// Map a value onto two octaves above A3.
export const pitch = (v, lo, hi) => 220 * 2 ** (2 * (hi > lo ? (v - lo) / (hi - lo) : 0.5));

const LOUD = new Set(['compare', 'swap', 'found', 'active', 'pivot', 'bad']);

export function playFrame(frame, { last = false } = {}) {
  if (!frame) return;
  const bars = frame.views.find((v) => v.type === 'bars');
  if (bars) {
    const lo = Math.min(...bars.values);
    const hi = Math.max(...bars.values);
    const hits = Object.entries(bars.states || {})
      .filter(([, s]) => LOUD.has(s))
      .map(([i, s]) => ({ v: bars.values[i], s }))
      .slice(0, 3);
    hits.forEach((h, k) => tone(pitch(h.v, lo, hi), k * 0.05, 0.1, h.s === 'swap' ? 'sawtooth' : h.s === 'found' ? 'sine' : 'triangle', h.s === 'swap' ? 0.04 : 0.08));
    if (!hits.length) tone(330, 0, 0.04, 'sine', 0.03);
  } else {
    const states = frame.views.flatMap((v) => Object.values({ ...v.states, ...v.nodeStates }));
    const busy = states.filter((s) => LOUD.has(s)).length;
    tone(260 + Math.min(busy, 12) * 30, 0, 0.06, 'sine', 0.05);
  }
  if (last) [523, 659, 784].forEach((f, k) => tone(f, 0.12 + k * 0.08, 0.18, 'sine', 0.06));
}
