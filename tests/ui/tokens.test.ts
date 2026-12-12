import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ACCENT, CONFIDENCE, STATUS } from '../../src/ui/tokens';

function hsl(hex: string): { h: number; s: number } {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b); const min = Math.min(r, g, b); const d = max - min; const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s };
}
const hueGap = (a: string, b: string) => { const d = Math.abs(hsl(a).h - hsl(b).h); return Math.min(d, 360 - d); };
const css = readFileSync(new URL('../../src/ui/tokens.css', import.meta.url), 'utf8');

describe('status is never the accent and never colour alone', () => {
  it.each(Object.entries(STATUS))('%s sits at least 60 degrees of hue from the teal accent, with a glyph and a word', (_k, s) => {
    expect(hueGap(s.colour, ACCENT)).toBeGreaterThanOrEqual(60);
    expect(s.glyph.length).toBeGreaterThan(0);
    expect(s.word.length).toBeGreaterThan(0);
  });
  it('confidence marks differ from the accent by hue or are neutral, and by shape from each other', () => {
    expect(hsl(CONFIDENCE.high.colour).s).toBeLessThan(0.35);
    expect(hueGap(CONFIDENCE.medium.colour, ACCENT)).toBeGreaterThanOrEqual(60);
    expect(CONFIDENCE.high.shape).not.toBe(CONFIDENCE.medium.shape);
  });
  it('tokens.css mirrors tokens.ts', () => {
    expect(css).toContain(`--accent: ${ACCENT}`);
    for (const k of ['pass', 'fail', 'caution'] as const) expect(css).toContain(`--${k}: ${STATUS[k].colour}`);
    expect(css).toContain(`--conf-high: ${CONFIDENCE.high.colour}`);
    expect(css).toContain(`--conf-medium: ${CONFIDENCE.medium.colour}`);
  });
});
