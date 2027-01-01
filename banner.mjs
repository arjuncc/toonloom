// What stands in the window when Toonloom starts: the name in big letters, as Cadence does it, with version, branch and commit.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const LETTERS = {
  T: [' _____ ', '|_   _|', '  | |  ', '  | |  ', '  |_|  '],
  o: ['       ', '  ___  ', ' / _ \\ ', '| (_) |', ' \\___/ '],
  n: ['       ', ' _ __  ', "| '_ \\ ", '| | | |', '|_| |_|'],
  l: [' _ ', '| |', '| |', '| |', '|_|'],
  m: ['           ', ' _ __ ___  ', "| '_ ` _ \\ ", '| | | | | |', '|_| |_| |_|'],
};
const LEFT = ['    //   ', '   //    ', '  <<     ', '   \\\\    ', '    \\\\   '], RIGHT = ['  \\\\', '   \\\\', '    >>', '   //', '  //'];
const ART = LEFT.map((l, i) => l + [...'Toonloom'].map(c => LETTERS[c][i]).join(' ') + RIGHT[i]), WIDE = Math.max(...ART.map(r => r.length));

function version(root) {
  let v = '0.0.0'; try { v = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version; } catch { /* only a decoration */ }
  const git = (...a) => execFileSync('git', ['-C', root, 'rev-parse', ...a, 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true, timeout: 3000 }).trim();
  try { return `v${v}, ${git('--abbrev-ref')} @ ${git('--short')}`; } catch { return `v${v}`; }
}
/** Only for a window somebody looks at, never for a log file. In a narrow window without the big letters, which would break. */
export function banner(root, out = process.stdout) {
  if (!out.isTTY) return; const paint = (n, s) => process.env.NO_COLOR ? s : `\x1b[${n}m${s}\x1b[0m`, name = '  :: Toonloom ::';
  out.write(`\n${out.columns > WIDE ? [...ART, '  ' + '='.repeat(WIDE - 2)].join('\n') + '\n' : ''}${paint(32, name)}${' '.repeat(out.columns > WIDE ? 30 - name.length : 2)}${paint(90, `(${version(root)})`)}\n\n`);
}
