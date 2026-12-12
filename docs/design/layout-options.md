# Layout options (M4.3)

Two skeletons for one screen, same plot (car park off Thong Lo, OSM way 323691173, road 16 m), same system (`DESIGN.md`, "The Slate Survey"), 1440 x 900. Screens: `docs/screens/layout-1.png` (hero), `docs/screens/layout-2.png` (report). Side by side: `docs/screens/compare/style-explorer.html`. Open either live with `?layout=hero` or without it (report).

| | Layout 1, hero | Layout 2, report |
|---|---|---|
| Skeleton | 3D full bleed; slim strip top left (draw, example picker, condo or office, road width); verdict line and three answer cards along the bottom; rules in a drawer from the right, closed | 3D left 60 %; memo right 40 %: plot line, verdict, plot facts, inputs, 1 How big, 2 How tall, 3 What it might look like, rules last |
| Reads as | A scene with the answers on it | A document beside a model |
| First sight | The allowed space, then the three answers | The verdict sentence, then the numbers |
| Rules | One click away (drawer) | Below the fold, after the answers |

## Differentiation check (oil-ui)

Competitor field: the 25 public entries to the same brief in `~/Desktop/GM-check/competitors/` (contact sheets 1 to 5 and six full shots), read in place, not copied here.

- **Category default.** About 18 of 25 use three columns: inputs left, grey 3D city centre, results right (ANI-MAZING, CharviPalem, LeninKatta45, Manav2209, MrugeshThesiya, Pranav5255, Saad07Khan, SparshSunilNaik, aadityarlobo, akashgupta1909, damaru, g4mbl3r-145, huzfm, kanakkholwal, rohanjain1648, saswattulo, subhraneel2005, tanmaysharma231). Neither option uses it: no left input column in either.
- **Closest to the hero.** Venkatnvs: full-bleed 3D with design options floating along the bottom. Differences: theirs is dark with a glowing teal tower and the bottom row lists design options; ours is light slate ground with a translucent teal envelope, and the bottom row answers the brief's three questions with numbers. Shared: a teal subject on a 3D city. Risk: low to medium (hue family shared, luminance, type and content differ).
- **Closest to the report.** yashishkhurana: verdict sentence in a right column, design cards, "also considered". Differences: theirs is three columns with sentence-form inputs on the left and brown massing; ours is two columns, inputs inside the memo, numbered answers before the designs, teal envelope. Shared: the verdict-first memo, credited in `docs/decisions.md` (ideas only). Risk: medium.
- **Wireframes.** Hero: one full-bleed block with a top-left strip and a bottom band. Report: two columns, 60 to 40. Different skeletons, not a recolour.
- **Structure.** Hero organises around the scene; report organises as a top-down read. Same content and task, different order and weight.
- **Blind look.** Hero reads as a model you inspect; report reads as a memo you hand to a client.
- **Not applicable.** Font and palette are fixed by `DESIGN.md` for both, by design.

## Impeccable critique (two isolated reviewers, before the candidate saw either)

Method: dual-agent (A: design review against the rubric; B: `impeccable detect` on source and both URLs at 1440 x 900, plus a Playwright pass for overlaps, contrast, text size and tab order). Scores before fixes: hero 28/40, report 29/40 (both "Good"). Reviewer A recommends the report, narrowly: M5's three designs with checklists and floor tables grow naturally in the memo's column but would need a second drawer in the hero's three fixed cards. Hero wins on first-sight drama and the one-glance what-if loop (1.5 times the clean 3D area).

Fixed before the screenshots were saved:

| Finding | Fix |
|---|---|
| Teal volume (131.8 m allowed) next to "15 floors, 48 m" with nothing tying them (shared, P1) | "How tall" now says the teal shape is the space the law allows, up to X m, and that at full floor area the building reaches Y m; design tiles no longer look selectable (nothing switches the 3D until M5) |
| Hero rules drawer painted under the answer cards (P1) | Drawer is a direct child of the stage; the cards hide while it is open |
| Hero examples menu stayed open over the road chips (P1) | Closes on pick, Esc and outside click; labelled "Example: ..." |
| Identical design tiles on the default 8 m plot (P1) | "same as Slab here" plus each option's floor size |
| Report answer 3 below the fold (P1) | Road and type on one row, assumptions collapsed to a one-line summary that states the defaults, tighter sections: all three answers above the fold at 1440 x 900 |
| Answer cards covered the map's licence attribution | Cards end 40 px above the bottom; attribution fully readable |
| Report page scrolled as a whole (hidden screen-reader text escaped the memo) | Memo is the containing block; the page no longer scrolls |
| Tab order: 8 map stops before "Draw a plot" | Overlays render before the map in DOM order |
| 11 px text | Caption token raised to 12 px; multi-line notes at 12.5 px |
| Chips jumped when the "estimate" tag appeared or the verdict reflowed | Tag holds its slot; verdict reserves two lines |
| Road errors shown on the map, 700 px from the field | Shown at the field with a fail glyph and a red outline |
| No h1, verdict not announced | Brand is the h1; verdict is a polite live region |
| Answers stayed on screen while drawing a new plot | Dimmed and marked busy until the plot is finished |
| Tall envelopes cropped by the camera (SKV53, 243 m) | Camera backs off by the envelope's height |
| Off-palette tints and a side bar on problem cards | Washes from DESIGN.md, full borders; DESIGN.md updated |

Deferred to after the pick: a sticky summary when the memo scrolls (report), focus containment in the drawer (hero), the envelope's own 3D height label (M7 labels), print or export of the memo.
