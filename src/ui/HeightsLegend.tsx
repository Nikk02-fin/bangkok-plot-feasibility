// Where the neighbours' heights come from, measured for the block (scripts/build_heights.mjs), and the
// switch for 3D-GloBFP's modelled heights with the error we measured here next to the published one.
import summary from '../../data/site/heights-summary.json';
import { ui, useUi } from '../state/app';

const pct = (n: number, of: number) => `${Math.round((100 * n) / of)} %`;

export function HeightsLegend() {
  const on = useUi((s) => s.modelledHeights);
  const b = summary.coverage.block;
  const m = summary.coverage_with_model_switch_on.block;
  const err = summary.rules_measured[summary.model_rule_on_switch as 'cover50'].vs_tag.all;
  const [lo, hi] = summary.source.published_rmse_m;
  return (
    <details className="legend-chip">
      <summary>Neighbour heights: {on ? `${pct(m.modelled, m.total)} modelled, ${pct(b.tag + b.levels, b.total)} measured` : `${pct(b.estimate, b.total)} assumed 9 m, ${pct(b.tag + b.levels, b.total)} measured`}</summary>
      <label className="switch">
        <input type="checkbox" checked={on} onChange={(e) => ui.setState({ modelledHeights: e.target.checked })} />
        <span>Modelled heights (3D-GloBFP)</span>
      </label>
      <p className="legend-note">Modelled from satellite data, not measured: off by {err.rmse_m} m (RMSE) against {err.n} buildings here with a known height; published {lo} to {hi} m. <a href={summary.source.url} target="_blank" rel="noreferrer">Source, CC BY 4.0</a></p>
    </details>
  );
}
