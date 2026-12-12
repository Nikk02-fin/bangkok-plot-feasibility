# Intake

**Deadline: Mon 14 Dec 2026, 14:14:45 IST (08:44:45 UTC).** Internal target: submitted by Mon 10:15 IST (hour 44). Late window not planned for.

Source for every quote: `docs/brief.md`.

## 1. Hard requirements

| # | Section | Quote |
|---|---|---|
| R1 | §1 Time | "48 hours, from the moment you started. The clock runs on our server." |
| R2 | §1 Tools | "Anything is fair game, as long as the result runs in a browser." |
| R3 | §1 Submit | "One doc, submitted through this MCP server with the `submit_application` tool." |
| R4 | §1 Submit | "The doc and every link in it must be viewable by anyone with the link. No email." |
| R5 | §3 | "Given a plot and a building type, it shows what's allowed and the concept designs that fit, in 3D." |
| R6 | §3 Input | "the plot, its location or zone, the road it faces, and a building type (for example, a condo)." |
| R7 | §3 Output | "the rules that apply, such as floor area ratio, open space, setbacks and height." |
| R8 | §3 Output | "The space the building is allowed to fill." |
| R9 | §3 Output | "At least two designs that fit, each with a pass/fail checklist." |
| R10 | §3 Scope | "one zone in Bangkok, done properly." |
| R11 | §3 | "Any plot shape: the plot is drawn on a map. Real plots are rarely rectangles." |
| R12 | §3 | "Accurate: the allowed space follows the plot's real outline, each rule visibly changes it, and the floor areas add up." |
| R13 | §3 | "Real site: the plot sits in 3D among the actual buildings and roads around it, not on an empty grid." |
| R14 | §3 | "Live: change the plot, the road or the building type, and everything updates at once, with no reload." |
| R15 | §3 | "Finished: it runs smoothly on a normal laptop, and looks like something you could put in front of a client." |
| R16 | §5 | "One doc (Google Doc, Notion or similar), with these seven parts in this order. All seven are required." |
| R17 | §5 Part 3 | "One page of the doc, with these four headings." |
| R18 | §5 Part 4 | "Two or three raw, unedited transcripts of your first sessions with AI, starting with the one where you connected to our MCP server and started the assignment, through your research and planning. Not a summary, and not your coding sessions. Link each one from the doc." |
| R19 | §5 Part 4 | "A short note above the links: what did the AI miss, and how did you know it was missing? What made you catch it, and how did you research it?" |
| R20 | §5 Part 5 | "A few lines each. Name real tools and real numbers." |
| R21 | §6 | "the doc's link, the same live link and repo link that are in the doc, and your résumé link." |
| R22 | §6 | "If one needs a sign-in or doesn't exist, the submission is rejected with the reason" |
| R23 | §6 | "The write-up is yours to write. Your agent can submit it, not author it." |

## 2. The section 5 doc: seven parts, in order

| # | Part (verbatim) | What it is (verbatim) | Owner |
|---|---|---|---|
| 1 | Live link | The tool, open to anyone with the link. | build |
| 2 | Repo | The code. | build |
| 3 | One-pager | Your write-up, written in the doc. Details below. | me |
| 4 | Transcripts | Links to your AI sessions, from the very first one. Details below. | transcripts (note above the links: me) |
| 5 | Your setup | Six short answers, written in the doc. Details below. | me |
| 6 | Your best project | One link to the most complete project you've owned end to end, and a line on which parts were yours. | me |
| 7 | About you | A short intro and your links. Details below. | me |

Part 3 headings (verbatim): "What you understood." / "What you did, and why." / "Technical decisions, and why." / "What's still wrong, and what you'd do next."

## 3. Ambiguities and our calls

| # | Ambiguity | Call | Why |
|---|---|---|---|
| A1 | Which zone | Chosen in the first research pass: condos allowed, rules dense enough that FAR and height actually bind, numbers findable in a primary source. Decide by hour 4 (Sat 18:15 IST). | "Done properly" is only possible where the rules can be cited. |
| A2 | "location or zone" as input | Plot is drawn on the map; zone is shown, and a plot outside the chosen zone is flagged, not blocked. | One zone is in scope, but the input must still be honest about where the plot is. |
| A3 | "the road it faces" | User marks which plot edge fronts the road and sets road width in metres. | Frontage edge drives setbacks; road width likely drives limits (to confirm in research). |
| A4 | Building types | At least 2 (condo plus one more the zone allows). | R14 requires changing building type to change something. |
| A5 | "two designs that fit" | Generated parametrically from the allowed space, not hand-drawn. | Hand-drawn designs cannot fit an arbitrary plot (R11) or update live (R14). |
| A6 | "floor areas add up" | Per-floor area table, total GFA, and FAR check shown next to the 3D view. | Makes the arithmetic auditable, which is what "add up" tests. |
| A7 | "each rule visibly changes it" | Per-rule toggle: switch a rule on or off and watch the envelope change. | Directly demonstrates R12. |
| A8 | "actual buildings and roads" | Open map data for footprints and roads; missing heights estimated and labelled as estimated. | Real context beats a precise-looking guess; labelling keeps it honest. |
| A9 | Rules only in Thai | Each rule shows its English value with the Thai source clause and link; machine translations marked. | Lets them check our reading, which is part of "Thinking". |
| A10 | "Google Doc, Notion or similar" | **Overridden by me:** a Google Doc, typed by me, link-shared to anyone. Claude never edits it. | Brief names Google Doc; version history shows the write-up is mine (R23). |
| A11 | Transcripts: "from the very first one" vs "starting with the one where you connected" | **Confirmed by me:** two transcripts, this session (start through research and planning) and the parent planning chat. Coding runs in new sessions. | Covers both readings; R18 excludes coding sessions. |
| A12 | "raw, unedited" vs a private key | This session never printed the key; scan each transcript before publishing and publish it unedited only if clean. | Redacting would make it edited. |
| A13 | "smoothly on a normal laptop" | Target 60 fps on integrated graphics; site context limited to a fixed radius, sized after a perf check. | Turns "smooth" into a number we can test. |

## 4. Riskiest dependency

**The zoning numbers themselves.** Every output (envelope, GFA, checklist) is downstream of FAR, open space ratio, setbacks and height for one zone, sourced from Thai documents we cannot read natively. Wrong numbers fail "Accurate" and "Thinking" at once, and no amount of polish fixes that.

**Smallest spike (90 min, researcher + verifier):** for one candidate zone, get FAR, open space ratio, height limit and setback rules (including any dependence on road width), each with a primary Thai source link and clause. Then a hand-computed worked example: one plot of known area and road width, giving max GFA, minimum open space, and setback distances. Verifier recomputes it from the sources alone.
Pass: every number cited to a primary source and the verifier matches. Fail: switch zone, or narrow the claim and say so.

Runner-up risk: per-edge setbacks on concave plots (polygon offsetting). Spike after the rules spike: 30 min on an L-shaped plot with different setbacks per edge, areas checked by hand.

## 5. Cut order if short

1. Second design's visual detail (keep it, simplify the massing).
2. Site context radius and building height accuracy (fall back to estimated heights).
3. Second building type down to the minimum that still changes the rules.
4. Visual finish: lighting, materials, transitions.
5. Never cut: cited rules, any plot shape, live updates, pass/fail checklists, all seven doc parts.
