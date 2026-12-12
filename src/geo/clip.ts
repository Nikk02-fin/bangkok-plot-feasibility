// The one door to the polygon library (Clipper2, clipper2-ts). Integer arithmetic on a 1 micrometre grid,
// exact (it falls back to BigInt when a product would overflow), so oblique and many-sided plots cannot
// break it. Coordinates are moved to the first subject point before clipping, so a plot far from the
// local origin keeps the same precision and stays on the fast path.
import { booleanOpDWithPolyTree, ClipType, FillRule, PolyTreeD, type PathD, type PolyPathD } from 'clipper2-ts';
import { signedArea, type MultiPoly, type Ring } from './project';

/** Decimal places of a metre kept by the clipper: 1e-6 m. */
const DECIMALS = 6;
const MIN_AREA_M2 = 1e-9;

export type ClipOp = 'difference' | 'intersection';

/**
 * subject: rings of one region (outer rings counter-clockwise, holes clockwise). clips: counter-clockwise
 * rings whose union is taken. Returns the result in the spec's form: open rings, outer counter-clockwise,
 * holes clockwise, each polygon [outer, ...holes].
 */
export function clip(op: ClipOp, subject: Ring[], clips: Ring[]): MultiPoly {
  const o = subject[0]?.[0];
  if (!o) return [];
  const toPath = (r: Ring): PathD => r.map(([x, y]) => ({ x: x - o[0], y: y - o[1] }));
  const tree = new PolyTreeD();
  booleanOpDWithPolyTree(op === 'difference' ? ClipType.Difference : ClipType.Intersection,
    subject.map(toPath), clips.map(toPath), tree, FillRule.NonZero, DECIMALS);
  const out: MultiPoly = [];
  const ring = (p: PathD | null, ccw: boolean): Ring | null => {
    if (!p || p.length < 3) return null;
    const r: Ring = p.map((q) => [q.x + o[0], q.y + o[1]]);
    const a = signedArea(r);
    if (Math.abs(a) < MIN_AREA_M2) return null;
    return (a > 0) === ccw ? r : r.reverse();
  };
  const walkOuter = (node: PolyPathD) => {
    const outer = ring(node.poly, true);
    const holes: Ring[] = [];
    for (let i = 0; i < node.count; i++) {
      const hole = node.child(i);
      const h = ring(hole.poly, false);
      if (h) holes.push(h);
      for (let j = 0; j < hole.count; j++) walkOuter(hole.child(j)); // islands inside a hole
    }
    if (outer) out.push([outer, ...holes]);
  };
  for (let i = 0; i < tree.count; i++) walkOuter(tree.child(i));
  return out;
}
