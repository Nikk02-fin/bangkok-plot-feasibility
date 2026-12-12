#!/usr/bin/env node
// PreToolUse guard for the verifier: blocks reading the implementation and the rule table.
//   node read-guard.mjs src data/rules
// Read: file_path. Grep and Glob: path (a search from the repo root or above is refused, it would reach the
// denied folders). Bash: any command naming a denied folder, the rule file, or a recursive search with no
// folder under docs/ or tests/. Running tests (npx vitest ...) stays allowed: imports run, sources are not shown.
import { readFileSync } from 'node:fs';
import { resolve, relative, isAbsolute } from 'node:path';

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const denied = process.argv.slice(2);
const ev = JSON.parse(readFileSync(0, 'utf8') || '{}');
const tool = ev.tool_name;
const ti = ev.tool_input || {};

const rel = (p) => relative(root, resolve(root, p));
const inDenied = (r) => denied.some((d) => r === d || r.startsWith(d + '/'));
const containsDenied = (r) => r === '' || r === '.' || r.startsWith('..') || isAbsolute(r) ||
  denied.some((d) => d.startsWith(r + '/'));
const block = (why) => { console.error(`Blocked: the verifier may not read ${denied.join(', ')}. ${why}`); process.exit(2); };

if (tool === 'Read' || tool === 'NotebookRead') {
  const p = ti.file_path || ti.notebook_path;
  if (p && inDenied(rel(p))) block(`Got ${rel(p)}.`);
} else if (tool === 'Grep' || tool === 'Glob') {
  const r = rel(ti.path || '.');
  if (inDenied(r)) block(`Got ${r}.`);
  if (containsDenied(r)) block(`Search a folder under docs/ or tests/, not ${r || 'the repo root'}.`);
  if (ti.pattern && tool === 'Glob' && denied.some((d) => ti.pattern.includes(d.split('/')[0]))) block(`Pattern ${ti.pattern}.`);
} else if (tool === 'Bash') {
  const c = String(ti.command || '');
  const names = denied.flatMap((d) => [d, d.split('/')[0] === 'src' ? 'src' : d]).concat(['y10.json']);
  const word = (n) => new RegExp(`(^|[\\s'"=:(/.*])${n.replace(/[/.]/g, (m) => '\\' + m)}(/|\\b|$)`);
  if (names.some((n) => word(n).test(c))) block('The command names a denied path.');
  if (/\b(grep|rg|ag)\b[^|;&]*\s-[a-zA-Z]*[rR]/.test(c) || /\brg\b/.test(c) || /\bfind\b/.test(c) || /\bls\b[^|;&]*-[a-zA-Z]*R/.test(c) || /\btree\b/.test(c)) {
    const paths = c.match(/(?:^|\s)((?:docs|tests)\/[^\s'"]*)/g);
    if (!paths) block('Recursive searches must name a folder under docs/ or tests/.');
  }
}
process.exit(0);
