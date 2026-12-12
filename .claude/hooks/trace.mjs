#!/usr/bin/env node
// Appends one JSON line to trace/buildtrace.jsonl.
//   node trace.mjs subagent   (Claude Code SubagentStop hook, event JSON on stdin)
//   node trace.mjs commit     (git post-commit hook)
// Never logs hiring MCP calls or the access key: see redact().
import { readFileSync, appendFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { homedir } from 'node:os';

const root = process.env.CLAUDE_PROJECT_DIR
  || execSync('git rev-parse --show-toplevel', { encoding: 'utf8' }).trim();
const out = join(root, 'trace', 'buildtrace.jsonl');
const phase = read(join(root, 'trace', 'phase')).trim() || 'unknown';

// Our agents plus the built-ins we might call. Claude Code's internal agents
// (prompt suggestions, /btw) also fire SubagentStop; they are not our build.
const TRACKED = new Set(['researcher', 'verifier', 'reviewer', 'general-purpose', 'Explore', 'Plan', 'fork']);

function read(p) { try { return readFileSync(p, 'utf8'); } catch { return ''; } }
function clip(s, n) { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

const HIRING = /generalmachines\.ai\/hiring|\b(start_assignment|submit_application|time_left|check_submission|get_assignment|access_key)\b|gm-assignment\/key/i;
function redact(s) {
  if (HIRING.test(s)) return '[omitted: hiring mcp]';
  const key = read(join(homedir(), '.config', 'gm-assignment', 'key.txt')).trim();
  if (key) s = s.split(key).join('[key]');
  return s.replace(/\b[A-Za-z0-9]{32}\b/g, '[redacted-32]');
}

function textOf(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.filter(c => c.type === 'text').map(c => c.text).join(' ');
  return '';
}

function write(entry) {
  entry.task = redact(clip(entry.task, 200));
  entry.outcome = redact(clip(entry.outcome, 200));
  appendFileSync(out, JSON.stringify(entry) + '\n');
}

const mode = process.argv[2];
const time = new Date().toISOString();

if (mode === 'commit') {
  const sha = execSync('git rev-parse --short HEAD', { cwd: root, encoding: 'utf8' }).trim();
  const subject = execSync('git log -1 --format=%s', { cwd: root, encoding: 'utf8' }).trim();
  const files = execSync('git show --stat --format= HEAD', { cwd: root, encoding: 'utf8' }).trim().split('\n').pop();
  write({ time, phase, event: 'commit', agent: 'git', model: null, task: subject, outcome: `${sha} ${files}` });
} else if (mode === 'subagent') {
  const ev = JSON.parse(readFileSync(0, 'utf8') || '{}');
  if (!TRACKED.has(ev.agent_type)) process.exit(0);
  // The hook input has no prompt or model, so take both from the subagent's own transcript.
  // Reports often come back through a SubagentHandback tool call, which leaves
  // last_assistant_message empty, so fall back to that call, then to the last assistant text.
  let task = '', model = null, handback = '', lastText = '';
  for (const line of read(ev.agent_transcript_path).split('\n')) {
    if (!line) continue;
    let e; try { e = JSON.parse(line); } catch { continue; }
    if (!task && e.type === 'user') task = textOf(e.message?.content);
    if (e.type !== 'assistant') continue;
    if (e.message?.model) model = e.message.model;
    const c = e.message?.content;
    if (Array.isArray(c)) for (const b of c) {
      if (b.type === 'tool_use' && b.name === 'SubagentHandback') handback = b.input?.message ?? '';
      if (b.type === 'text' && b.text) lastText = b.text;
    }
  }
  const outcome = ev.last_assistant_message || handback || lastText;
  write({ time, phase, event: 'subagent', agent: ev.agent_type, agent_id: ev.agent_id, model, task, outcome });
}
