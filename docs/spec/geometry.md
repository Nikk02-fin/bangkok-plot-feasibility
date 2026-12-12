# Geometry spec (M3)

What the geometry layer computes, in words, with units and conventions. This file is complete on its own: nothing here needs the source code. It holds no expected numbers.

Legal basis for the distances and heights: `docs/research/rules.md` sections 2 to 4 (setbacks per edge, the class cap, the sky plane).

## 1. Units and conventions

- Lengths in metres, areas in square metres, heights in metres above ground.
- Plane coordinates: `x` east, `y` north, in metres from a local origin. Plot scale only, so the ground is treated as flat.
- A **ring** is a list of points `[x, y]`, not closed (the first point is not repeated at the end). Edge `i` runs from point `i` to point `i + 1`, and the last edge runs from the last point back to point 0. A ring of `n` points has `n` edges, numbered `0` to `n - 1`.
- A ring is **counter-clockwise** (positive signed area). Walking along any edge of a counter-clockwise ring, the plot is on the left.
- A **multipolygon** is a list of polygons; each polygon is a list of rings, the first its outer boundary (counter-clockwise), any others holes (clockwise). An empty list means "no area".
- The **frontage edge** is the one edge of the plot that faces the public road. Its index is given with the plot. The road's right-of-way width `W` (boundary to boundary) is given with it.
- The **frontage line** is the straight line through the frontage edge, extended without end in both directions. It is the road boundary.
- `d(p)` is the **signed perpendicular distance** from point `p` to the frontage line, positive on the plot's side (the left of the frontage edge). A point on the frontage line has `d = 0`.

## 2. Definitions

### 2.1 Normalising a ring

Before any other step, a drawn ring is normalised:

1. A closing point equal to the first point is dropped. Consecutive equal points are merged into one.
2. Fewer than 3 points left: error `too-few-points`.
3. All points on one straight line: error `zero-area`.
4. Any two edges that are not neighbours share a point, or two neighbouring edges overlap along a length (the ring folds back on itself): error `self-intersecting`. A bow-tie is self-intersecting even though its signed area can be zero.
5. Absolute area under 1e-9 m² after that: error `zero-area`.
6. A clockwise ring is reversed. Reversing a ring of `n` points turns input edge `i` into edge `(n - 2 - i) mod n` of the result.

The result is a simple, counter-clockwise ring.

### 2.2 Inset (allowed ground)

Given a plot ring and one distance per edge, `dist[i] >= 0` for edge `i`:

> The inset is the set of points inside the plot whose straight-line (Euclidean) distance to edge `i`, taken as a segment, is at least `dist[i]`, for every edge `i`.

Distance to a segment is the distance to its nearest point, which may be an end point. So near a concave (reflex) corner the inset boundary is a circular arc around the corner, not a sharp mitred corner. The inset may be empty, may have several separate pieces, and is never larger than the plot.

### 2.3 Envelope (the allowed space in 3D)

An envelope is built from a normalised plot, its frontage edge, `W`, and the limits of one size class:

- **Footprint** = the inset with `dist[frontage edge] = road setback` and `dist[every other edge] = neighbour setback`.
- **Sky plane:** height at a point `p` is at most `2 × (d(p) + W)`, the horizontal distance to the far side of the road, doubled (rules.md section 4).
- **Class cap** `cap`: for the low class (a road under 10 m, rules.md section 2), the building stays under 23 m, measured from the ground to the roof-deck floor. For the high class there is no cap (`null`).
- **Height at a point** `heightAt(p) = min(2 × (d(p) + W), cap)`, or the sky plane alone when `cap` is `null`. It is defined for any point; it is the height limit wherever `p` lies in the footprint.

The envelope does not look at whether the class is allowed at all; the caller decides that.

### 2.4 Floor plate

A floor whose top is at height `t` is legal where its top stays under the envelope:

- If `cap` is not `null` and `t >= cap`: the plate is empty (the cap is exclusive).
- Otherwise: the plate is the part of the footprint where `2 × (d + W) >= t`, that is, where `d >= t / 2 - W`. The sky plane bound is inclusive.

So `plate(t)` is the footprint cut by a line parallel to the frontage line, keeping the side away from the road.

### 2.5 Area

The area of a multipolygon is the sum over its polygons of the outer ring's area minus the areas of its holes.

### 2.6 Envelope mesh

A closed triangle mesh of the envelope, in metres from a given origin (`x` east, `y` north, `z` up): the floor at `z = 0` over the footprint, a roof at `z = heightAt(x, y)`, and vertical walls along every boundary of the footprint from `z = 0` up to the roof. Where the sky plane meets the cap, the roof has a crease along the line `d = cap / 2 - W`; on each side of it the roof is flat.

## 3. Signatures

TypeScript, as the code exports them. Coordinates and units as in section 1.

```ts
export type SizeClass = 'low' | 'high';      // low: under 23 m and under 10,000 m2. high: high-rise or extra-large
export type Pt = [number, number];            // metres, x east, y north
export type Ring = Pt[];                      // counter-clockwise, not closed
export type MultiPoly = Ring[][];             // polygons, each [outer, ...holes]

// Engine output the envelope consumes (other fields omitted: they do not affect geometry)
export interface ClassLimits {
  sizeClass: SizeClass;
  heightCapM: number | null;                  // 23 means "under 23 m to the roof-deck floor"; null: no cap
  setbackRoadM: number;                       // distance for the frontage edge
  setbackNeighbourM: number;                  // distance for every other edge
}

// Lng/lat ring to local metres around its first point (flat ground at plot scale)
export function toLocal(lngLat: [number, number][]): { ring: Ring; origin: [number, number] };

// Section 2.1
export function normalise(ring: Ring): { ring: Ring } | { error: 'self-intersecting' | 'too-few-points' | 'zero-area' };

// Section 2.2: points of the plot at least distM[i] from edge i. ring must be normalised; distM.length === ring.length
export function insetPerEdge(ring: Ring, distM: number[]): MultiPoly;

// Section 2.5
export function areaM2(mp: MultiPoly): number;

export interface PlotGeom { ring: Ring; frontageEdge: number; roadWidthM: number }
export interface Envelope {
  sizeClass: SizeClass;
  footprint: MultiPoly;                       // section 2.3
  capM: number | null;
  heightAtM(p: Pt): number;                   // section 2.3: min(sky plane, cap), d measured from the frontage line
}

// Section 2.3
export function buildEnvelope(plot: PlotGeom, limits: ClassLimits): Envelope;

// Section 2.4: footprint where a floor with its top at topM is legal
export function plateAt(env: Envelope, topM: number): MultiPoly;

// Section 2.6. EnvelopeMesh: { positions: Float32Array (x, y, z triples); indices: Uint32Array (triangles); origin: [lng, lat] }
export function envelopeMesh(env: Envelope, origin: [number, number]): EnvelopeMesh;
```

## 4. How a test fixture maps onto these functions

A fixture gives `ring_m`, `frontage_edge`, `road_width_m` and `dist_m` (one distance per edge).

- `inset_area_m2` = `areaM2(insetPerEdge(ring_m, dist_m))`.
- The envelope for `plate_area_m2_at` and `height_at` uses `ring_m`, `frontage_edge`, `road_width_m`, with footprint distances `dist_m`. Its class follows the road: `road_width_m` under 10 is the low class with a 23 m cap; 10 or more is the high class with no cap.
- `plate_area_m2_at["<t>"]` = `areaM2(plateAt(env, t))`.
- `height_at[k].m` = `env.heightAtM(height_at[k].p)`, for a point inside the footprint.
- `ring_m` is given counter-clockwise. Areas match to 0.1 m²; heights to 1e-6 m.
