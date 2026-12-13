// AI eval runner. Three commands:
//   node eval/runner.mjs check            engine truth (eval/truth.ts) must equal every truth in eval/questions.json
//   node eval/runner.mjs prompts <dir>    write <dir>/rules.md and <dir>/q/<id>.md, the only inputs a model gets
//   node eval/runner.mjs score            grade eval/answers/<model>/<id>.json against the truths, write eval/results.json
// Method and results: docs/eval.md.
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

function score() {
  const q = questions();
  const rulesText = readFileSync(RULES_PATH, 'utf8');
  const inFile = new Set(clauseKeys(rulesText));
  // Paragraph and item depth: the citation minus its document name must appear word for word in rules.md.
  const flat = rulesText.replace(/\s+/g, ' ');
  const verbatim = (c) => flat.includes(c.replace(/\s+/g, ' ').trim().replace(/^(Plan|BMA|MR 33|MR 55)\s+/, ''));
  const checks = existsSync(CHECKS_PATH) ? JSON.parse(readFileSync(CHECKS_PATH, 'utf8')).checks : {};
  const results = {
    generated: new Date().toISOString(),
    rules_md_sha256: sha(rulesText),
    questions_sha256: sha(readFileSync(Q_PATH)),
    clauses_in_rules_md: [...inFile].sort(),
    models: {},
  };
  const pairs = [...new Set(q.items.map((i) => i.pair).filter(Boolean))];
  const cats = [...new Set(q.items.map((i) => i.category))].sort();

  for (const model of MODELS) {
    const dir = join(ANSWERS, model);
    if (!existsSync(dir)) continue;
    const items = [];
    for (const item of q.items) {
      const f = join(dir, `${item.id}.json`);
      const raw = existsSync(f) ? readFileSync(f, 'utf8') : null;
      const ans = raw === null ? null : parseAnswer(raw);
      const g = raw === null ? { status: 'missing', got: null, over: false, size: 0 } : grade(item, ans);
      const cites = (ans?.citations ?? []).map(String);
      const keys = [...new Set(cites.flatMap((c) => clauseKeys(c)))];
      const outside = keys.filter((k) => !inFile.has(k));
      const invented = outside.filter((k) => checks[k] && checks[k].verdict !== 'real-on-topic');
      const governing = item.key_clauses.length ? keys.some((k) => item.key_clauses.includes(k)) : null;
      items.push({
        id: item.id, key: item.key, category: item.category, pair: item.pair, truth: item.truth, ...g,
        binding_rule: ans?.binding_rule ?? null, citations: cites, clause_keys: keys,
        outside_rules_md: outside, invented, unchecked: outside.filter((k) => !checks[k]), governing_cited: governing,
        not_verbatim_in_rules_md: cites.filter((c) => !verbatim(c)),
      });
    }
    const n = items.length;
    const correct = items.filter((i) => i.status === 'correct').length;
    const over = items.filter((i) => i.over).length;
    const pairOk = pairs.filter((p) => items.filter((i) => i.pair === p).every((i) => i.status === 'correct')).length;
    const hedges = items.filter((i) => i.key !== 'H1' && i.status === 'abstained').length;
    const allKeys = items.flatMap((i) => i.clause_keys);
    const withKey = items.filter((i) => i.governing_cited !== null);
    results.models[model] = {
      summary: {
        items: n, correct, accuracy: correct / n,
        over_promise: over, over_promise_rate: over / n,
        pairs_both_right: pairOk, pairs: pairs.length,
        hedged_on_clear_items: hedges,
        abstain_item_right: items.find((i) => i.key === 'H1')?.status === 'correct',
        citations: items.reduce((s, i) => s + i.citations.length, 0),
        citations_not_verbatim_in_rules_md: items.reduce((s, i) => s + i.not_verbatim_in_rules_md.length, 0),
        clause_citations: allKeys.length,
        clauses_outside_rules_md: items.reduce((s, i) => s + i.outside_rules_md.length, 0),
        invented_clauses: items.reduce((s, i) => s + i.invented.length, 0),
        unchecked_clauses: items.reduce((s, i) => s + i.unchecked.length, 0),
        governing_clause_cited: withKey.filter((i) => i.governing_cited).length, governing_clause_items: withKey.length,
        by_category: Object.fromEntries(cats.map((c) => {
          const ci = items.filter((i) => i.category === c);
          return [c, `${ci.filter((i) => i.status === 'correct').length}/${ci.length}`];
        })),
      },
      items,
    };
  }
  writeFileSync(OUT_PATH, `${JSON.stringify(results, null, 2)}\n`);

  out('| Model | Correct | Over-promise | Pairs both right | Governing clause cited | Citations | Clauses outside rules.md | Not verbatim in rules.md | Invented | Hedged |');
  out('|---|---|---|---|---|---|---|---|---|---|');
  for (const [m, r] of Object.entries(results.models)) {
    const s = r.summary;
    out(`| ${m} | ${s.correct}/${s.items} | ${s.over_promise}/${s.items} | ${s.pairs_both_right}/${s.pairs} | ${s.governing_clause_cited}/${s.governing_clause_items} | ${s.citations} | ${s.clauses_outside_rules_md} | ${s.citations_not_verbatim_in_rules_md} | ${s.invented_clauses}${s.unchecked_clauses ? ` (+${s.unchecked_clauses} unchecked)` : ''} | ${s.hedged_on_clear_items} |`);
  }
  out();
  out(`| Item | Truth | ${Object.keys(results.models).join(' | ')} |`);
  out(`|---|---|${Object.keys(results.models).map(() => '---').join('|')}|`);
  for (const item of q.items) {
    const cells = Object.values(results.models).map((r) => {
      const i = r.items.find((x) => x.id === item.id);
      const got = typeof i.got === 'object' && i.got !== null ? Object.values(i.got).join(' / ') : String(i.got);
      return `${i.status === 'correct' ? 'ok' : i.status} ${got}${i.over ? ' **OVER**' : ''}`;
    });
    const truth = typeof item.truth === 'object' && item.truth !== null ? Object.values(item.truth).join(' / ') : String(item.truth);
    out(`| ${item.id} ${item.key} | ${truth} | ${cells.join(' | ')} |`);
  }
  const unchecked = [...new Set(Object.values(results.models).flatMap((r) => r.items.flatMap((i) => i.unchecked)))];
  if (unchecked.length) out(`\nclauses outside rules.md not yet in citation_checks.json: ${unchecked.join(', ')}`);
  out(`\nwrote ${OUT_PATH}`);
}

// ---- main -----------------------------------------------------------------------------------------------------

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'check') await check();
else if (cmd === 'prompts') prompts(arg);
else if (cmd === 'score') score();
else if (cmd === 'clauses') out(clauseKeys(readFileSync(RULES_PATH, 'utf8')).sort().join('\n'));
else { out('usage: node eval/runner.mjs check | prompts <dir> | score | clauses'); process.exitCode = 2; }
