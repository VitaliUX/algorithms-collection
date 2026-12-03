// Save the visualisation as a PNG (one step) or an animated GIF (the run).
import { toCanvas, getFontEmbedCSS } from 'html-to-image';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import Stage from '../components/Stage.jsx';

const background = () => getComputedStyle(document.body).getPropertyValue('--surface').trim() || '#ffffff';

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export async function savePng(node, name) {
  const canvas = await toCanvas(node, { backgroundColor: background(), pixelRatio: 2 });
  canvas.toBlob((b) => b && download(b, name), 'image/png');
}

// Renders frames off screen at the width of `like`, one at a time.
export async function saveGif(like, frames, name, { accentStyle, maxFrames = 80, onProgress } = {}) {
  const width = Math.round(like.getBoundingClientRect().width);
  const host = document.createElement('div');
  host.className = 'export-host algo';
  host.setAttribute('aria-hidden', 'true');
  Object.assign(host.style, { position: 'fixed', left: '-10000px', top: '0', width: `${width}px`, padding: '16px', background: background(), ...accentStyle });
  document.body.appendChild(host);
  const root = createRoot(host);
  const step = Math.max(1, Math.ceil(frames.length / maxFrames));
  const picked = frames.filter((_, i) => i % step === 0 || i === frames.length - 1);
  try {
    const fontEmbedCSS = await getFontEmbedCSS(document.body).catch(() => undefined);
    const gif = GIFEncoder();
    let w = 0;
    let h = 0;
    for (let i = 0; i < picked.length; i++) {
      flushSync(() => root.render(createElement(Stage, { frame: picked[i] })));
      const canvas = await toCanvas(host, { backgroundColor: background(), pixelRatio: 1, fontEmbedCSS, width: w || undefined, height: h || undefined });
      if (!w) {
        w = canvas.width;
        h = canvas.height;
      }
      const data = canvas.getContext('2d').getImageData(0, 0, w, h).data;
      const palette = quantize(data, 128);
      const last = i === picked.length - 1;
      gif.writeFrame(applyPalette(data, palette), w, h, { palette, delay: last ? 1800 : 260 });
      onProgress?.(Math.round(((i + 1) / picked.length) * 100));
    }
    gif.finish();
    download(new Blob([gif.bytes()], { type: 'image/gif' }), name);
  } finally {
    root.unmount();
    host.remove();
  }
}
