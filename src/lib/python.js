// Python sources mark lines with trailing `#@name` comments. Frames refer to
// those names; the markers are stripped before the code is shown.
const MARKER = /\s*#@([\w-]+)/g;

export function parsePython(source) {
  const markers = {};
  const lines = source.replace(/^\n+|\s+$/g, '').split('\n').map((line, i) => {
    for (const m of line.matchAll(MARKER)) (markers[m[1]] ||= []).push(i);
    return line.replace(MARKER, '').replace(/\s+$/, '');
  });
  return { code: lines.join('\n'), markers };
}

export function activeLines(parsed, line) {
  if (!line) return new Set();
  const names = Array.isArray(line) ? line : [line];
  return new Set(names.flatMap((n) => parsed.markers[n] || []));
}
