// A short, stable key for a piece of English text (FNV-1a, base 36). The
// content extractor and the runtime translator both use it.
export function contentHash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}
