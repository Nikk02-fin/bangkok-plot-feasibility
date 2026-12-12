// On-screen 3D navigation: steps, end stops, and the hint's wording per device (candidate's call, 13 Dec).
import { describe, expect, it } from 'vitest';
import {
  GESTURES, HINT_KEY, PITCH_MAX, PITCH_MIN, RESET_BEARING, RESET_PITCH, ROTATE_STEP_DEG, TILT_STEP_DEG, ZOOM_STEP,
  hintFor, nextBearing, nextPitch, platformOf, wrapBearing,
} from '../../src/map/nav';

describe('steps and end stops', () => {
  it('the steps the candidate set: 15° rotate, 10° tilt, 0 to 75°, reset at pitch 60', () => {
    expect([ROTATE_STEP_DEG, TILT_STEP_DEG, PITCH_MIN, PITCH_MAX, RESET_PITCH, ZOOM_STEP]).toEqual([15, 10, 0, 75, 60, 1]);
    expect(RESET_BEARING).toBe(-28);
  });
  it('rotate moves 15° each way and wraps to (-180, 180]', () => {
    expect(nextBearing(-28, 1)).toBe(-13);
    expect(nextBearing(-28, -1)).toBe(-43);
    expect(nextBearing(175, 1)).toBe(-170);
    expect(nextBearing(-170, -1)).toBe(175);
    expect(wrapBearing(540)).toBe(180);
    expect(wrapBearing(-180)).toBe(180);
  });
  it('tilt moves 10° and stops at 0 and 75', () => {
    expect(nextPitch(60, 1)).toBe(70);
    expect(nextPitch(70, 1)).toBe(75);
    expect(nextPitch(75, 1)).toBe(75);
    expect(nextPitch(5, -1)).toBe(0);
    expect(nextPitch(0, -1)).toBe(0);
  });
});

describe('the first-visit hint', () => {
  it('names the gesture each device has', () => {
    expect(hintFor('mac')).toBe('Rotate and tilt: use the controls, or hold Control and drag on the trackpad.');
    expect(hintFor('other')).toBe('Rotate and tilt: use the controls, or hold Ctrl and drag, or drag with the right mouse button.');
    expect(hintFor('touch')).toBe('Rotate and tilt: use the controls, or twist two fingers to rotate and drag two fingers up or down to tilt.');
  });
  it('tells Mac, touch and the rest apart', () => {
    expect(platformOf({ platform: 'MacIntel', maxTouchPoints: 0 }, false)).toBe('mac');
    expect(platformOf({ platform: 'Win32', maxTouchPoints: 0 }, false)).toBe('other');
    expect(platformOf({ platform: 'Linux x86_64', maxTouchPoints: 0 }, false)).toBe('other');
    expect(platformOf({ platform: 'iPhone', maxTouchPoints: 5 }, true)).toBe('touch');
    expect(platformOf({ platform: 'MacIntel', maxTouchPoints: 5 }, true)).toBe('touch'); // an iPad asks for the desktop site
  });
  it('is remembered under one versioned key', () => {
    expect(HINT_KEY).toBe('pf.navHint.v1');
  });
});

describe('the gesture list behind "?"', () => {
  it('covers every way to move, zoom, rotate and tilt, keyboard included', () => {
    const all = (p: 'mac' | 'other' | 'touch') => GESTURES(p).map((g) => `${g.action}: ${g.how.join('; ')}`).join('\n');
    for (const p of ['mac', 'other', 'touch'] as const) {
      const text = all(p);
      for (const action of ['Move', 'Zoom', 'Rotate', 'Tilt', 'Face north', 'Reset view']) expect(text).toContain(`${action}:`);
      for (const key of ['Arrow keys', 'Shift + Left and Right Arrow', 'Shift + Up and Down Arrow', '+ and - keys']) expect(text).toContain(key);
    }
    expect(all('mac')).toContain('Control + drag');
    expect(all('other')).toContain('right mouse button');
    expect(all('touch')).toContain('two fingers');
  });
});
