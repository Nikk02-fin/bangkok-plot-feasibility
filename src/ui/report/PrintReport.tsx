// "Download report (PDF)": one A4 portrait document, printed with the browser's own print to PDF. No server, no
// email. Every number comes from the same functions as the panel (the Answer model, "why this number", the design
// checklist), so the report and the screen cannot disagree. Hidden on screen; shown only in print media.
import { useMemo } from 'react';
import { checkDesign } from '../../designs/check';
import { SALE_DEFAULTS, SALE_SOURCES } from '../../designs/sale';
import { TOWER_PLATE_SHARE } from '../../designs/generate';
import { derivations } from '../../derive';
import { PARKING_M2_PER_SPACE, ROOFTOP_M } from '../../engine/assumptions';
import { FIXED_RULES } from '../../engine/limits';
import { PRESETS } from '../../site/presets';
import { streetFaced } from '../../site/streets';
import { BLOCK_NAME } from '../../site/zone';
import { useApp, useUi } from '../../state/app';
import { encodeHash } from '../../state/url';
import { groups, hero, verdict, verdictLine, verdictPending } from '../panel/model';
import { KNOWN_LIMITS } from './limits';

const n0 = (x: number) => Math.round(x).toLocaleString('en-US');
const STATUS = { pass: '✓ Pass', fail: '✕ Fail', confirm: '! To confirm' } as const;
const USE = { parking: 'Parking', residential: 'Homes', office: 'Offices', lobby: 'Lobby and homes' } as const;
const levelName = (l: number) => (l < 0 ? `B${-l}` : l === 1 ? 'Ground' : String(l));

export function PrintReport() {
  const report = useUi((s) => s.report);
  const r = useApp((s) => s.result);
  const i = useApp((s) => s.input);
  const presetId = useUi((s) => s.presetId);
  const designId = useUi((s) => s.designId);
  const roadEstimated = useUi((s) => s.roadEstimated);
  const roadAssumed = useUi((s) => s.roadAssumed);
  const plannedTyped = useUi((s) => s.plannedSource === 'typed');
  const content = useMemo(() => {
    if (!report) return null;
    const d = r.designs.find((x) => x.id === designId) ?? r.designs[0] ?? null;
    const why = derivations(r, i);
    const byRule = new Map<string, string>();
    for (const x of Object.values(why)) if (x?.ruleId && !byRule.has(x.ruleId)) byRule.set(x.ruleId, x.formula);
    const checks = d ? checkDesign(d, r, i) : [];
    for (const c of checks) if (!byRule.has(c.rule)) byRule.set(c.rule, `Required ${c.required} · this design ${c.actual}`);
    return { d, checks, byRule, rows: r.rows.filter((x) => x.applies && x.enabled && !FIXED_RULES.includes(x.id)) };
  }, [report, r, i, designId]);
  if (!report || !content) return null;

  const { d, checks, byRule, rows } = content;
  const preset = PRESETS.find((p) => p.id === presetId);
  const street = streetFaced(i.ringLngLat, i.frontageEdge);
  const link = `${location.origin}${location.pathname}${encodeHash(i, 'answer', plannedTyped)}`;
  const v = verdict(r, i) ?? verdictPending(r);
  const line = verdictLine(r, i);
  const sale = i.sale ?? {};
  const date = new Date(report.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <article className="print-report" data-testid="report">
      <header className="report-head">
        <h1>Plot feasibility report</h1>
        <p>{date} · zone ย.10, Bangkok Comprehensive Plan 2556</p>
        <p className="report-link">Share link: {link}</p>
      </header>

      <section>
        <h2>Plot</h2>
        {report.img && <img className="report-map" src={report.img} alt="3D view of the plot and the space the law allows" />}
        <table className="report-facts"><tbody>
          <tr><th>Plot</th><td data-report="plot">{preset ? `${preset.name} (OpenStreetMap outline)` : 'Drawn by the user'}</td></tr>
          <tr><th>Plot area</th><td className="num" data-report="area">{n0(r.plotAreaM2)} m²</td></tr>
          <tr><th>Road frontage</th><td>{r.frontageM === null ? 'not set' : `${(Math.round(r.frontageM * 10) / 10).toLocaleString('en-US')} m`}{street ? `, on ${street}` : ''}</td></tr>
          <tr><th>Road width</th><td>{i.roadWidthM === null ? 'not set' : `${i.roadWidthM} m`}{roadEstimated ? ' (the example\'s estimate)' : roadAssumed ? ' (assumed: not known, the strictest case)' : ' (your input)'}; the legal width is certified per plot by the district office</td></tr>
          <tr><th>Zone</th><td>{r.zone.inside === 'all' ? `ย.10, block ${BLOCK_NAME}` : r.zone.inside === 'none' ? `outside the traced block ${BLOCK_NAME}: rules shown as a what-if` : `partly outside the traced block ${BLOCK_NAME}`}</td></tr>
          <tr><th>Building</th><td>{i.type === 'condo' ? 'Condo' : 'Office'}</td></tr>
        </tbody></table>
      </section>

      <section>
        <h2>Answer</h2>
        <p className="report-verdict" data-report="verdict">{v}</p>
        {line && <p data-report="verdict-line">{line}</p>}
        <table className="report-rows">
          <thead><tr><th>Figure</th><th>Calculation</th><th className="report-num">Value</th></tr></thead>
          <tbody>
            {hero(r, i).map((h) => (
              <tr key={h.id} data-report-row={h.label}><td>{h.label}</td><td>{h.sub}</td><td className="report-num num">{h.value}</td></tr>
            ))}
            {groups(r, i).map((g) => [
              <tr key={g.title} className="report-group"><td colSpan={3}>{g.title}</td></tr>,
              ...g.rows.map((x) => (
                <tr key={x.label} data-report-row={x.label}>
                  <td>{x.label}{x.limit ? ' (limit)' : ''}</td><td>{x.calc}{x.bar ? `; ${x.bar.note}` : ''}</td><td className="report-num num">{x.value}</td>
                </tr>
              )),
            ])}
          </tbody>
        </table>
      </section>

      {d && (
        <section>
          <h2>Design: {d.name}</h2>
          <p>{n0(d.gfaM2)} m² floor area; {d.floors.filter((f) => f.level > 0).length} floors above ground, {d.floors.filter((f) => f.level < 0).length} below; {(Math.round(d.heightM * 10) / 10).toLocaleString('en-US')} m to the roof deck; {n0(d.parking.spaces)} parking spaces {d.parking.placement === 'basement' ? 'below ground' : 'in the podium'}; {n0(d.coverageM2)} m² of ground covered.</p>
          <h3>Checklist</h3>
          <table className="report-rows">
            <thead><tr><th>Status</th><th>Rule</th><th>Required</th><th>This design</th><th>Clause</th></tr></thead>
            <tbody>
              {checks.map((c) => (
                <tr key={c.rule + c.label}><td className="report-status">{STATUS[c.status]}</td><td>{c.label}</td><td>{c.required}</td><td>{c.actual}{c.note ? `. ${c.note}` : ''}</td><td>{c.clause}</td></tr>
              ))}
            </tbody>
          </table>
          <h3>Floor by floor</h3>
          <table className="report-rows">
            <thead><tr><th>Floor</th><th>Use</th><th className="report-num">Area</th></tr></thead>
            <tbody>
              <tr><td>Roof</td><td>Rooftop rooms, {(Math.round(d.rooftopM * 10) / 10).toLocaleString('en-US')} m above the roof deck</td><td className="report-num">not floor area</td></tr>
              {[...d.floors].reverse().map((f) => (
                <tr key={f.index}><td>{levelName(f.level)}</td><td>{USE[f.use]}</td><td className="report-num num">{n0(f.areaM2)} m²</td></tr>
              ))}
              <tr className="report-total"><td colSpan={2}>Floor area</td><td className="report-num num">{n0(d.gfaM2)} m²</td></tr>
            </tbody>
          </table>
        </section>
      )}

      <section>
        <h2>Rules that apply</h2>
        <table className="report-rows">
          <thead><tr><th>Rule</th><th>Allowed</th><th>Clause</th><th>Calculation for this plot</th></tr></thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.id}><td>{x.label}{x.binding ? ' (binding)' : ''}</td><td>{x.value}</td><td>{x.clause}</td><td>{byRule.get(x.id) ?? 'Applies as written'}</td></tr>
            ))}
          </tbody>
        </table>
        {i.options.disabledRules.length > 0 && <p>Switched off by the user: {i.options.disabledRules.join(', ')}.</p>}
      </section>

      <section className="report-keep">
        <h2>Our assumptions</h2>
        <ul>
          <li>Sellable share of floor area: {sale.highRisePct ?? SALE_DEFAULTS.highRisePct} % for a high-rise, {sale.lowRisePct ?? SALE_DEFAULTS.lowRisePct} % for a low-rise (defaults are the low end of the sourced ranges, {SALE_SOURCES.highRisePct.range} and {SALE_SOURCES.lowRisePct.range}).</li>
          <li>Average unit: {sale.avgUnitM2 ?? SALE_DEFAULTS.avgUnitM2} m² ({SALE_SOURCES.avgUnitM2.source}: {SALE_SOURCES.avgUnitM2.range}).</li>
          <li>Floor to floor: {i.options.floorToFloorM} m. Rooftop rooms: {i.rooftopM ?? ROOFTOP_M} m above the roof deck.</li>
          <li>Parking: {PARKING_M2_PER_SPACE} m² per space with its share of driveway.</li>
          <li>Tower floor plate: {Math.round(TOWER_PLATE_SHARE * 100)} % of the plot.</li>
          <li>Neighbour buildings with no recorded height: 9 m.</li>
          {i.landPriceBahtPerSqWah ? <li>Land price: {n0(i.landPriceBahtPerSqWah)} baht per sq wah (your input).</li> : null}
        </ul>
      </section>

      <section className="report-keep">
        <h2>Known limits</h2>
        <ul>{KNOWN_LIMITS.map((k) => <li key={k}>{k}</li>)}</ul>
      </section>
    </article>
  );
}
