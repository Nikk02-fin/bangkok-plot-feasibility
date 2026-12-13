// The known limits, printed in the report; README.md's "Known limits" says the same (tests/ui/report.test.ts).
export const KNOWN_LIMITS: readonly string[] = [
  'Neighbour heights: 4,410 of the 4,838 buildings drawn (91 %) have no recorded height and are drawn at 9 m. The city\'s building survey is reachable from Thai networks only and has no licence, so it is not used.',
  'Road widths: no legal right-of-way width was found for any example plot; each is an estimate. One road edge per plot: a corner plot\'s side road is not modelled.',
  'Planned roads: widening is assumed half each side of the existing centre line; roads widened to one side, planned roads of type ค and wider, and new roads are not modelled.',
  'Bonuses and parking: only the rainwater retention bonus is modelled, with no costs; a retention tank\'s own floor area is not counted; mechanical parking is not modelled.',
  'Water edges are marked by hand; planting strips on listed roads (Plan ข้อ 40 (1)) are not modelled.',
  'Very detailed outlines: about 55 ms per update at 200 corners, so a drag runs near 18 fps.',
];
