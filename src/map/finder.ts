// Never lose the plot: below zoom 15, or with no corner of the plot on screen, offer "Back to my plot";
// below zoom 14 the plot is drawn as a pin. Labels the app adds on the 3D start at zoom 15.
export const BACK_BELOW_ZOOM = 15;
export const PIN_BELOW_ZOOM = 14;
export const LABEL_MIN_ZOOM = 15;

export function needsBack(zoom: number, cornersOnScreen: number): boolean {
  return zoom < BACK_BELOW_ZOOM || cornersOnScreen === 0;
}

/** Where the pin goes: the mean of the plot's corners (inside any plot a user would draw at this scale). */
export function pinAt(ring: [number, number][]): [number, number] | null {
  if (ring.length === 0) return null;
  const n = ring.length;
  return [ring.reduce((s, p) => s + p[0], 0) / n, ring.reduce((s, p) => s + p[1], 0) / n];
}
