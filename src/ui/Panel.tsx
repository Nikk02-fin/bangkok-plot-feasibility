// Direction spike for the side panel: what the law permits on the worked-example plot.
// Every number comes from the engine; M6 replaces this with RulesPanel, DesignCards and FloorTable.
import { DEFAULT_OPTIONS } from '../engine/assumptions';
import { autoClass, classLimits, openSpaceMin, ruleRows, skyPlaneHeightM } from '../engine/limits';
import { rule } from '../engine/rules';
import type { EngineInput } from '../engine/types';
import { slabReach } from '../map/wedge';
import { ConfidenceMark } from './Status';
import { CONFIDENCE } from './tokens';

const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 });

export function Panel({ widthM, depthM, roadWidthM }: { widthM: number; depthM: number; roadWidthM: number }) {
  const i: EngineInput = { plotAreaM2: widthM * depthM, roadWidthM, frontageM: widthM, type: 'condo', withinStation500m: false, options: DEFAULT_OPTIONS };
  const c = autoClass(classLimits(i));
  const front = skyPlaneHeightM(c.setbackRoadM, roadWidthM);
  const back = Math.min(skyPlaneHeightM(depthM - c.setbackNeighbourM, roadWidthM), c.heightCapM ?? Infinity);
  const os = openSpaceMin(i, c.maxGfaM2);
  const reach = slabReach(roadWidthM);
  const rows = ruleRows(i).filter((r) => r.applies && r.enabled && !['bma.highrise', 'bma.xl'].includes(r.id));
  const keyIds = ['plan.far', 'plan.osr', 'plan.permeable', 'mr33.road10', 'mr33.road18', 'mr33.setback6', 'bma.skyplane', 'bma.open30', 'bma.park120'];
  const shown = keyIds.map((id) => rows.find((r) => r.id === id)).filter((r) => r !== undefined);
  return (
    <aside className="panel" aria-label="What the law permits">
      <p className="kicker">Permitted on this plot</p>
      <h2 className="panel-title">Zone ย.10, plot {fmt(i.plotAreaM2)} m²</h2>
      <p className="panel-sub">Condominium on a {roadWidthM} m road. What the law permits before any design.</p>
      <div className="stats">
        <div className="stat"><span className="stat-label">Floor area</span><span className="stat-value">{fmt(c.maxGfaM2)} m²</span><span className="stat-note">FAR {rule('plan.far').value} : 1</span></div>
        <div className="stat">
          <span className="stat-label">Height at full floor area</span>
          <span className="stat-value">{fmt(reach.heightM)} m · {reach.floors} floors</span>
          <span className="stat-note">
            {reach.heightM > front ? `top floors step back from the street to stay under the sky plane` : 'widest floors'}; sky plane allows {fmt(front)} m at the street to {fmt(back)} m at the back
          </span>
        </div>
        <div className="stat"><span className="stat-label">Setback</span><span className="stat-value">{fmt(c.setbackRoadM)} m</span><span className="stat-note">{c.setbackRoadM === c.setbackNeighbourM ? 'all edges' : `road, ${fmt(c.setbackNeighbourM)} m others`}</span></div>
        <div className="stat"><span className="stat-label">Open space</span><span className="stat-value">{fmt(os.m2)} m²</span><span className="stat-note">at least, half of it planted</span></div>
      </div>
      <table className="rules">
        <thead><tr><th>Parameter</th><th>Permitted</th><th>Clause</th></tr></thead>
        <tbody>
          {shown.map((r) => (
            <tr key={r.id} className={r.binding ? 'is-binding' : undefined}>
              <td><ConfidenceMark level={r.confidence} />{r.label}</td>
              <td>{r.value}{r.binding && <span className="tag">binding</span>}</td>
              <td className="clause">{r.clause}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="legend"><span><ConfidenceMark level="high" />{CONFIDENCE.high.word}</span><span><ConfidenceMark level="medium" />{CONFIDENCE.medium.word}</span></p>
      <p className="fineprint">Bangkok Comprehensive Plan B.E. 2556; the 4th revision is a draft. Zone block traced, approximate. Neighbour heights: 9 in 10 are estimates, drawn lighter.</p>
    </aside>
  );
}
