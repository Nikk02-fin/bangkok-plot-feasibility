// Plain sentences for every problem and zone state. Numbers come from the rule table, not from here.
import type { Problem } from '../compute';
import { HIGH_RISE_M, MAX_ROAD_M } from '../engine/assumptions';
import { param } from '../engine/rules';
import { BLOCK_NAME, type ZoneInside } from '../site/zone';

export interface Message { text: string; tone: 'error' | 'action' | 'info' }

export function problemText(p: Problem, ctx: { corners: number; lastValid: boolean }): Message {
  switch (p) {
    case 'self-intersecting':
      return { text: `The outline crosses itself. Drag a corner back so no two edges cross.${ctx.lastValid ? ' The last valid shape is still shown.' : ''}`, tone: 'error' };
    case 'zero-area':
      return { text: `The outline has no area. Move the corners apart.${ctx.lastValid ? ' The last valid shape is still shown.' : ''}`, tone: 'error' };
    case 'too-few-points':
      return ctx.corners === 0
        ? { text: 'No plot yet. Draw one or start from an example.', tone: 'info' }
        : { text: 'A plot needs at least 3 corners.', tone: 'error' };
    case 'no-frontage':
      return { text: 'Click the edge of the plot that faces the road.', tone: 'action' };
    case 'no-road-width':
      return { text: 'Set the width of the road this plot faces.', tone: 'action' };
    case 'bad-road-width':
      return { text: `Road width must be more than 0 and at most ${MAX_ROAD_M} m.`, tone: 'error' };
    case 'frontage-under-12':
      return { text: `The road edge is under ${param('mr33.road10', 'frontageM')} m long, so only a building under ${HIGH_RISE_M} m is allowed.`, tone: 'info' };
  }
}

export function zoneText(z: ZoneInside): string | null {
  if (z === 'all') return null;
  const what = `the traced ${BLOCK_NAME} block. Rules shown as a what-if.`;
  return z === 'none' ? `Outside ${what}` : `Part of this plot is outside ${what}`;
}
