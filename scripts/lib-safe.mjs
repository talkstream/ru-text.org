// Command-line paths reach the file system only through here: a path argument must name this
// project or a direct child of the OS temporary directory (test fixtures), else the gate stops.
import { readdirSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const real = (p) => {
  try { return realpathSync(p); } catch { return resolve(p); }
};
const PROJECT = real(resolve(dirname(fileURLToPath(import.meta.url)), '..'));

// The allowed project directories are enumerated, and the argument only SELECTS one of them:
// this project itself, or a direct child of the OS temporary directory (test fixtures).
function candidates() {
  const tmp = real(tmpdir());
  let children = [];
  try { children = readdirSync(tmp).map((n) => join(tmp, n)); } catch { /* unreadable: project only */ }
  return [PROJECT, ...children];
}

export function safePath(arg, what = 'path') {
  const full = real(resolve(arg));
  const chosen = candidates().find((c) => c === full);
  if (chosen === undefined) {
    console.error(`FAIL ${what} «${arg}» is outside the project and the temporary directory`);
    process.exit(2);
  }
  return chosen;
}

export function option(args, name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback;
}

export function rootOf(args) {
  return safePath(option(args, '--root', PROJECT), '--root');
}
