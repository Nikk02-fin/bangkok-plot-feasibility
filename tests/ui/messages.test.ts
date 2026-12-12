// Every problem and zone state has a plain sentence; none shows a code, NaN or undefined.
import { describe, expect, it } from 'vitest';
import type { Problem } from '../../src/compute';
import { problemText, zoneText } from '../../src/ui/messages';

const ALL: Problem[] = ['self-intersecting', 'too-few-points', 'zero-area', 'no-road-width', 'bad-road-width', 'no-frontage', 'frontage-under-12'];

describe('messages', () => {
  it('each problem reads as a sentence', () => {
    for (const p of ALL) {
      const m = problemText(p, { corners: 4, lastValid: false });
      expect(m.text).toMatch(/^[A-Z].*\.$/);
      expect(m.text).not.toMatch(/NaN|undefined|null|-/);
    }
  });
  it('a crossed outline says so, and says when the last valid shape is still on screen', () => {
    expect(problemText('self-intersecting', { corners: 4, lastValid: false }).text).toBe('The outline crosses itself. Drag a corner back so no two edges cross.');
    expect(problemText('self-intersecting', { corners: 4, lastValid: true }).text).toContain('The last valid shape is still shown.');
  });
  it('no plot at all is an invitation, not an error', () => {
    expect(problemText('too-few-points', { corners: 0, lastValid: false })).toEqual({ text: 'No plot yet. Draw one or start from an example.', tone: 'info' });
  });
  it('the frontage rule quotes its numbers from the rule table', () => {
    expect(problemText('frontage-under-12', { corners: 4, lastValid: false }).text).toBe('The road edge is under 12 m long, so only a building under 23 m is allowed.');
  });
  it('zone banners', () => {
    expect(zoneText('all')).toBeNull();
    expect(zoneText('none')).toBe('Outside the traced ย.10-4 block. Rules shown as a what-if.');
    expect(zoneText('part')).toBe('Part of this plot is outside the traced ย.10-4 block. Rules shown as a what-if.');
  });
});
