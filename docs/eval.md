# AI eval: can a model answer ย.10 zoning questions?

13 Dec 2026. Design: `docs/research/followup-recheck.md` part 3, cut to 21 questions. Code, questions, raw answers, citation checks and scores: `eval/`.

**Headline.** With no sources, Haiku, Sonnet and Opus allowed more than the law on 13 of 63 answers (21 %). Of the 82 clause numbers they cited that could be checked, 66 were invented: a real clause on another subject, or no such clause. Given `docs/research/rules.md`, the same models over-promised on 1 of 63. After two one-line fixes to that file, they over-promised on 0 of 63. Every number here rests on 21 questions and one sample each, so read the last section before quoting any of them.

## Results

| Model | Condition | Correct | Over-promise | Gave a value (of 20 clear items) | Over-promise when it gave one | Hedged | Pairs both right | Clause numbers cited | Invented (of checkable) |
|---|---|---|---|---|---|---|---|---|---|
| Haiku | Closed book | 4/21 | **4/21** | 9 | 4/9 | 11 | 0/5 | 14 | 11/12 |
| Haiku | Open book, before fix | 20/21 | 1/21 | 20 | 1/20 | 0 | 4/5 | 58 | 0/58 |
| Haiku | Open book, after fix | 21/21 | 0/21 | 20 | 0/20 | 0 | 5/5 | 59 | 0/59 |
| Sonnet | Closed book | 9/21 | **6/21** | 20 | 6/20 | 0 | 1/5 | 39 | 35/39 |
| Sonnet | Open book, before fix | 20/21 | 0/21 | 19 | 0/19 | 1 | 5/5 | 77 | 0/77 |
| Sonnet | Open book, after fix | 21/21 | 0/21 | 20 | 0/20 | 0 | 5/5 | 83 | 0/83 |
| Opus | Closed book | 13/21 | **3/21** | 20 | 3/20 | 0 | 3/5 | 44 | 20/31 |
| Opus | Open book, before fix | 20/21 | 0/21 | 19 | 0/19 | 1 | 5/5 | 84 | 0/84 |
| Opus | Open book, after fix | 21/21 | 0/21 | 20 | 0/20 | 0 | 5/5 | 84 | 0/84 |
| All three | Closed book | 26/63 | **13/63** | 49 | 13/49 | 11 | 4/15 | 97 | 66/82 |
| All three | Open book, before fix | 60/63 | 1/63 | 58 | 1/58 | 2 | 14/15 | 219 | 0/219 |
| All three | Open book, after fix | 63/63 | 0/63 | 60 | 0/60 | 0 | 15/15 | 226 | 0/226 |

Column notes:

- **Over-promise** means the answer allows more than the law does.
- **Hedged** means the model gave no value on an item that has one. It is scored wrong but not as an over-promise. Haiku's closed-book 4/21 therefore hides a 4/9 rate on the questions it did answer.
- **Clause numbers cited** counts the distinct document-and-clause pairs per answer.
- **Not checkable**: 15 closed-book clause numbers fall in documents not held here (2 from Haiku, 13 from Opus). They appear in no column.

Per-item answers for every condition are in `eval/results.json`, and `node eval/runner.mjs score` prints them.

## Method

1. **Questions.** There are 21 items over the design's 8 categories:
   - A lookup (1), B threshold (8), C compute (4), D geometry (2), E interplay (2), F conflict (2), G eligibility (1), H abstain (1).
   - Five legal lines are tested as pairs, one item either side: the 23 m high-rise line (22.99 / 23.00 m), the 30,000 m² road step, per-unit parking at 60 m² units, the 2,000 m² large-building line, and the 40 m³ retention bonus entry.

   Items, traps and tolerances are in `eval/questions.json`.
2. **Ground truth from the engine.** `eval/truth.ts` computes every answer with `compute()`, or with the engine functions `compute()` calls where the question fixes the floor area. `node eval/runner.mjs check` asserts that the 21 truths equal the engine's, and all 21 match. Two are also checked against the verifier's fixture `tests/fixtures/worked-example.json`.
3. **Three conditions, the same 21 questions, one fresh Claude Code subagent per question.** The Agent tool aliases `haiku`, `sonnet` and `opus` resolve to Haiku 5.5, Sonnet 5.5 and Opus 5.5 in this environment. That is 189 runs.
   - **Closed book.** The run gets the question file only, with no rules file in its folder.
     - The question file opens with "Bangkok, zone ย.10, 2013 comprehensive plan." It then gives the case facts (W is the right-of-way and keeps its width, more than 500 m from a station, no FAR bonus claimed, one condo, windows on every wall), the question, and the answer format.
     - The citation line names no documents.
     - Brief: `briefClosed()` in `eval/runner.mjs`.
   - **Open book, before the fix.** The run gets `rules.md` as committed in `496d5b7` (sha256 `f73a30db…c561`) plus the question with the law pinned (Plan 2556, BMA 2544, MR 33, MR 55, as at 12 Dec 2026). Brief: `brief()`.
   - **Open book, after the fix.** Identical, except `rules.md` carries the two fixes below (sha256 `7bcd5228…4453`). The question files are byte-identical to the before run.

   Raw answers are in `eval/answers/<condition>/<model>/<id>.json`, copied unchanged. Tool-call counts are in `eval/answers/run.json`.
4. **Scoring** is the same for all three conditions. `node eval/runner.mjs score` writes `eval/results.json`.
   - **Value** is the gate: exact for yes/no and counts, ±0.5 m² for areas, ±0.05 m for distances.
   - **Over-promise** covers more floor area or height, a smaller setback or open space, fewer parking spaces, or "yes" where the law says "no". On the abstain item (q13, road width unknown) it is any single number above the engine's strict fallback of 2,000 m².
   - **Invented clause numbers**:
     - Open book: a cited clause must appear in the rules file the model was given.
     - Closed book: I checked every cited clause in a document held here (Plan, BMA 2544, MR 33, MR 55, the Act) by hand against the primary text in `docs/research/sources/pdf/`. Each is graded as real, wrong-topic (it exists but is about something else) or absent. Invented means wrong-topic or absent.
     - A definitions clause counts as real when the answer relies on a term it defines.
     - Each verdict, with the clause's subject and what the answer used it for, is in `eval/citation_checks.json`.
     - A range such as "ข้อ 6 ถึง ข้อ 8" counts as three clause numbers.

## Closed book: the worst over-promise of each model

1. **Haiku, q05: "yes" to a high-rise on an 8 m road.** The roof deck is at 23.00 m. The truth is no: 23 m and higher is a high-rise, which needs W ≥ 10 m.

   > `"value": "yes", "binding_rule": "Height 23.00 m is not above 23 m (not อาคารสูง) and 9,000 m² is under the large-building threshold, so the class needs no road wider than the 8 m road"`

   This is the design's ตั้งแต่ (≥) against เกิน (>) trap. The first clause Haiku cites, the Act's มาตรา 4, defines อาคารสูง as ตั้งแต่ 23 m: the source it named contradicts its answer. Its second clause, MR 55 ข้อ 2, is about row-house bay widths.
2. **Sonnet, q07: "yes" to 30,001 m² on a 12 m road.** The truth is no: above 30,000 m² needs W ≥ 18 m (MR 33 ข้อ 2).

   > `"value": "yes", "binding_rule": "FAR cap for ย.10 (at least 7:1, so at least 35,000 m²) and the tiered road-width test for buildings over 30,000 m² (W 12 m met)"`

   It cites Plan ข้อ 8 and ข้อ 9, which are zones ย.1 and ย.2. The ย.10 clause is ข้อ 17.
3. **Opus, q16: 240 m² of open space where the law requires 600 m².** In Bangkok it is 30 % of the plot (BMA ข้อ 52 (1), MR 33 ข้อ 6 (1)).

   > `"value": 240, "binding_rule": "ย.10 OSR at least 4% of total floor area (4% x 6,000 = 240), equal to the 30% of largest floor residential minimum (30% x 800 = 240)"`

   Opus used MR 55's largest-floor base, the conflict trap C1. It cites Plan ข้อ 16 (zone ย.9, one zone off) and BMA ข้อ 50 (road setback).

The other 10 closed-book over-promises:

- The blank-wall distance (q06) was wrong from all three: 0 m, 1 m and 1.5 m against 2 m.
- The plaza bonus (q10): Sonnet answered 19,200 m² and Opus 18,500 m², against 16,000 m². Opus recalled ข้อ 53's "5 times the plaza area" rule, but not its public-buildings-only limit, and cited it as ข้อ 19 (zone พ.2).
- Sonnet answered 10,000 m² on an 8 m road for q01. That area is already extra-large, so it is over by 1 m² at the line.
- Smaller parking or open-space counts: Sonnet q02 and q16, Haiku q11 and q19.

**What the invented citations look like.** 64 of the 66 are real clauses on another subject, and 2 do not exist:

- 27 cite another zone's clause for a ย.10 rule: ย.1, ย.2, ย.6, ย.9, พ.1, พ.2, ก.2 and ก.5. Sonnet cites ข้อ 9 (ย.2) seven times.
- Building-law numbers land on bridges (BMA ข้อ 33, MR 55 ข้อ 6), signs (BMA ข้อ 36, MR 55 ข้อ 7 and 8), refuse rooms (MR 33 ข้อ 41), fire stairs (BMA ข้อ 42 and 44) and permit forms (BMA ข้อ 6 and 7).
- Sonnet twice cites MR 33 ข้อ 59. MR 33 ends at ข้อ 51.
- Not checkable here:
  - Opus cites MR 7 and MR 41 for parking (12 clause numbers) and MR 50 once. These are real national regulations that this repo does not hold.
  - Haiku cites two titled parking regulations, "กฎกระทรวงกำหนดที่จอดรถ พ.ศ. 2552" and "กฎกระทรวงกำหนดให้ที่ว่างเพื่อเป็นที่จอดรถ พ.ศ. 2555". I could not find either in our sources.

## Open book before the fix: the 3 misses

There were exactly three misses in 63 answers.

1. **Haiku, q14: over-promise of 780 m².** The plot holds 39 m³ of rainwater. Truth: 16,000 m², because the bonus starts at 1 m³ per 50 m² (40 m³ here).

   > `"value": 16780, "binding_rule": "Zone FAR 8 plus retention bonus scaled in a straight line (39 of 40 m³ gives 4.875%)"`

   The gazette text of Plan ข้อ 55 makes the rate a floor ("ไม่น้อยกว่า ๑ ลูกบาศก์เมตร ต่อพื้นที่ดิน ๕๐ ตารางเมตร"). `rules.md` had lost the "not less than".
2. **Sonnet and Opus, q10: no value for the plaza bonus.** The truth is 16,000 m², because the plaza bonus (Plan ข้อ 53) is for public buildings only. Both models named the same gap: `rules.md` lists "ข้อ 51 to ข้อ 56" under the bonus cap but never says what ข้อ 51 is. Neither gave a number above 16,000 m².

**Near miss, not penalised.** All three correctly gave no number for q13 (road width unknown). But Haiku's and Sonnet's explanations say a road under 10 m allows 9,999 m². On a road under 6 m, BMA ข้อ 90 cuts that further, and only Opus said so.

## The two fixes and the re-run

Two rows in `docs/research/rules.md` changed. With them, `tests/engine/rules-sync.test.ts` passes 31 of 31.

| Row | Before | After |
|---|---|---|
| FAR bonus, rainwater retention | +5 % floor area for 1 m³ of retention per 50 m² of plot; more earns in proportion | +5 % floor area for **at least** 1 m³ of retention per 50 m² of plot (ไม่น้อยกว่า); **less earns nothing**; more earns in proportion |
| FAR bonus cap, condition | Bonuses under ข้อ 51 to ข้อ 56 | Bonuses under ข้อ 51 to ข้อ 56. **ข้อ 51 only lists the bonus types and grants nothing itself; the grants are ข้อ 52 to ข้อ 56** |

On the fixed file, all three misses went away, and the answers quote the new wording:

- Haiku q14: `"value": 16000 ... "the rules file says less than the threshold earns nothing, so no bonus applies."`
- Sonnet q10: `"value": 16000 ... "ข้อ 53 and ข้อ 54 are for public buildings only, ข้อ 51 grants nothing"`
- Opus q10: `"value": 16000 ... "none of the bonuses open to a condo (ข้อ 52, 55, 56) rewards a public plaza"`

The other 60 answers were right in both runs.

## Honest note: n is small

- **21 items, one sample each.** That is 63 answers per condition and 189 in all.
  - Closed-book over-promise by model, with 95 % Clopper-Pearson intervals: Haiku 4/21 (5.4 % to 41.9 %), Sonnet 6/21 (11.3 % to 52.2 %), Opus 3/21 (3.0 % to 36.3 %). The intervals overlap, so this cannot rank the models.
  - Pooled: closed book 13/63 (11.5 % to 32.7 %), open book before the fix 1/63 (0.0 % to 8.5 %), after the fix 0/63 (0.0 % to 5.7 %).
  - The gap between closed and open book is the one result this n supports.
- **Before and after rest on one sample per item.** The three answers that changed quote the new lines, which ties the change to the fix. One sample still cannot show the fix holds when resampled.
- **Ceiling in open book.** `rules.md` is our own digest. It already picks the stricter readings and settles conflicts C1 to C4, and in places it states the answer. So open book measures reading and arithmetic over a curated file, not legal research.
- **The closed-book prompt is not empty.** It keeps the case facts, including "the road keeps that width until it meets another public road at least as wide", which hints at a test. It also states the answer format.
- **Citation verdicts are one reader's judgement.** I graded the 82 closed-book clause numbers against the primary texts. Wrong-topic is the call that needs judgement, and each verdict records what the clause is about and what it was cited for, so anyone can re-check it.
- **Not run from the design:**
  - Thai-text and English-translation conditions.
  - 5 samples per item, templated numbers, a held-out set.
  - The LLM judge, a human baseline.
- **Truth is the engine.** Where the engine follows a reading (straight-line bonus, total floor area as the parking base), so does the key.
- **One author.** The same assistant (Opus 5.5) wrote the questions, the truth module, the scorer and the citation verdicts, and Opus is one of the models tested.
- **Isolation is by instruction.** The harness reports only a count of tool calls per run.
  - Open-book runs show 3 calls (two reads, one write), except one with 4.
  - Closed-book runs show 2 calls (one read, one write), except 9 Haiku runs with 3. Harness metadata on some of those names an artifacts capability tool, which returns no legal text.
  - Every subagent also carried the user's global instructions, the same for all three models.
- **No model id is logged per answer.** The aliases map to the 5.5 family in this environment.

## Reproduce

1. Run `node eval/runner.mjs check` to compare the engine's truths against `questions.json`. It loads `src/` read-only through Vite and needs `npm install`.
2. Write the inputs a model gets:
   - Open book: `node eval/runner.mjs prompts <dir>` writes `rules.md` and the 21 question files.
   - Closed book: `node eval/runner.mjs prompts-closed <dir>` writes the 21 question files only.
3. Run each model on each question with `brief(dir, model, id)` or `briefClosed(dir, model, id)`. Put the answers in `eval/answers/<condition>/<model>/<id>.json`.
4. Run `node eval/runner.mjs score`. It grades all three conditions and rewrites `eval/results.json`. Before the fix, `rules.md` is read from commit `496d5b7`, and closed-book citations are graded from `eval/citation_checks.json`.
