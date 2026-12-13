// The plot's own numbers, so the answers can be checked: area, road edge, setback, open space. They follow the
// lead design's class (the verdict's), and each opens "why this number".
import { useEffect, useState, type ReactNode } from 'react';
import { answers } from '../designs/answers';
import { openSpaceMin } from '../engine/limits';
import { useApp } from '../state/app';
import { formatArea, formatM } from './format';
import { Fig } from './Why';
import type { FigureId } from '../derive';

export function PlotFacts({ testIds = false }: { testIds?: boolean }) {
  const r = useApp((s) => s.result);
  const i = useApp((s) => s.input);
  if (r.plotAreaM2 <= 0) return null;
  const a = answers(r, i);
  const lead = a?.lead ?? null;
  const c = lead ? r.limits[lead.sizeClass === 'low' ? 0 : 1] : r.chosen;
  const ready = r.envelope !== null && c !== null && !r.lastValid;
  const id = (s: string) => (testIds ? s : undefined);
  // A figure opens its popover once there is a design to explain it.
  const fig = (f: FigureId, text: ReactNode) => (a ? <Fig id={f}>{text}</Fig> : text);
  return (
    <dl className="facts">
      <div><dt>Plot</dt><dd data-testid={id('fig-plot-area')}>{fig('plot', formatArea(r.plotAreaM2))}</dd></div>
      <div><dt>Road edge</dt><dd>{r.frontageM === null ? 'not set' : fig('frontage', formatM(r.frontageM))}</dd></div>
      {ready && c && <div><dt>Setback</dt><dd data-testid={id('fig-setback')}>{fig('setback', `${formatM(c.setbackRoadM)}${c.setbackNeighbourM !== c.setbackRoadM ? ` road, ${formatM(c.setbackNeighbourM)} sides` : ' all round'}`)}</dd></div>}
      {ready && c && <div><dt>Open space</dt><dd data-testid={id('fig-open-space')}>at least {fig('open', formatArea(openSpaceMin(r.engine, lead ? lead.gfaM2 : c.maxGfaM2).m2))}</dd></div>}
    </dl>
  );
}

/**
 * The verdict sentence: the page's main heading. A screen reader hears it once it has held still for a second,
 * not on every frame of a corner drag.
 */
export function Verdict({ text, className }: { text: string; className: string }) {
  const [said, setSaid] = useState(text);
  useEffect(() => {
    const t = setTimeout(() => setSaid(text), 1000);
    return () => clearTimeout(t);
  }, [text]);
  return (
    <>
      <h1 className={className}>{text}</h1>
      <p className="sr-only" aria-live="polite" data-testid="verdict-live">{said}</p>
    </>
  );
}
