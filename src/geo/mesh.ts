// Spec 2.6: closed triangle mesh of an envelope. Floor at z = 0, roof at heightAtM, walls along every
// footprint boundary. Floor, roof and walls share one set of vertices, so the mesh is watertight:
// 1. Every footprint ring gets a point wherever it crosses the crease d = dc (sky plane meets the cap).
// 2. One earcut triangulation of each polygon serves the floor (z = 0) and the roof (z = heightAtM).
// 3. Roof triangles that straddle the crease are split along it, so each roof piece is planar and exact.
//    A split point on an edge two triangles share is made once and reused, so no T-junctions appear.
import earcut from 'earcut';
import { dForHeight, type Envelope } from './envelope';
import type { Pt, Ring } from './project';

/** Triangle mesh in metres: x east, y north, z up, relative to origin [lng, lat]. */
export interface EnvelopeMesh {
  positions: Float32Array; indices: Uint32Array; origin: [number, number];
  /** Set when the space has no height rule and is drawn flat at this height: the 3D dashes its top outline. */
  flatTopM?: number;
}

/** Points this close to the crease (metres) count as on it. */
const ON_CREASE_M = 1e-9;

/** Insert a point wherever an edge crosses d = dc. */
function withCrease(ring: Ring, env: Envelope, dc: number | null): Ring {
  if (dc === null) return ring;
  const out: Ring = [];
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i]!, q = ring[(i + 1) % ring.length]!;
    out.push(p);
    const sp = env.dAt(p) - dc, sq = env.dAt(q) - dc;
    if ((sp < -ON_CREASE_M && sq > ON_CREASE_M) || (sp > ON_CREASE_M && sq < -ON_CREASE_M)) {
      const t = sp / (sp - sq);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return out;
}

export function envelopeMesh(env: Envelope, origin: [number, number], topM?: number): EnvelopeMesh {
  const pos: number[] = [];
  const idx: number[] = [];
  const vert = (x: number, y: number, z: number) => { pos.push(x, y, z); return pos.length / 3 - 1; };
  const dc = env.capM === null || !env.skyPlane ? null : dForHeight(env.capM, env.roadWidthM);
  // No sky plane and no cap: the space has no top of its own; it is drawn flat at `topM` (the tallest design).
  const noSkyPlane = !env.skyPlane;
  const heightAt = (p: Pt) => Math.min(env.heightAtM(p), topM ?? Infinity);

  for (const poly of env.footprint) {
    const rings = poly.map((r) => withCrease(r, env, dc));
    const xy: Pt[] = [];
    const flat: number[] = [];
    const holes: number[] = [];
    const starts: number[] = [];
    rings.forEach((ring, k) => {
      if (k > 0) holes.push(xy.length);
      starts.push(xy.length);
      for (const p of ring) { xy.push(p); flat.push(p[0], p[1]); }
    });
    const bottom = xy.map(([x, y]) => vert(x, y, 0));
    const top = xy.map((p) => vert(p[0], p[1], heightAt(p)));
    const side = xy.map((p) => {
      if (dc === null) return 0;
      const s = env.dAt(p) - dc;
      return Math.abs(s) <= ON_CREASE_M ? 0 : Math.sign(s);
    });

    // Split points on the crease, one per straddling edge, keyed by the edge's sorted vertex pair.
    const split = new Map<string, number>();
    const crease = (i: number, j: number) => {
      const [a, b] = i < j ? [i, j] : [j, i];
      const key = `${a},${b}`;
      let v = split.get(key);
      if (v === undefined) {
        const pa = xy[a]!, pb = xy[b]!;
        const sa = env.dAt(pa) - dc!, sb = env.dAt(pb) - dc!;
        const t = sa / (sa - sb);
        const p: Pt = [pa[0] + t * (pb[0] - pa[0]), pa[1] + t * (pb[1] - pa[1])];
        v = vert(p[0], p[1], heightAt(p));
        split.set(key, v);
      }
      return v;
    };

    const tri = earcut(flat, holes, 2);
    for (let t = 0; t < tri.length; t += 3) {
      const a = tri[t]!;
      let b = tri[t + 1]!;
      let c = tri[t + 2]!;
      const ccw = (xy[b]![0] - xy[a]![0]) * (xy[c]![1] - xy[a]![1]) - (xy[b]![1] - xy[a]![1]) * (xy[c]![0] - xy[a]![0]) > 0;
      if (!ccw) [b, c] = [c, b];
      idx.push(bottom[a]!, bottom[c]!, bottom[b]!); // floor faces down
      roofTriangle(a, b, c);
    }

    function roofTriangle(a: number, b: number, c: number): void {
      const s = [side[a]!, side[b]!, side[c]!];
      const straddles = s.includes(1) && s.includes(-1);
      if (!straddles) { idx.push(top[a]!, top[b]!, top[c]!); return; }
      // Rotate so the lone vertex (the one whose side no other vertex shares) comes first.
      const v = [a, b, c];
      for (let k = 0; k < 3; k++) {
        const [p, q, r] = [v[k]!, v[(k + 1) % 3]!, v[(k + 2) % 3]!];
        const [sp, sq, sr] = [side[p]!, side[q]!, side[r]!];
        if (sp === 0) { // p on the crease, q and r on opposite sides: split qr
          const m = crease(q, r);
          idx.push(top[p]!, top[q]!, m, top[p]!, m, top[r]!);
          return;
        }
        if (sq === sr && sq === -sp) { // p alone on its side: split pq and pr
          const m1 = crease(p, q), m2 = crease(p, r);
          idx.push(top[p]!, m1, m2, m1, top[q]!, top[r]!, m1, top[r]!, m2);
          return;
        }
      }
    }

    // Walls: outer rings are counter-clockwise and holes clockwise, so the right of each edge faces out.
    rings.forEach((ring, k) => {
      const s0 = starts[k]!;
      for (let i = 0; i < ring.length; i++) {
        const p = s0 + i, q = s0 + ((i + 1) % ring.length);
        idx.push(bottom[p]!, bottom[q]!, top[q]!, bottom[p]!, top[q]!, top[p]!);
      }
    });
  }
  return { positions: new Float32Array(pos), indices: new Uint32Array(idx), origin, ...(noSkyPlane && topM !== undefined && env.capM === null ? { flatTopM: topM } : {}) };
}

/** Gap under each floor's top. Zero since 13 Dec: a 0.2 m gap aliased into fine stripes on a shaded wall at a grazing
 * angle; the design now reads as one clean mass, and its floors are counted in the panel. */
const SLAB_GAP_M = 0;

/**
 * One mesh for a design's floors above ground: per floor a closed prism over its plate, from its bottom to just
 * under its top. Basements (level below 1) are not drawn. Metres from origin, like envelopeMesh.
 */
export function designMesh(floors: { level: number; bottomM: number; topM: number; plate: Ring[][] }[], origin: [number, number]): EnvelopeMesh {
  const pos: number[] = [];
  const idx: number[] = [];
  // Floors with the same plate stacked one on another are drawn as one block: no seam between them to alias.
  const blocks: { bottomM: number; topM: number; plate: Ring[][]; key: string }[] = [];
  for (const f of floors) {
    if (f.level < 1) continue;
    const key = JSON.stringify(f.plate);
    const last = blocks[blocks.length - 1];
    if (last && last.key === key && Math.abs(last.topM - f.bottomM) < 1e-6) last.topM = f.topM;
    else blocks.push({ bottomM: f.bottomM, topM: f.topM, plate: f.plate, key });
  }
  for (const f of blocks) {
    const z0 = f.bottomM, z1 = Math.max(z0, f.topM - SLAB_GAP_M);
    for (const poly of f.plate) {
      const flat: number[] = [];
      const holes: number[] = [];
      const pts: Pt[] = [];
      poly.forEach((ring, k) => { if (k > 0) holes.push(pts.length); for (const p of ring) { flat.push(p[0], p[1]); pts.push(p); } });
      const base = pos.length / 3;
      for (const [x, y] of pts) pos.push(x, y, z0);
      for (const [x, y] of pts) pos.push(x, y, z1);
      const n = pts.length;
      const tri = earcut(flat, holes, 2);
      for (let t = 0; t < tri.length; t += 3) {
        const a = tri[t]!, b = tri[t + 1]!, c = tri[t + 2]!;
        idx.push(base + a, base + c, base + b, base + n + a, base + n + b, base + n + c);
      }
      let start = 0;
      poly.forEach((ring) => {
        for (let k = 0; k < ring.length; k++) {
          const p = base + start + k, q = base + start + ((k + 1) % ring.length);
          idx.push(p, q, q + n, p, q + n, p + n);
        }
        start += ring.length;
      });
    }
  }
  return { positions: new Float32Array(pos), indices: new Uint32Array(idx), origin };
}
