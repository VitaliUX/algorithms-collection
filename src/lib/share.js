import { formatField, parseField } from './input.js';

const MAX_HIDDEN = 20000;

const toB64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64 = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

export const encodeInput = (value) => toB64(JSON.stringify(value));

// Values from a link are untrusted: every field goes back through its parser
// so length and range limits apply; oversized hidden data is dropped.
export function decodeInput(algo, encoded) {
  try {
    const raw = JSON.parse(fromB64(encoded));
    if (!raw || typeof raw !== 'object') return null;
    const out = {};
    for (const f of algo.input.fields || []) {
      if (!(f.key in raw)) return null;
      out[f.key] = parseField(f, formatField(f, raw[f.key]));
    }
    const known = new Set((algo.input.fields || []).map((f) => f.key));
    for (const [k, v] of Object.entries(raw)) {
      if (known.has(k)) continue;
      if (JSON.stringify(v).length <= MAX_HIDDEN) out[k] = v;
    }
    return out;
  } catch {
    return null;
  }
}

export function parseQuery(q = '') {
  return Object.fromEntries(new URLSearchParams(q));
}

export function algoLink(id, value, step) {
  const params = new URLSearchParams();
  if (value) params.set('in', encodeInput(value));
  if (step) params.set('step', String(step));
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#/a/${id}${params.size ? `?${params}` : ''}`;
}
