// The plot's own numbers, so the answers can be checked: area, road edge, setback, open space.
import { openSpaceMin } from '../engine/limits';
import { useApp } from '../state/app';
import { formatArea, formatM } from './format';

export function PlotFacts({ testIds = false }: { testIds?: boolean }) {
  const r = useApp((s) => s.result);
  const i = useApp((s) => s.input);
  const c = r.chosen;
  if (r.plotAreaM2 <= 0) return null;
  const engine = { plotAreaM2: r.ratioPlotAreaM2, plannedWidthM: r.plannedWidthM, roadWidthM: i.roadWidthM, frontageM: r.frontageM, type: i.type, withinStation500m: i.withinStation500m, options: i.options };
  const ready = r.envelope !== null && c !== null && !r.lastValid;
  const id = (s: string) => (testIds ? s : undefined);
  return (
    <dl className="facts">
      <div><dt>Plot</dt><dd data-testid={id('fig-plot-area')}>{formatArea(r.plotAreaM2)}</dd></div>
      <div><dt>Road edge</dt><dd>{r.frontageM === null ? 'not set' : formatM(r.frontageM)}</dd></div>
      {ready && c && <div><dt>Setback</dt><dd data-testid={id('fig-setback')}>{formatM(c.setbackRoadM)}{c.setbackNeighbourM !== c.setbackRoadM ? ` road, ${formatM(c.setbackNeighbourM)} sides` : ' all round'}</dd></div>}
      {ready && c && <div><dt>Open space</dt><dd data-testid={id('fig-open-space')}>at least {formatArea(openSpaceMin(engine, c.maxGfaM2).m2)}</dd></div>}
    </dl>
  );
}

/** The verdict sentence: the page's main heading, announced when it changes. */
export function Verdict({ text, className }: { text: string; className: string }) {
  return <h1 className={className} aria-live="polite">{text}</h1>;
}
