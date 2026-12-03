// Field types: numbers | number | string | select. A field may supply its own
// parse(raw) / format(value) for anything more specific.

export function formatField(field, value) {
  if (field.format) return field.format(value);
  if (field.type === 'numbers') return (value ?? []).join(', ');
  return value == null ? '' : String(value);
}

export function parseField(field, raw) {
  if (field.parse) return field.parse(raw);
  const text = String(raw).trim();
  switch (field.type) {
    case 'numbers': {
      const parts = text.split(/[\s,]+/).filter(Boolean);
      const nums = parts.map(Number);
      if (nums.some((n) => !Number.isInteger(n))) throw new Error('Use whole numbers separated by commas.');
      const { min = -Infinity, max = Infinity, minLen = 1, maxLen = 24 } = field;
      if (nums.length < minLen) throw new Error(minLen > 1 ? `Enter at least ${minLen} numbers.` : 'Enter at least one number.');
      if (nums.length > maxLen) throw new Error(`Enter at most ${maxLen} numbers.`);
      if (nums.some((n) => n < min || n > max)) throw new Error(`Keep every number between ${min} and ${max}.`);
      let out = nums;
      if (field.unique) out = [...new Set(out)];
      if (field.sorted) out = [...out].sort((a, b) => a - b);
      return out;
    }
    case 'number': {
      const n = Number(text);
      if (!Number.isInteger(n)) throw new Error('Enter a whole number.');
      const { min = -Infinity, max = Infinity } = field;
      if (n < min || n > max) throw new Error(`Choose a number from ${min} to ${max}.`);
      return n;
    }
    case 'string': {
      const { minLen = 1, maxLen = 30 } = field;
      if (text.length < minLen) throw new Error(minLen > 1 ? `Enter at least ${minLen} characters.` : 'Enter at least one character.');
      if (text.length > maxLen) throw new Error(`Keep it to ${maxLen} characters.`);
      return text;
    }
    case 'select':
      return text;
    default:
      return text;
  }
}
