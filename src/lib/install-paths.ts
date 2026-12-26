// Reader of tools/install-paths.tsv of the plugin repository.
// Columns are found by NAME in the header row, never by position: the plugin repository may
// append columns at the end, and its own scripts read the file by position.
// Lines starting with # are comments only BEFORE the header; blank lines are ignored everywhere.
// Error row numbers are line numbers of the file.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const REQUIRED_COLUMNS = ['platform', 'scope', 'path', 'source', 'read-on'] as const;

export type InstallRow = Record<(typeof REQUIRED_COLUMNS)[number], string> & Record<string, string>;

export function parseInstallPaths(text: string): InstallRow[] {
  const numbered = text.split(/\r?\n/).map((line, i) => ({ line, no: i + 1 })).filter((l) => l.line.trim() !== '');
  const start = numbered.findIndex((l) => !l.line.startsWith('#'));
  if (start < 0) throw new Error('install-paths: no header row');
  const header = numbered[start].line.split('\t');
  if (new Set(header).size !== header.length) throw new Error(`install-paths: duplicate column name in the header «${header.join(' | ')}»`);
  const index = new Map(header.map((name, i) => [name, i]));
  for (const name of REQUIRED_COLUMNS) {
    if (!index.has(name)) throw new Error(`install-paths: column «${name}» is missing from the header «${header.join(' | ')}»`);
  }
  return numbered.slice(start + 1).map(({ line, no }) => {
    if (line.startsWith('#')) throw new Error(`install-paths: line ${no} starts with # after the header (comments are allowed only before it)`);
    const cells = line.split('\t');
    if (cells.length !== header.length) {
      throw new Error(`install-paths: line ${no} has ${cells.length} cells, the header has ${header.length}`);
    }
    return Object.fromEntries(header.map((name, i) => [name, cells[i]])) as InstallRow;
  });
}

export function pluginDir(): string {
  return process.env.PLUGIN_DIR ?? './plugin-src';
}

export function loadInstallPaths(dir: string = pluginDir()): InstallRow[] {
  const rows = parseInstallPaths(readFileSync(join(dir, 'tools/install-paths.tsv'), 'utf8'));
  if (rows.length === 0) throw new Error('install-paths: the file has a header and no rows');
  for (const [i, row] of rows.entries()) {
    for (const name of REQUIRED_COLUMNS) {
      if (row[name].trim() === '') throw new Error(`install-paths: row ${i + 1} has an empty «${name}»`);
    }
  }
  return rows;
}
