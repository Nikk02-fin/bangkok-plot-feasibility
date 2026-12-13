// Where the neighbours' heights come from, counted over every building drawn (scripts/build_heights.mjs, the site
// file's 4,838), and the switch for 3D-GloBFP's modelled heights with the error we measured here next to the
// published one. The city's own building survey is not used: Thai networks only, no licence (decisions.md).
import summary from '../../data/site/heights-summary.json';
import { ui, useUi } from '../state/app';

const pct = (n: number, of: number) => `${Math.round((100 * n) / of)} %`;

export function HeightsLegend() {
  const on = useUi((s) => s.modelledHeights);
  const b = summary.coverage.site;
  const m = summary.coverage_with_model_switch_on.site;
  const n = (x: number) => x.toLocaleString('en-US');
  const err = summary.rules_measured[summary.model_rule_on_switch as 'cover50'].vs_tag.all;
  const [lo, hi] = summary.source.published_rmse_m;
  return (
    <details className="legend-chip">
      <summary>Neighbour heights: {on ? `${pct(m.modelled, m.total)} modelled, ${pct(b.tag + b.levels, b.total)} measured` : `${pct(b.estimate, b.total)} assumed 9 m, ${pct(b.tag + b.levels, b.total)} measured`}</summary>
      <p className="legend-note">{n(b.estimate)} of {n(b.total)} buildings drawn: 9 m assumed. {n(b.levels)} from OSM storeys, {n(b.tag)} from an OSM height. The city&apos;s building survey is reachable from Thai networks only and has no licence: not used.</p>
      <label className="switch">
        <input type="checkbox" checked={on} onChange={(e) => ui.setState({ modelledHeights: e.target.checked })} />
        <span>Modelled heights (3D-GloBFP)</span>
      </label>
      <p className="legend-note">Modelled from satellite data, not measured: off by {err.rmse_m} m (RMSE) against {err.n} buildings here with a known height; published {lo} to {hi} m. <a href={summary.source.url} target="_blank" rel="noreferrer">Source, CC BY 4.0</a></p>
    </details>
  );
}
