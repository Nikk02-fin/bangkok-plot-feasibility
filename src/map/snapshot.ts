// A picture of the 3D view for the printed report. The map's drawing buffer is only readable during the frame it
// was drawn in (MapLibre does not preserve it), so the capture happens in the next 'render' event. A capture that
// comes back blank or times out gives null: the report then prints without a picture, never an empty box.
import type { Map as MapLibreMap } from 'maplibre-gl';

let current: MapLibreMap | null = null;

export function registerMap(map: MapLibreMap | null) {
  current = map;
}

/** True when the image has almost no variety: a cleared or failed buffer. */
function blank(canvas: HTMLCanvasElement): boolean {
  const probe = document.createElement('canvas');
  probe.width = 24; probe.height = 24;
  const ctx = probe.getContext('2d');
  if (!ctx) return true;
  ctx.drawImage(canvas, 0, 0, 24, 24);
  const px = ctx.getImageData(0, 0, 24, 24).data;
  const seen = new Set<number>();
  for (let k = 0; k < px.length; k += 4) {
    if (px[k + 3]! < 8) continue; // transparent
    seen.add(((px[k]! >> 3) << 10) | ((px[k + 1]! >> 3) << 5) | (px[k + 2]! >> 3));
  }
  return seen.size < 6;
}

export function snapshot(timeoutMs = 1500): Promise<string | null> {
  const map = current;
  if (!map) return Promise.resolve(null);
  return new Promise((resolve) => {
    let done = false;
    const finish = (v: string | null) => { if (!done) { done = true; resolve(v); } };
    map.once('render', () => {
      try {
        const c = map.getCanvas();
        finish(blank(c) ? null : c.toDataURL('image/png'));
      } catch {
        finish(null);
      }
    });
    map.triggerRepaint();
    setTimeout(() => finish(null), timeoutMs);
  });
}
