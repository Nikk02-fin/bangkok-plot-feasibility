#!/usr/bin/env node
// PreToolUse guard for subagent frontmatter: blocks Write/Edit outside the allowed folders.
//   node guard.mjs docs/research tests
import { readFileSync } from 'node:fs';
import { resolve, relative } from 'node:path';

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const allowed = process.argv.slice(2);
const ev = JSON.parse(readFileSync(0, 'utf8') || '{}');
const p = ev.tool_input?.file_path || ev.tool_input?.notebook_path;
if (!p) process.exit(0);
const rel = relative(root, resolve(root, p));
if (allowed.some(a => rel === a || rel.startsWith(a + '/'))) process.exit(0);
console.error(`Blocked: this agent may only write under ${allowed.join(', ')}. Got ${rel}.`);
process.exit(2);
