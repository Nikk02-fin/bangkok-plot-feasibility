// On-screen 3D navigation (candidate's call, 13 Dec): the steps match MapLibre's own keyboard handler (Shift + arrows
// turn 15° and tilt 10°), so a button and a key do the same thing. Pure: no map, no DOM.

export const ROTATE_STEP_DEG = 15;
export const TILT_STEP_DEG = 10;
export const PITCH_MIN = 0;
export const PITCH_MAX = 75;
export const ZOOM_STEP = 1;
/** Reset view: the plot framed as on first load. */
export const RESET_PITCH = 60;
export const RESET_BEARING = -28;
/** Hold a rotate or tilt button: the first repeat after this long, then one step every HOLD_EVERY_MS. */
export const HOLD_DELAY_MS = 400;
export const HOLD_EVERY_MS = 150;
/** localStorage key: set once the hint is dismissed, or once the user has rotated or tilted. */
export const HINT_KEY = 'pf.navHint.v1';

/** Bearing in (-180, 180], as MapLibre reports it. */
export function wrapBearing(b: number): number {
  const w = ((((b + 180) % 360) + 360) % 360) - 180;
  return w === -180 ? 180 : w;
}

export const nextBearing = (b: number, dir: 1 | -1) => wrapBearing(b + dir * ROTATE_STEP_DEG);
export const nextPitch = (p: number, dir: 1 | -1) => Math.min(PITCH_MAX, Math.max(PITCH_MIN, p + dir * TILT_STEP_DEG));

export type Platform = 'mac' | 'touch' | 'other';

/** Touch first (a coarse pointer, an iPad included), then Mac, then everything else. */
export function platformOf(nav: { platform?: string; maxTouchPoints?: number }, coarsePointer: boolean): Platform {
  if (coarsePointer && (nav.maxTouchPoints ?? 0) > 0) return 'touch';
  return /mac/i.test(nav.platform ?? '') ? 'mac' : 'other';
}

const HINT_GESTURE: Record<Platform, string> = {
  mac: 'hold Control and drag on the trackpad',
  other: 'hold Ctrl and drag, or drag with the right mouse button',
  touch: 'twist two fingers to rotate and drag two fingers up or down to tilt',
};

export const hintFor = (p: Platform) => `Rotate and tilt: use the controls, or ${HINT_GESTURE[p]}.`;

export interface Gesture { action: string; how: string[] }

/** Every way to move the camera, for the "?" list. Keys work once the map has focus (click it or Tab to it). */
export function GESTURES(p: Platform): Gesture[] {
  const turn = p === 'mac' ? 'Control + drag' : p === 'touch' ? 'twist two fingers' : 'right mouse button drag, or Ctrl + drag';
  const tilt = p === 'mac' ? 'Control + drag up or down' : p === 'touch' ? 'drag two fingers up or down' : 'right mouse button drag up or down, or Ctrl + drag up or down';
  return [
    { action: 'Move', how: [p === 'touch' ? 'drag with one finger' : 'drag', 'Arrow keys'] },
    { action: 'Zoom', how: [p === 'touch' ? 'pinch' : p === 'mac' ? 'pinch or two-finger scroll' : 'scroll wheel', 'double-click to zoom in, Shift + double-click to zoom out', '+ and - keys', 'the + and - buttons'] },
    { action: 'Rotate', how: [`${turn} left or right`, 'Shift + Left and Right Arrow', `the rotate buttons, ${ROTATE_STEP_DEG}° a click (hold to keep turning)`] },
    { action: 'Tilt', how: [tilt, 'Shift + Up and Down Arrow', `the tilt buttons, ${TILT_STEP_DEG}° a click, ${PITCH_MIN} to ${PITCH_MAX}°`] },
    { action: 'Face north', how: ['click the compass'] },
    { action: 'Reset view', how: [`frames your plot again, tilted ${RESET_PITCH}°`] },
  ];
}
