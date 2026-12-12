// Edges facing a public canal, river or ditch (MR 55 ข้อ 42): 3 m from water under 10 m wide, 6 m from water
// 10 m or wider. Marked per edge by the user; nothing is marked by default.
import { app, useApp } from '../state/app';

const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

/** Length and the way the edge faces (its outward side), for a counter-clockwise or clockwise outline. */
function describe(ring: [number, number][], k: number): { lengthM: number; faces: string } {
  const a = ring[k]!, b = ring[(k + 1) % ring.length]!;
  const kx = 111320 * Math.cos((a[1] * Math.PI) / 180), ky = 110574;
  const dx = (b[0] - a[0]) * kx, dy = (b[1] - a[1]) * ky;
  let area = 0;
  for (let i = 0; i < ring.length; i++) { const p = ring[i]!, q = ring[(i + 1) % ring.length]!; area += p[0] * q[1] - q[0] * p[1]; }
  const out = area > 0 ? [dy, -dx] : [-dy, dx]; // right of the edge on a counter-clockwise outline
  const bearing = (Math.atan2(out[0]!, out[1]!) * 180) / Math.PI;
  return { lengthM: Math.hypot(dx, dy), faces: DIRS[Math.round(((bearing + 360) % 360) / 45) % 8]! };
}

export function WaterEdges() {
  const ring = useApp((s) => s.input.ringLngLat);
  const frontage = useApp((s) => s.input.frontageEdge);
  const water = useApp((s) => s.input.waterEdges) ?? [];
  if (ring.length < 3) return null;
  const set = (edge: number, v: string) => {
    const rest = water.filter((w) => w.edge !== edge);
    app.getState().setInput({ waterEdges: v === 'none' ? rest : [...rest, { edge, wide: v === 'wide' }].sort((a, b) => a.edge - b.edge) });
  };
  return (
    <details className="water">
      <summary>Edges on a canal or river{water.length ? `: ${water.length} marked` : ''}</summary>
      <ul className="water-list">
        {ring.map((_, k) => {
          if (k === frontage) return null;
          const { lengthM, faces } = describe(ring, k);
          const w = water.find((x) => x.edge === k);
          return (
            <li key={k}>
              <label>Edge facing {faces}, {Math.round(lengthM * 10) / 10} m
                <select value={w ? (w.wide ? 'wide' : 'narrow') : 'none'} onChange={(e) => set(k, e.target.value)}>
                  <option value="none">no water</option>
                  <option value="narrow">water under 10 m wide (3 m back)</option>
                  <option value="wide">water 10 m or wider (6 m back)</option>
                </select>
              </label>
            </li>
          );
        })}
      </ul>
      <p className="field-note">MR 55 ข้อ 42. Only an edge that faces public water; the road edge is never one.</p>
    </details>
  );
}
