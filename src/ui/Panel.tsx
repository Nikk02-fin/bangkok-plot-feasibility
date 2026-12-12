// What the law permits on the plot on screen. Every number comes from compute() (engine and geometry);
// M6 replaces the table with the full RulesPanel, DesignCards and FloorTable.
import type { EngineInput } from '../engine/types';
import { EXTRA_LARGE_M2, HIGH_RISE_M } from '../engine/assumptions';
import { openSpaceMin } from '../engine/limits';
import { PLAN_NAME, rule } from '../engine/rules';
import { heightRange, slabReach } from '../designs/reach';
import { PRESETS } from '../site/presets';
import { useApp, useUi } from '../state/app';
import { formatArea, formatM } from './format';
import { RoadInput } from './Inputs';
import { ConfidenceMark } from './Status';
import { CONFIDENCE } from './tokens';

const KEY_RULES = ['plan.far', 'plan.osr', 'plan.permeable', 'mr33.road10', 'mr33.road18', 'mr33.setback6', 'bma.skyplane', 'bma.open30', 'bma.open10', 'bma.park120', 'bma.park60'];
const TYPE_WORD = { condo: 'Condominium', office: 'Office' } as const;

export function Panel() {
  const r = useApp((s) => s.result);
  const input = useApp((s) => s.input);
  const presetId = useUi((s) => s.presetId);
  const preset = PRESETS.find((p) => p.id === presetId);
  const c = r.chosen;
  const ready = r.envelope !== null && c !== null && !r.lastValid;
  const engine: EngineInput = { plotAreaM2: r.plotAreaM2, roadWidthM: input.roadWidthM, frontageM: r.frontageM, type: input.type, withinStation500m: input.withinStation500m, options: input.options };
  const reach = ready ? slabReach(r, input) : null;
  const range = ready ? heightRange(r) : null;
  const shown = KEY_RULES.map((id) => r.rows.find((row) => row.id === id && row.applies && row.enabled)).filter((row) => row !== undefined);
  const binding = c ? r.rows.find((row) => row.id === c.gfaBinding) : undefined;

  let waiting = '';
  if (r.problems.some((p) => p === 'self-intersecting' || p === 'zero-area' || p === 'too-few-points')) waiting = 'The numbers appear once the outline is a valid shape.';
  else if (r.frontageM === null) waiting = 'Click the edge of the plot that faces the road to see what is allowed.';
  else if (input.roadWidthM === null || r.problems.includes('bad-road-width')) waiting = 'Set the road width to see what is allowed.';
  else if (c && !c.allowed) waiting = `This class is not allowed here: ${r.rows.find((row) => row.id === c.blockedBy)?.label ?? c.blockedBy}.`;

  return (
    <aside className="panel" aria-label="What the law permits">
      <p className="kicker">Permitted on this plot</p>
      <h2 className="panel-title">{r.plotAreaM2 > 0 ? <>Zone ย.10, plot <span data-testid="fig-plot-area">{formatArea(r.plotAreaM2)}</span></> : 'Zone ย.10'}</h2>
      <p className="panel-sub">
        {preset ? `${preset.name}. ` : ''}{TYPE_WORD[input.type]}. What the law permits before any design.
        {preset && <> Outline: <a href={preset.osm} target="_blank" rel="noreferrer">OpenStreetMap</a>.</>}
      </p>
      <RoadInput />
      {ready && c ? (
        <>
          <p className="class-line">
            {c.sizeClass === 'high' ? 'High-rise or extra-large building allowed' : `Low-rise only: under ${HIGH_RISE_M} m and under ${EXTRA_LARGE_M2.toLocaleString('en-US')} m²`}
            {input.chosenClass === 'auto' ? ', the class with the most floor area' : ''}.
          </p>
          <div className="stats">
            <div className="stat">
              <span className="stat-label">Floor area</span>
              <span className="stat-value" data-testid="fig-floor-area">{formatArea(c.maxGfaM2)}</span>
              <span className="stat-note">{c.gfaBinding === 'plan.far' ? `FAR ${rule('plan.far').value} : 1` : `set by ${binding?.label ?? c.gfaBinding}`}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Height at full floor area</span>
              <span className="stat-value" data-testid="fig-height">{reach ? <>{formatM(reach.heightM)} · {reach.floors} floors</> : 'none'}</span>
              {range && (
                <span className="stat-note">
                  {reach?.limitedBy === 'height' ? 'height runs out first; ' : ''}
                  {c.heightCapM !== null ? `under ${c.heightCapM} m (class limit)` : `sky plane allows ${formatM(range.frontM)} at the street to ${formatM(range.backM)} at the back`}
                </span>
              )}
            </div>
            <div className="stat">
              <span className="stat-label">Setback</span>
              <span className="stat-value" data-testid="fig-setback">{formatM(c.setbackRoadM)}</span>
              <span className="stat-note">{c.setbackRoadM === c.setbackNeighbourM ? 'all edges' : `road edge, ${formatM(c.setbackNeighbourM)} the others`}</span>
            </div>
            <div className="stat">
              <span className="stat-label">Open space</span>
              <span className="stat-value" data-testid="fig-open-space">{formatArea(openSpaceMin(engine, c.maxGfaM2).m2)}</span>
              <span className="stat-note">at least, half of what is left open planted</span>
            </div>
          </div>
        </>
      ) : (
        <p className="waiting">{waiting || 'Nothing to show yet.'}</p>
      )}
      <table className="rules">
        <thead><tr><th>Parameter</th><th>Permitted</th><th>Clause</th></tr></thead>
        <tbody>
          {shown.map((row) => (
            <tr key={row.id} className={row.binding ? 'is-binding' : undefined}>
              <td><ConfidenceMark level={row.confidence} />{row.label}</td>
              <td>{row.value}{row.binding && <span className="tag">binding</span>}</td>
              <td className="clause">{row.clause}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="legend"><span><ConfidenceMark level="high" />{CONFIDENCE.high.word}</span><span><ConfidenceMark level="medium" />{CONFIDENCE.medium.word}</span></p>
      <p className="fineprint">{PLAN_NAME} Zone block traced by us, approximate.</p>
    </aside>
  );
}
