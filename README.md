# Bangkok plot feasibility

Live: https://nikk02-fin.github.io/bangkok-plot-feasibility/

Draw a plot in zone ย.10 of Bangkok (Bangkok Comprehensive Plan B.E. 2556), and the map walks you through the rest where you are looking: click the side that faces the road, then pick the road width. Pick condo or office. The tool answers how much can be built there:

- **Answer:** the most floors and height, the sellable area and units, then floor area, floors, height, parking, open space, setbacks and the rainwater bonus. Each calculation names its inputs and where each comes from: the zone, a law, or our assumption.
- **3D and 2D:** the space the law allows, drawn on the real street in 3D with the neighbouring buildings and the sky plane, or as a true plan view from straight above. Each edge carries its length, the way a drawing is dimensioned; the setback is drawn once, as the dashed building line with its value on it.
- **Designs:** up to 3 buildings that fit (a tower, a podium and tower, a low-rise block), each with a pass/fail checklist against every rule and a floor-by-floor table.
- **Rules:** every rule that applies, with its Thai clause. Rules can be switched off to see what each one costs.
- **More:** planned road widening, canal edges, the rainwater bonus, a parking what-if, our assumptions and a land price.

Every headline figure (the sellable area and units, and every row of the Answer tab) opens "why this number". It shows the sum in the numbers on screen, the rule and its Thai clause with a link to the page in the source PDF, whether that rule sets the figure, and the switches that move it. The checklist rows and floor tables carry their clauses inline.

The share link holds the whole input, and "Download report (PDF)" prints an A4 report with a picture of the 3D view, every number and every rule.

## Run and test

Node 22 or later.

```
npm ci
npm run dev                    # http://localhost:5173
npm run build                  # typecheck, then a static build into dist/
npm run preview                # serves dist/ with its security policy: http://localhost:4173
npm test                       # 1,267 unit tests, then 7 timing tests (Vitest)
npx playwright install chromium
npm run e2e                    # 66 browser tests (Playwright, its own server on port 4317)
npm run check                  # everything CI runs: typecheck, lint, unit, e2e, npm audit
```

## Architecture

- **One pure function.** `compute(input)` in `src/compute.ts` takes the plot outline, the road edge and width, the building type and the options, and returns every figure on screen. It reads the rules from `data/rules/y10.json`, where each rule carries its clause and source page. It runs on every drag frame: about 2.5 ms for a 12-corner plot.
- **Engine.**
  - `src/engine/` turns the rules into limits.
  - `src/geo/` projects the plot to metres, insets the setbacks (clipper2), builds the sky-plane envelope and its mesh.
  - `src/designs/` fits up to 3 designs and checks each against every rule.
  - `src/derive.ts` writes "why this number".
- **Interface.**
  - `src/map/`: MapLibre with a local vector basemap (PMTiles), and a three.js layer for the envelope and the designs.
  - `src/ui/`: the React panel and the report.
  - `src/state/`: two Zustand stores, and a share link validated with zod.
- **Static and private.** No server, no account, no tracking. All data ships with the site, and a content security policy allows no scripts from other origins. The one outside request is for the basemap's label fonts and icons (Protomaps' public assets).

## AI eval

With no sources, Haiku, Sonnet and Opus allowed more than the law on 13 of 63 zoning answers, and 66 of the 82 checkable clause numbers they cited were invented. Given this project's rule file, the same models over-promised on 0 of 63 after two one-line fixes; it is 21 questions with one sample each, so read the caveats in [docs/eval.md](docs/eval.md).

## Known limits

- **Neighbour heights.** 4,410 of the 4,838 buildings drawn (91 %) have no recorded height and are drawn at an assumed 9 m. Of the rest, 232 take their height from OSM storeys and 196 from an OSM height.
  - The city's own building survey (Bangkok City Planning and Urban Development Department) is reachable from Thai networks only and states no licence. As with the zone polygons, it is not used: no VPN, no unlicensed extract.
  - 3D-GloBFP's modelled heights are behind a switch, off by default (RMSE 40 m against the heights OSM records here).
- **Road widths.** No legal right-of-way width was found for any example plot. Each one is an estimate, labelled on screen; the legal width is certified per plot by the district office. Only one road edge is modelled per plot: the Sukhumvit 53 corner site's side road, Soi 53 (about 9 m), is not.
- **Planned roads.** Widening is assumed half each side of the existing centre line. Not modelled: a road widened to one side only, planned roads of type ค and wider, and new roads. Soi 39's status in the draft plan is not confirmed.
- **Bonuses and parking.**
  - Only the rainwater retention bonus is modelled; the energy-saving and below-market housing bonuses are not, and no cost of any kind is.
  - A retention tank's own floor area is not counted.
  - Mechanical parking counted per stall (BMA ข้อ 105) is not modelled.
- **Very detailed outlines.** `compute()` runs once per frame: about 2.5 ms on a 12-corner plot, 14 ms on 50 corners and 55 ms on 200 corners (the most a link carries). Dragging a 200-corner outline therefore runs near 18 fps.
- **Water edges.** Edges on a canal are marked by hand; no example plot touches the khlong. Planting strips on listed ล.2 roads (Plan ข้อ 40 (1)) are not modelled.

## Data sources and licences

| Data | Source | Licence |
|---|---|---|
| Rules and their clauses | Ministerial Regulation enforcing the Bangkok Comprehensive Plan B.E. 2556 and its annex of blocks and planned roads; BMA Building Control Ordinance B.E. 2544; Ministerial Regulations No. 33 (B.E. 2535) and No. 55 (B.E. 2543); Building Control Act B.E. 2522; BMA announcement ป.281/2535. Copies from the ASA law library are in `docs/research/sources/`, with their URLs and checksums | Thai statutes and regulations; ASA's consolidations credited |
| Zone block ย.10-4 | Traced by us from the gazetted annex's boundary text along OpenStreetMap centre lines; labelled approximate on screen | Ours; OSM geometry under ODbL |
| Buildings, roads, street names, example plot outlines | OpenStreetMap | ODbL, © OpenStreetMap contributors |
| Modelled building heights (switch, off by default) | 3D-GloBFP | CC BY 4.0 |
| Basemap | Protomaps basemap built from OpenStreetMap, one PMTiles file in `public/data/`; label fonts and icons from Protomaps' public assets | ODbL (data); Protomaps assets under their own terms |
| Type | IBM Plex Sans Thai and IBM Plex Mono, self-hosted via Fontsource | SIL Open Font License 1.1 |
| Sale assumptions | Listings and market reports cited with their ranges in `src/designs/sale.ts` and `docs/research/` | Cited, not copied |

Every rule and number is cited in `docs/research/rules.md` and `data/rules/y10.json`. Decisions are logged in `docs/decisions.md`, the plan is `docs/plan.md`, and the build trace is `trace/buildtrace.jsonl`.
