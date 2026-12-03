// "Your turn": the learner writes the algorithm, and it is run beside the
// reference on the same calls. Python's sys.settrace counts the lines each
// version runs, which gives a step count to compare growth with.

// Keep every def/class line and module-level line, but empty the function bodies.
export function starterFrom(code) {
  const lines = code.replace(/\s+$/, '').split('\n');
  const out = [];
  let skipDeeperThan = -1;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const indent = line.match(/^ */)[0].length;
    if (skipDeeperThan >= 0) {
      if (!line.trim() || indent > skipDeeperThan) continue;
      skipDeeperThan = -1;
    }
    out.push(line);
    if (/^\s*def\s/.test(line)) {
      // A signature can span several lines; keep them all.
      let j = i;
      while (!/:\s*(#.*)?$/.test(lines[j]) && j + 1 < lines.length) out.push(lines[++j]);
      i = j;
      const pad = ' '.repeat(indent + 4);
      out.push(`${pad}# Your code here`, `${pad}pass`);
      skipDeeperThan = indent;
    }
  }
  return `${out.join('\n')}\n`;
}

const pyStr = (s) => JSON.stringify(s);

const HARNESS = `
import sys, io, json, random, traceback, contextlib

def __growth_run(src, call):
    count = [0]
    def tracer(frame, event, arg):
        if frame.f_code.co_filename != '<algo>':
            return None
        if event == 'line':
            count[0] += 1
            if count[0] > 3000000:
                raise RuntimeError('Stopped after 3,000,000 lines: is there a loop that never ends?')
        return tracer
    ns = {'__name__': '__growth__'}
    buf = io.StringIO()
    try:
        random.seed(1)
        with contextlib.redirect_stdout(buf):
            exec(compile(src, '<algo>', 'exec'), ns)
            sys.settrace(tracer)
            try:
                exec(compile(call, '<call>', 'exec'), ns)
            finally:
                sys.settrace(None)
        return {'ok': True, 'out': buf.getvalue(), 'lines': count[0]}
    except BaseException as e:
        sys.settrace(None)
        tb = traceback.extract_tb(e.__traceback__)
        where = next((f.lineno for f in reversed(tb) if f.filename == '<algo>'), None)
        return {'ok': False, 'out': buf.getvalue(), 'error': type(e).__name__ + ': ' + str(e), 'line': where, 'lines': count[0]}
`;

// One Python program that runs every call against both versions.
export function checkProgram(userCode, refCode, calls) {
  return `${HARNESS}
__user = ${pyStr(userCode)}
__ref = ${pyStr(refCode)}
__calls = ${pyStr(JSON.stringify(calls))}
__res = [{'user': __growth_run(__user, c), 'ref': __growth_run(__ref, c)} for c in json.loads(__calls)]
print('__GROWTH__' + json.dumps(__res))
`;
}

export function parseResults(out) {
  const line = String(out || '')
    .split('\n')
    .reverse()
    .find((l) => l.startsWith('__GROWTH__'));
  if (!line) return null;
  try {
    return JSON.parse(line.slice('__GROWTH__'.length));
  } catch {
    return null;
  }
}

export const sameOutput = (a, b) => a.replace(/\s+$/g, '').replace(/[ \t]+\n/g, '\n') === b.replace(/\s+$/g, '').replace(/[ \t]+\n/g, '\n');
