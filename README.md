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

## Sources

Every rule and number is cited in `docs/research/rules.md` and `data/rules/y10.json`. Decisions are logged in `docs/decisions.md`. The plan is `docs/plan.md`.
