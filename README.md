# Bangkok plot feasibility

A static browser tool: draw a plot in zone ย.10 of Bangkok (Bangkok Comprehensive Plan B.E. 2556), mark the road it faces, pick condo or office, and see the rules that apply, the allowed building space in 3D on the real site, and designs that fit, each with a pass/fail checklist.

Every headline figure (the sellable area and units, and every row of the Answer tab: floor area, height, parking, open space, setbacks, the rainwater bonus, land cost) opens "why this number": the sum in the numbers on screen, the rule and its Thai clause with a link to the source page, whether that rule sets the figure, and the switches that move it. The checklist rows and floor tables carry their clauses inline.

## Run

```
npm install
npm run dev      # local dev server
npm test         # unit tests (Vitest)
npm run e2e      # browser tests (Playwright)
npm run build    # static build into dist/
```

## Known limits

- **Neighbour heights.** 4,410 of the 4,838 buildings drawn (91 %) have no recorded height and are drawn at an assumed 9 m; 232 take their height from OSM storeys and 196 from an OSM height. The city's own building survey (Bangkok City Planning and Urban Development Department) is reachable from Thai networks only and states no licence, so, as with the zone polygons, it is not used: no VPN, no unlicensed extract. 3D-GloBFP's modelled heights are behind a switch, off by default (RMSE 40 m against the heights OSM records here).
- **Road widths.** No legal right-of-way width was found for any example plot; each is an estimate, labelled on screen, and the legal width is certified per plot by the district office. One road edge per plot: the Sukhumvit 53 corner site's side road, Soi 53 (about 9 m), is not modelled.
- **Planned roads.** Widening is assumed half each side of the existing centre line; a road widened to one side only, planned roads of type ค and wider, and new roads are not modelled. Soi 39's status in the draft plan is not confirmed.
- **Bonuses and parking.** Only the rainwater retention bonus is modelled (energy saving and below-market housing are not), and no cost of any kind. A retention tank's own floor area is not counted. Mechanical parking counted per stall (BMA ข้อ 105) is not modelled.
- **Very detailed outlines.** compute() runs once per frame: about 2.5 ms on a 12-corner plot, 14 ms on 50 corners, 55 ms on 200 corners (the most a link carries), so dragging a 200-corner outline runs near 18 fps.
- **Water edges.** Edges on a canal are marked by hand; no example plot touches the khlong. Planting strips on listed ล.2 roads (Plan ข้อ 40 (1)) are not modelled.

## Sources

Every rule and number is cited in `docs/research/rules.md` and `data/rules/y10.json`. Decisions are logged in `docs/decisions.md`. The plan is `docs/plan.md`.
