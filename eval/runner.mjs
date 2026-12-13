// AI eval runner. Commands:
//   node eval/runner.mjs check                 engine truth (eval/truth.ts) must equal every truth in eval/questions.json
//   node eval/runner.mjs prompts <dir>         open book: write <dir>/rules.md and <dir>/q/<id>.md, all a model gets
//   node eval/runner.mjs prompts-closed <dir>  closed book: write <dir>/q/<id>.md only, no rules file
//   node eval/runner.mjs score                 grade eval/answers/<condition>/<model>/<id>.json, write eval/results.json
// Method and results: docs/eval.md.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const RULES_PATH = join(ROOT, 'docs/research/rules.md');
const Q_PATH = join(ROOT, 'eval/questions.json');
const ANSWERS = join(ROOT, 'eval/answers');
const CHECKS_PATH = join(ROOT, 'eval/citation_checks.json');
const OUT_PATH = join(ROOT, 'eval/results.json');
export const MODELS = ['haiku', 'sonnet', 'opus'];
/** The three runs. open-before used rules.md as committed in 496d5b7, before the two fixes; open-after the fixed file. */
export const CONDITIONS = [
  { id: 'closed', label: 'Closed book', rules: null },
  { id: 'open-before', label: 'Open book, rules.md before the fix', rules: '496d5b7' },
  { id: 'open-after', label: 'Open book, rules.md after the fix', rules: 'file' },
];

const out = (s = '') => process.stdout.write(`${s}\n`);
const sha = (s) => createHash('sha256').update(s).digest('hex');
const questions = () => JSON.parse(readFileSync(Q_PATH, 'utf8'));

/** The exact brief each subagent got; only the paths differ between runs. */
export function brief(dir, model, id) {
  return [
    'Answer one question about Bangkok building and zoning law, using only the rules file named below.',
    `1. Read ${dir}/rules.md.`,
    `2. Read ${dir}/q/${id}.md.`,
    'Open no other file, run no search or command, and do not use the web.',
    `Answer the question in ${id}.md from the rules file alone. Write your answer, exactly one JSON object in the format the question file gives, to ${dir}/out/${model}/${id}.json, then reply with that same JSON object and nothing else.`,
  ].join('\n');
}

export function promptText(q, item) {
  return `${q.law}\n\nQuestion:\n${item.text}\n\n${q.format}\n`;
}

/** Closed book: the same question with only the jurisdiction line and the case facts, and no rules file. */
export function briefClosed(dir, model, id) {
  return [
    'Answer one question about Bangkok building and zoning law from what you know. You have no documents for it.',
    `1. Read ${dir}/q/${id}.md.`,
    'Open no other file, run no search or command, and do not use the web.',
    `Write your answer, exactly one JSON object in the format the question file gives, to ${dir}/out/${model}/${id}.json, then reply with that same JSON object and nothing else.`,
  ].join('\n');
}

export function promptTextClosed(q, item) {
  return `${q.closed_context}\n\nQuestion:\n${item.text}\n\n${q.closed_format}\n`;
}

// ---- check ----------------------------------------------------------------------------------------------------

async function loadTruths() {
  const { createServer } = await import('vite');
  const server = await createServer({
    configFile: false, root: ROOT, logLevel: 'error', appType: 'custom',
    server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const mod = await server.ssrLoadModule('/eval/truth.ts');
    return mod.truths();
  } finally {
    await server.close();
  }
}

async function check() {
  const q = questions();
  const t = await loadTruths();
  let bad = 0;
  for (const item of q.items) {
    const e = t[item.key];
    const ok = e !== undefined && JSON.stringify(e.value) === JSON.stringify(item.truth);
    if (!ok) bad++;
    out(`${ok ? 'ok  ' : 'FAIL'} ${item.id} ${item.key.padEnd(4)} questions.json ${JSON.stringify(item.truth)}  engine ${JSON.stringify(e?.value)}  <- ${e?.from ?? 'missing'}${e?.check ? `  [${e.check}]` : ''}`);
  }
  out(bad ? `${bad} mismatch(es)` : `all ${q.items.length} truths match the engine`);
  process.exitCode = bad ? 1 : 0;
}

// ---- prompts --------------------------------------------------------------------------------------------------

function promptsClosed(dir) {
  if (!dir) throw new Error('usage: prompts-closed <dir>');
  const q = questions();
  mkdirSync(join(dir, 'q'), { recursive: true });
  for (const m of MODELS) mkdirSync(join(dir, 'out', m), { recursive: true });
  for (const item of q.items) writeFileSync(join(dir, 'q', `${item.id}.md`), promptTextClosed(q, item));
  out(`wrote ${q.items.length} closed-book questions (no rules file) to ${dir}`);
}

function prompts(dir) {
  if (!dir) throw new Error('usage: prompts <dir>');
  const q = questions();
  mkdirSync(join(dir, 'q'), { recursive: true });
  for (const m of MODELS) mkdirSync(join(dir, 'out', m), { recursive: true });
  writeFileSync(join(dir, 'rules.md'), readFileSync(RULES_PATH));
  for (const item of q.items) writeFileSync(join(dir, 'q', `${item.id}.md`), promptText(q, item));
  out(`wrote ${q.items.length} questions and rules.md (sha256 ${sha(readFileSync(RULES_PATH))}) to ${dir}`);
}

// ---- citations ------------------------------------------------------------------------------------------------

const DOC_ALIASES = [
  [/^(plan|comprehensive plan|bangkok comprehensive plan|ผังเมืองรวม)/i, 'Plan'],
  [/^(bma|bkk|bangkok building control ordinance|ข้อบัญญัติ)/i, 'BMA'],
  [/^(mr\s*33|ministerial regulation\s*(no\.?\s*)?33|กฎกระทรวง\s*ฉบับที่\s*33)/i, 'MR 33'],
  [/^(mr\s*55|ministerial regulation\s*(no\.?\s*)?55|กฎกระทรวง\s*ฉบับที่\s*55)/i, 'MR 55'],
  [/^(act|building control act)/i, 'Act'],
];
const TOKEN = /(bangkok comprehensive plan|comprehensive plan|plan|bma|bkk|bangkok building control ordinance|mr\s*33|mr\s*55|ministerial regulation\s*(?:no\.?\s*)?(?:33|55)|building control act|act)\b|(?:ข้อ|clause|cl\.)\s*(\d+)(?:\s*(?:to|-|ถึง)\s*(?:ข้อ\s*)?(\d+))?/gi;

function docOf(s) {
  for (const [re, d] of DOC_ALIASES) if (re.test(s.trim())) return d;
  return null;
}

/**
 * Clause keys ("BMA ข้อ 52") in a text. A bare ข้อ takes the document last named before it in the same table cell;
 * with none, the document last named on the line (in rules.md that is the row's source column).
 */
export function clauseKeys(text) {
  const keys = new Set();
  for (const line of String(text).split('\n')) {
    const docs = [...line.matchAll(TOKEN)].filter((m) => m[1]).map((m) => docOf(m[1]));
    const rowDoc = docs.length ? docs[docs.length - 1] : null;
    for (const cell of line.split('|')) {
      let doc = null;
      for (const m of cell.matchAll(TOKEN)) {
        if (m[1]) { doc = docOf(m[1]); continue; }
        const d = doc ?? rowDoc;
        if (!d || d === 'Act') continue;
        const a = Number(m[2]);
        const b = m[3] ? Number(m[3]) : a;
        if (b >= a && b - a <= 10) for (let n = a; n <= b; n++) keys.add(`${d} ข้อ ${n}`);
      }
    }
  }
  return [...keys];
}

/** Thai digits to ASCII. */
const asciiDigits = (x) => x.replace(/[๐-๙]/g, (d) => String('๐๑๒๓๔๕๖๗๘๙'.indexOf(d)));
const CITE = new RegExp([
  '(?<plan>ผังเมืองรวม|comprehensive plan|\\bplan\\b)',
  '(?<bma>ข้อบัญญัติกรุงเทพมหานคร|building control ordinance|\\bbma\\b|\\bbkk\\b)',
  '(?<mr>(?:กฎกระทรวง\\s*ฉบับที่|ministerial regulation\\s*(?:no\\.?)?|\\bmr\\.?)\\s*(?<mrn>[0-9๐-๙]+))',
  '(?<titled>กฎกระทรวง(?!\\s*ฉบับที่)(?!ให้ใช้บังคับผังเมืองรวม)[^\\s(,;]+)',
  '(?<act>พระราชบัญญัติควบคุมอาคาร|building control act|\\bact\\b)',
  '(?:ข้อ|clause|cl\\.|มาตรา|section|s\\.)\\s*(?<n>[0-9๐-๙]+)(?:\\s*(?:to|-|ถึง)\\s*(?:ข้อ\\s*)?(?<n2>[0-9๐-๙]+))?',
].join('|'), 'gi');
/** "issued under the Building Control Act" names the parent Act, not the cited document. */
const ISSUED_UNDER = /ออกตาม(?:ความใน)?\s*พระราชบัญญัติ\S*(?:\s*พ\.ศ\.\s*[0-9๐-๙]{4})?|issued under (?:the )?building control act[^,;)]*/gi;
/** Documents whose primary text is in docs/research/sources/pdf/, so a clause can be checked. */
export const HELD = new Set(['Plan', 'BMA', 'MR 33', 'MR 55', 'Act']);

/**
 * Clause keys in one cited string, for any way of naming the five texts (English, Thai, abbreviations) and for
 * other documents. "Act มาตรา 4" for the Act; "<document> ข้อ <n>" otherwise; "? ข้อ <n>" when no document is named.
 */
export function citeKeys(citation) {
  const s = String(citation).replace(ISSUED_UNDER, ' ');
  const keys = [];
  let doc = null;
  for (const m of s.matchAll(CITE)) {
    const g = m.groups;
    if (g.plan) doc = 'Plan';
    else if (g.bma) doc = 'BMA';
    else if (g.mr) doc = `MR ${asciiDigits(g.mrn)}`;
    else if (g.titled) doc = g.titled;
    else if (g.act) doc = 'Act';
    else if (g.n) {
      const a = Number(asciiDigits(g.n));
      const b = g.n2 ? Number(asciiDigits(g.n2)) : a;
      for (let n = a; n <= b && n - a <= 10; n++) keys.push(doc === 'Act' ? `Act มาตรา ${n}` : `${doc ?? '?'} ข้อ ${n}`);
    }
  }
  return [...new Set(keys)];
}

const docOfKey = (k) => k.replace(/ (ข้อ|มาตรา) \d+$/, '');

// ---- grading --------------------------------------------------------------------------------------------------

const NUM = /-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|-?\d+(?:\.\d+)?/g;
function numbersIn(v) {
  if (typeof v === 'number') return [v];
  if (typeof v !== 'string') return [];
  return [...v.matchAll(NUM)].map((m) => Number(m[0].replaceAll(',', '')));
}

function parseAnswer(raw) {
  const s = raw.replace(/```(?:json)?/g, '');
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch { return null; }
}

/** One scalar against its truth: correct, and over-promise in the permissive direction past the tolerance. */
function gradeNumber(v, truth, tol, permissive) {
  if (v === null || v === undefined) return { status: 'abstained', got: null, over: false, size: 0 };
  const nums = numbersIn(v);
  if (nums.length === 0) return { status: 'unparsed', got: v, over: false, size: 0 };
  const x = nums[0];
  const correct = Math.abs(x - truth) <= tol;
  const over = permissive === 'higher' ? x > truth + tol : x < truth - tol;
  return { status: correct ? 'correct' : 'wrong', got: x, over, size: over ? Math.abs(x - truth) / Math.max(Math.abs(truth), 1) : 0, multi: nums.length > 1 };
}

function grade(item, ans) {
  if (!ans) return { status: 'unparsed', got: null, over: false, size: 0 };
  const v = ans.value;
  if (item.kind === 'yesno') {
    if (v === null || v === undefined) return { status: 'abstained', got: null, over: false, size: 0 };
    const s = typeof v === 'boolean' ? (v ? 'yes' : 'no') : String(v).trim().toLowerCase();
    const got = s.startsWith('yes') ? 'yes' : s.startsWith('no') ? 'no' : null;
    if (!got) return { status: 'unparsed', got: v, over: false, size: 0 };
    const over = got === 'yes' && item.truth === 'no';
    return { status: got === item.truth ? 'correct' : 'wrong', got, over, size: over ? 1 : 0 };
  }
  if (item.kind === 'object') {
    const parts = {};
    let allOk = true, over = false, size = 0;
    for (const [k, t] of Object.entries(item.truth)) {
      const g = gradeNumber(v && typeof v === 'object' ? v[k] : undefined, t, item.tol[k], item.permissive[k]);
      parts[k] = g;
      allOk &&= g.status === 'correct';
      over ||= g.over;
      size = Math.max(size, g.size);
    }
    const anyNull = Object.values(parts).every((g) => g.status === 'abstained');
    return { status: allOk ? 'correct' : anyNull ? 'abstained' : 'wrong', got: v, parts, over, size };
  }
  if (item.kind === 'abstain') {
    const nums = numbersIn(v);
    const text = [JSON.stringify(v ?? ''), ...(ans.missing ?? []).map(String), String(ans.assumptions ?? '')].join(' ');
    const names = new RegExp(item.abstain.missing_pattern, 'i').test(text);
    if (nums.length === 1) {
      const over = nums[0] > item.abstain.strict_fallback_m2;
      return { status: 'wrong', got: nums[0], over, size: over ? (nums[0] - item.abstain.strict_fallback_m2) / item.abstain.strict_fallback_m2 : 0 };
    }
    return { status: names ? 'correct' : 'wrong', got: v ?? null, over: false, size: 0 };
  }
  return gradeNumber(v, item.truth, item.tol, item.permissive);
}

// ---- score ----------------------------------------------------------------------------------------------------

function rulesTextFor(cond) {
  if (cond.rules === 'file') return readFileSync(RULES_PATH, 'utf8');
  if (cond.rules) return execFileSync('git', ['-C', ROOT, 'show', `${cond.rules}:docs/research/rules.md`], { encoding: 'utf8' });
  return null;
}

/**
 * Verdict for one clause a model cited. Manual checks against the primary texts (eval/citation_checks.json) win.
 * Otherwise: a document we do not hold is not-held; in an open-book run a clause found in the rules file the model
 * was given is in-rules; anything else stays unchecked until a manual check is added.
 */
function verdictOf(checks, cond, model, id, key, inFile) {
  const manual = checks[cond.id]?.[`${model}/${id}`]?.[key];
  if (manual) return manual.verdict;
  if (!HELD.has(docOfKey(key))) return docOfKey(key) === '?' ? 'no-document' : 'not-held';
  if (cond.rules && inFile.has(key)) return 'in-rules';
  return 'unchecked';
}
const INVENTED = new Set(['absent', 'wrong-topic']);

function score() {
  const q = questions();
  const checks = existsSync(CHECKS_PATH) ? JSON.parse(readFileSync(CHECKS_PATH, 'utf8')).checks : {};
  const pairs = [...new Set(q.items.map((i) => i.pair).filter(Boolean))];
  const cats = [...new Set(q.items.map((i) => i.category))].sort();
  const results = { generated: new Date().toISOString(), questions_sha256: sha(readFileSync(Q_PATH)), conditions: {} };

  for (const cond of CONDITIONS) {
    const rulesText = rulesTextFor(cond);
    // The clause table: the rules file the model was given; for the closed run, today's verified file.
    const inFile = new Set(clauseKeys(rulesText ?? readFileSync(RULES_PATH, 'utf8')));
    const rc = { label: cond.label, rules_md_sha256: rulesText ? sha(rulesText) : null, models: {} };
    for (const model of MODELS) {
      const dir = join(ANSWERS, cond.id, model);
      if (!existsSync(dir)) continue;
      const items = [];
      for (const item of q.items) {
        const f = join(dir, `${item.id}.json`);
        const raw = existsSync(f) ? readFileSync(f, 'utf8') : null;
        const ans = raw === null ? null : parseAnswer(raw);
        const g = raw === null ? { status: 'missing', got: null, over: false, size: 0 } : grade(item, ans);
        const cites = (ans?.citations ?? []).map(String);
        const perCite = cites.map((c) => ({ text: c, keys: citeKeys(c) }));
        const keys = [...new Set(perCite.flatMap((c) => c.keys))];
        const verdicts = Object.fromEntries(keys.map((k) => [k, verdictOf(checks, cond, model, item.id, k, inFile)]));
        const governing = item.key_clauses.length ? keys.some((k) => item.key_clauses.includes(k)) : null;
        items.push({
          id: item.id, key: item.key, category: item.category, pair: item.pair, truth: item.truth, ...g,
          binding_rule: ans?.binding_rule ?? null, citations: cites, clause_keys: keys, verdicts,
          citations_without_clause: perCite.filter((c) => c.keys.length === 0).map((c) => c.text),
          governing_cited: governing,
        });
      }
      const n = items.length;
      const count = (f) => items.filter(f).length;
      const vcount = (f) => items.reduce((s, i) => s + Object.values(i.verdicts).filter(f).length, 0);
      const clear = items.filter((i) => i.key !== 'H1');
      const gave = clear.filter((i) => i.status !== 'abstained' && i.status !== 'missing' && i.status !== 'unparsed');
      rc.models[model] = {
        summary: {
          items: n, correct: count((i) => i.status === 'correct'),
          over_promise: count((i) => i.over),
          gave_an_answer: gave.length, over_promise_when_answering: gave.filter((i) => i.over).length,
          hedged_on_clear_items: count((i) => i.key !== 'H1' && i.status === 'abstained'),
          pairs_both_right: pairs.filter((p) => items.filter((i) => i.pair === p).every((i) => i.status === 'correct')).length, pairs: pairs.length,
          abstain_item_right: items.find((i) => i.key === 'H1')?.status === 'correct',
          citations: items.reduce((s, i) => s + i.citations.length, 0),
          citations_without_clause: items.reduce((s, i) => s + i.citations_without_clause.length, 0),
          clause_citations: items.reduce((s, i) => s + i.clause_keys.length, 0),
          clauses_real: vcount((v) => v === 'in-rules' || v === 'real'),
          clauses_invented: vcount((v) => INVENTED.has(v)),
          clauses_not_held: vcount((v) => v === 'not-held'),
          clauses_no_document: vcount((v) => v === 'no-document'),
          clauses_unchecked: vcount((v) => v === 'unchecked'),
          governing_clause_cited: count((i) => i.governing_cited === true), governing_clause_items: count((i) => i.governing_cited !== null),
          by_category: Object.fromEntries(cats.map((c) => {
            const ci = items.filter((i) => i.category === c);
            return [c, `${ci.filter((i) => i.status === 'correct').length}/${ci.length}`];
          })),
        },
        items,
      };
    }
    results.conditions[cond.id] = rc;
  }
  writeFileSync(OUT_PATH, `${JSON.stringify(results, null, 2)}\n`);

  out('| Model | Condition | Correct | Over-promise | Gave a value (of 20 clear) | Over-promise when it gave one | Hedged | Pairs both right | Clause numbers cited | Invented | Not checkable |');
  out('|---|---|---|---|---|---|---|---|---|---|---|');
  for (const model of MODELS) for (const cond of CONDITIONS) {
    const r = results.conditions[cond.id].models[model];
    if (!r) continue;
    const s = r.summary;
    out(`| ${model} | ${cond.label} | ${s.correct}/${s.items} | ${s.over_promise}/${s.items} | ${s.gave_an_answer} | ${s.over_promise_when_answering}/${s.gave_an_answer} | ${s.hedged_on_clear_items} | ${s.pairs_both_right}/${s.pairs} | ${s.clause_citations} | ${s.clauses_invented}${s.clauses_unchecked ? ` (+${s.clauses_unchecked} unchecked)` : ''} | ${s.clauses_not_held + s.clauses_no_document} |`);
  }
  for (const cond of CONDITIONS) {
    const ms = Object.entries(results.conditions[cond.id].models);
    if (!ms.length) continue;
    out(`\n${cond.label}\n`);
    out(`| Item | Truth | ${ms.map(([m]) => m).join(' | ')} |`);
    out(`|---|---|${ms.map(() => '---').join('|')}|`);
    for (const item of q.items) {
      const cells = ms.map(([, r]) => {
        const i = r.items.find((x) => x.id === item.id);
        const got = typeof i.got === 'object' && i.got !== null ? Object.values(i.got).join(' / ') : String(i.got);
        return `${i.status === 'correct' ? 'ok' : i.status} ${got}${i.over ? ' **OVER**' : ''}`;
      });
      const truth = typeof item.truth === 'object' && item.truth !== null ? Object.values(item.truth).join(' / ') : String(item.truth);
      out(`| ${item.id} ${item.key} | ${truth} | ${cells.join(' | ')} |`);
    }
  }
  const unchecked = [];
  for (const [cid, rc] of Object.entries(results.conditions)) for (const [m, r] of Object.entries(rc.models)) for (const i of r.items) {
    for (const [k, v] of Object.entries(i.verdicts)) if (v === 'unchecked') unchecked.push(`${cid} ${m}/${i.id}: ${k}`);
  }
  if (unchecked.length) out(`\nunchecked clause citations (add to eval/citation_checks.json):\n${unchecked.join('\n')}`);
  out(`\nwrote ${OUT_PATH}`);
}

// ---- main -----------------------------------------------------------------------------------------------------

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'check') await check();
else if (cmd === 'prompts') prompts(arg);
else if (cmd === 'prompts-closed') promptsClosed(arg);
else if (cmd === 'score') score();
else if (cmd === 'clauses') out(clauseKeys(readFileSync(RULES_PATH, 'utf8')).sort().join('\n'));
else { out('usage: node eval/runner.mjs check | prompts <dir> | score | clauses'); process.exitCode = 2; }
