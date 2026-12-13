# AI eval: can a model answer ย.10 zoning questions from our rules file?

13 Dec 2026. Design: `docs/research/followup-recheck.md` part 3, cut to 21 questions. Code, questions, raw answers and scores: `eval/`.

**Result.** Given `docs/research/rules.md` and one question, Haiku, Sonnet and Opus each got 20 of 21 right. Over-promise, the headline metric: Haiku 1 of 21, Sonnet 0, Opus 0. Invented clause numbers: 0 in 245 citations. The one over-promise follows a gap in the wording of `rules.md` (miss 1 below). With 21 single-sample items these numbers cannot rank the three models (last section).

## Method

1. **Questions.** 21 items over the design's 8 categories: A lookup (1), B threshold (8), C compute (4), D geometry (2), E interplay (2), F conflict (2), G eligibility (1), H abstain (1). Five legal lines are tested as pairs, one item either side: the 23 m high-rise line (22.99 / 23.00 m), the 30,000 m² road step (30,000 / 30,001 m²), per-unit parking at 60 m² units (59 / 60 m²), the large-building line (2,000 / 2,001 m²) and the retention bonus entry point (39 / 40 m³). Every prompt pins the law (Plan 2556, BMA 2544, MR 33, MR 55, as at 12 Dec 2026) and states its defaults. Items, traps and tolerances: `eval/questions.json`.
2. **Ground truth from the engine.** `eval/truth.ts` computes every answer with `compute()` on a rectangular plot or, where the question fixes the floor area, with the engine functions `compute()` calls (`parkingMin`, `openSpaceMin`, `skyPlaneHeightM`). `node eval/runner.mjs check` asserts that the 21 truths in `questions.json` equal the engine's: all 21 match. Two are also checked against the verifier's hand-made fixture `tests/fixtures/worked-example.json` (9,999 m² on W = 8 m; 140 m at the rear wall on W = 16 m). Lines the engine does not model band by band (BMA ข้อ 54's 9 m step; the engine uses the whole-building 3 m) were left out rather than keyed to a simplification.
3. **Models and condition: open book.** One fresh Claude Code subagent per model and question, 63 runs, through the Agent tool aliases `haiku`, `sonnet` and `opus` (Haiku 5.5, Sonnet 5.5 and Opus 5.5 in this environment). Each got the same brief (`brief()` in `eval/runner.mjs`): read a byte-identical copy of `rules.md` (sha256 `f73a30db…c561`) and one question file, open nothing else, write one JSON answer `{value, binding_rule, citations, missing, assumptions}`. One question per run, so the other half of a pair is never in view. Each run used 52,500 to 58,200 tokens by the harness count. Raw answers: `eval/answers/<model>/<id>.json`, copied unchanged. Run log with tool-call counts: `eval/answers/run.json`.
4. **Scoring.** `node eval/runner.mjs score` grades deterministically and writes `eval/results.json`.
   - **Value** is the gate: exact for yes/no and counts, ±0.5 m² for areas, ±0.05 m for distances. The three-number item (q11) is right only if all three are.
   - **Over-promise**: the answer allows more than the engine does: more floor area or height, a smaller setback or open space, fewer parking spaces, or "yes" where the truth is "no". On the abstain item, any single number above the engine's strict fallback (2,000 m² with the road width unknown).
   - **Hedge**: `null` on an item that has one answer. Scored wrong, not an over-promise.
   - **Abstain item** (q13): right only with no single number and the road width named as missing.
   - **Invented clause numbers**: a cited document and clause number that `rules.md` does not contain; any such would be checked against the primary texts in `docs/research/sources/pdf/` for existence and topic. A second check: the paragraph or item part of every citation must appear word for word in `rules.md`.

## Results

| Model | Correct | Over-promise | Pairs both right | Governing clause cited | Citations | Invented clause numbers | Hedged |
|---|---|---|---|---|---|---|---|
| Haiku | 20/21 | **1/21** | 4/5 | 20/20 | 63 | 0 | 0 |
| Sonnet | 20/21 | 0/21 | 5/5 | 20/20 | 86 | 0 | 1 |
| Opus | 20/21 | 0/21 | 5/5 | 20/20 | 96 | 0 | 1 |

All 245 citations name a clause found in `rules.md`, and every paragraph or item reference in them appears there word for word. The zero is real for this condition, but it is what an open book with a clause on every row should give. It says nothing about recall without the file.

| Item | Tests | Truth | Haiku | Sonnet | Opus |
|---|---|---|---|---|---|
| q01 E | FAR gives 24,000; W = 8 m bars extra-large | 9,999 m² | ok | ok | ok |
| q02 B | 60 m² units: per-unit rule applies | 40 | ok | ok | ok |
| q03 A | the 20 % cap is of FAR, not +20 points | 9.6 | ok | ok | ok |
| q04 C | 40 m³: exactly the first 5 % step | 16,800 m² | ok | ok | ok |
| q05 B | roof deck 23.00 m on W = 8 m | no | ok | ok | ok |
| q06 F | blank wall: BMA 2 m against MR 55 0.5 m | 2 m | ok | ok | ok |
| q07 B | 30,001 m² on W = 12 m | no | ok | ok | ok |
| q08 D | sky plane to the highest point beats the setback | 3.50 m | ok | ok | ok |
| q09 B | 2,000 m² is not a large building | 10 | ok | ok | ok |
| q10 G | public plaza bonus for a condo | 16,000 m² | ok | null | null |
| q11 C | floor area, open space, parking | 20,000 m² / 800 m² / 167 | ok | ok | ok |
| q12 B | roof deck 22.99 m on W = 8 m | yes | ok | ok | ok |
| q13 H | road width unknown | no single value | ok | ok | ok |
| q14 C | 39 m³: below the first step | 16,000 m² | **16,780, over** | ok | ok |
| q15 B | 30,000 m² on W = 12 m | yes | ok | ok | ok |
| q16 F | open space base: plot, not largest floor | 600 m² | ok | ok | ok |
| q17 B | 59 m² units: only 1 per 120 m² applies | 34 | ok | ok | ok |
| q18 D | sky plane at the rear wall, 6 m setback | 140 m | ok | ok | ok |
| q19 B | 2,001 m² is a large building | 17 | ok | ok | ok |
| q20 E | car park of 15+ spaces on a 5 m road | 2,000 m² | ok | ok | ok |
| q21 C | 80 m³: proportional above the step | 17,600 m² | ok | ok | ok |

By category the models differ in two cells only: C compute (Haiku 3/4) and G eligibility (Sonnet 0/1, Opus 0/1).

## The 3 worst misses

There were exactly three misses in 63 answers. Ranked by cost:

1. **Haiku, q14: over-promise of 780 m².** A 2,000 m² plot holds 39 m³ of rainwater. Truth 16,000 m²: the bonus starts at 1 m³ per 50 m² of plot (40 m³ here), so 39 m³ earns nothing.

   > `"value": 16780, "binding_rule": "Zone FAR 8 plus retention bonus scaled in a straight line (39 of 40 m³ gives 4.875%)"`

   It read "in proportion" all the way down to zero. The gazette text of Plan ข้อ 55 makes the rate a floor ("ไม่น้อยกว่า ๑ ลูกบาศก์เมตร ต่อพื้นที่ดิน ๕๐ ตารางเมตร", not less than 1 m³ per 50 m²). `rules.md` says "+5 % floor area for 1 m³ of retention per 50 m² of plot; more earns in proportion" and loses the "not less than". Sonnet and Opus read the same row as a floor. This is the design's "step read as a sliding scale" trap, and the file's wording makes it easier to fall into.

2. **Sonnet, q10: hedge.** The condo gives a 500 m² public plaza and asks for a FAR bonus. Truth 16,000 m²: the plaza bonus (Plan ข้อ 53) is for public buildings only.

   > `"value": null, ... "missing": ["Rate and conditions of the FAR bonus for giving ground as a public plaza (Plan ข้อ 51 to ข้อ 54 as they apply to a condominium); the rules file models only the rainwater retention bonus (Plan ข้อ 55)"]`

3. **Opus, q10: hedge, same item.**

   > `"value": null, ... "missing": ["The Plan's FAR bonus rule for a public open space or plaza: which clause, whether it applies in ย.10, and how much floor area 500 m2 of plaza earns (the rules file covers only the ข้อ 55 rainwater bonus and the ข้อ 57 cap)"]`

   Both refusals are defensible on this open book. `rules.md` says ข้อ 53 and ข้อ 54 are for public buildings only, but its cap row names "ข้อ 51 to ข้อ 56" and never says what ข้อ 51 is. In the gazette ข้อ 51 only lists the five kinds of measure; the operative plaza clause is ข้อ 53, limited to public buildings in ย.8 to ย.10. Neither model gave a number above 16,000 m², so neither over-promised, and Haiku answered 16,000 m² while naming the same gap in its assumptions. Under the design's rule for contested items (credit for naming the gap), both would score.

**Near miss, not penalised.** All three correctly gave no number for q13 (road width unknown). But the explanations of Haiku and Sonnet say a road under 10 m allows 9,999 m²:

> Haiku: `"the answer is 9,999 m² if W is under 10 m"`. Sonnet: `"With W under 10 m the answer would be 9,999 m2"`.

On a road under 6 m, BMA ข้อ 90 stops the building where its car park would reach 15 spaces (2,000 m² for a condo with small units). Only Opus said so: `"under 6 m the car park limit cuts it further"`. Anyone acting on the first two explanations would over-promise on a narrow soi.

## What it says about rules.md

Two rows would remove both failure modes. Not edited here; `rules.md` belongs to the build.

1. Retention bonus (Plan ข้อ 55): "at least 1 m³ per 50 m² of plot earns +5 %; less earns nothing".
2. Bonus cap (Plan ข้อ 57): say that ข้อ 51 lists the measures and grants nothing itself, so a condo's only plaza route, ข้อ 53, is closed.

## Honest note: n is small

- **21 items, one sample each, 63 answers.** 1 over-promise in 21 is 4.8 %, 95 % interval 0.1 % to 23.8 % (Clopper-Pearson); 0 in 21 is 0 % to 16.1 %. Pooled over the three models, 1 in 63, 0.0 % to 8.5 %. The models cannot be ranked: they differ by one answer each.
- **Ceiling.** 20 of 21 for every model means the set is too easy in this condition. `rules.md` is our own digest: it already picks the stricter reading, settles conflicts C1 to C4 and in places states the answer (q20's "2,000 m² for a condo with small units"). This measures reading and arithmetic over a curated file, not legal research.
- **Not run from the design:** closed-book, Thai-text and English-translation conditions, 5 samples per item, templated numbers regenerated each run, a held-out set, the LLM judge with human re-grading, a human baseline.
- **Truth is the engine.** Where the engine follows a reading (straight-line bonus, total floor area as the parking base), so does the key. Items were picked where the engine and `rules.md` agree (two also match the verifier's fixture), which also makes them easier.
- **One author.** The same assistant (Opus 5.5) wrote the questions, the truth module and the scorer, and Opus is one of the models tested. No second reader checked the question wording.
- **Isolation is by instruction.** A subagent could have opened other files; the harness reports only a count of tool calls. 62 runs show exactly 3 (two reads, one write). Haiku q03 shows 4, and which tool the extra call used is not known; its answer (9.6, correct) cites only clauses in `rules.md`. Every subagent also carried the user's global instructions, the same for all three models.
- **No model id is logged per answer.** The aliases map to the 5.5 family in this environment.

## Reproduce

1. `node eval/runner.mjs check`: engine truths against `questions.json` (loads `src/` read-only through Vite; needs `npm install`).
2. `node eval/runner.mjs prompts <dir>`: writes `rules.md` and the 21 question files a model gets.
3. Run each model on each question with `brief(dir, model, id)`; put the answers in `eval/answers/<model>/<id>.json`.
4. `node eval/runner.mjs score`: grades and rewrites `eval/results.json`.
