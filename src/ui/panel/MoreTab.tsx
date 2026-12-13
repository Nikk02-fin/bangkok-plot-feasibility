// The More tab (M7.1): every option that moves the answer and is off by default. Planned road width, canal edges,
// a station within 500 m, the rainwater bonus, the parking what-if, our sale assumptions, the land price, and any
// rule switched off.
// Plain labels; each option names its source or says it is our assumption.
import { useState, type ReactNode } from 'react';
import { SALE_DEFAULTS, SALE_SOURCE_URL, SALE_SOURCES, type Sale } from '../../designs/sale';
import { RETENTION_M2_PER_M3, bonusM2, shownPct } from '../../engine/bonus';
import { LOCKED_RULES, farBonus } from '../../engine/limits';
import { rule } from '../../engine/rules';
import { app, useApp } from '../../state/app';
import { PlannedWidth } from '../Inputs';
import { WaterEdges } from '../WaterEdges';

const n0 = (x: number) => Math.round(x).toLocaleString('en-US');

/** A number field that lets the user type freely and commits only a valid value; blank commits null when allowed. */
function NumberField({ label, unit, value, min, max, step = 1, onCommit, allowEmpty = false, placeholder, width }: {
  label: string; unit: string; value: number | null; min: number; max: number; step?: number;
  onCommit(v: number | null): void; allowEmpty?: boolean; placeholder?: string; width?: number;
}) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <label className="more-field">{label}
      <input type="number" className="assume-input num" min={min} max={max} step={step} inputMode="decimal" placeholder={placeholder}
        style={width ? { width } : undefined} aria-label={`${label} (${unit})`}
        value={typed ?? (value === null ? '' : String(value))}
        onFocus={() => setTyped(value === null ? '' : String(value))}
        onBlur={() => setTyped(null)}
        onChange={(e) => {
          const v = e.target.value;
          setTyped(v);
          if (v.trim() === '') { if (allowEmpty) onCommit(null); return; }
          const n = Number(v);
          if (Number.isFinite(n) && n >= min && n <= max) onCommit(n);
        }} /> {unit}</label>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="more-section"><h2 className="gtitle">{title}</h2>{children}</section>;
}

function Retention() {
  const r = useApp((s) => s.result);
  const o = useApp((s) => s.input.options);
  const { pct, capped } = farBonus(r.engine);
  const min = Math.ceil(r.plotAreaM2 / RETENTION_M2_PER_M3);
  const base = Math.floor(r.ratioPlotAreaM2 * rule('plan.far').value + 1e-9);
  const extra = bonusM2(base, pct);
  return (
    <Section title="Rainwater bonus">
      <NumberField label="Retention volume" unit="m³" value={o.retentionM3 > 0 ? o.retentionM3 : null} min={0} max={1_000_000} allowEmpty placeholder="0"
        onCommit={(v) => app.getState().setInput({ options: { ...o, retentionM3: v ?? 0 } })} />
      <p className="more-line" data-testid="bonus-line">
        {pct === 0 ? `Zone ย.10 gives a bonus from ${n0(min)} m³ here, 1 m³ per 50 m² of plot.` : `The tank earns ${shownPct(base, pct)}% in zone ย.10: ${shownPct(base, pct)}% of ${n0(base)} m² is ${n0(extra)} m².${capped ? ' That is the most it can earn.' : ''}`}
      </p>
      <p className="more-note-text">1 m³ per 50 m² of plot: +5 % (Plan ข้อ 55). All bonuses together: at most +20 % (ข้อ 57). Energy-saving and below-market housing bonuses: not modelled. No costs.</p>
    </Section>
  );
}

function Station() {
  const on = useApp((s) => s.input.withinStation500m);
  return (
    <Section title="Mass transit">
      <label className="whatif">
        <input type="checkbox" role="switch" aria-checked={on} checked={on} onChange={(e) => app.getState().setInput({ withinStation500m: e.target.checked })} />
        <span>Within 500 m of a mass-transit station <span className="whatif-help">Measured from the station platform (Plan ข้อ 37). An office over 10,000 m² may then stand on a road under 12 m (Plan ข้อ 17 para 2 (10)).</span></span>
      </label>
    </Section>
  );
}

function Parking() {
  const o = useApp((s) => s.input.options);
  return (
    <Section title="Parking">
      <label className="whatif">
        <input type="checkbox" role="switch" aria-checked={!o.parkingCountsInFar} checked={!o.parkingCountsInFar} onChange={(e) => app.getState().setInput({ options: { ...o, parkingCountsInFar: !e.target.checked } })} />
        <span>If parking didn&apos;t count <span className="whatif-help">Legal reading: parking counts (Plan ข้อ 4 and ข้อ 54, Bangkok announcement ป.281/2535).</span></span>
      </label>
    </Section>
  );
}

function Assumptions() {
  const sale = useApp((s) => s.input.sale);
  const set = (patch: Sale) => app.getState().setInput({ sale: { ...sale, ...patch } });
  const src = (k: keyof typeof SALE_SOURCES) => `${SALE_SOURCES[k].range}: ${SALE_SOURCES[k].source}`;
  return (
    <Section title="Our assumptions">
      <NumberField label="Sellable, high-rise" unit="% of floor area" value={sale?.highRisePct ?? SALE_DEFAULTS.highRisePct} min={1} max={100} onCommit={(v) => set({ highRisePct: v ?? undefined })} />
      <p className="more-note-text">Default {SALE_DEFAULTS.highRisePct} %, conservative: low end of the sourced range ({src('highRisePct')}).</p>
      <NumberField label="Sellable, low-rise" unit="% of floor area" value={sale?.lowRisePct ?? SALE_DEFAULTS.lowRisePct} min={1} max={100} onCommit={(v) => set({ lowRisePct: v ?? undefined })} />
      <p className="more-note-text">Default {SALE_DEFAULTS.lowRisePct} %, conservative: low end of the sourced range ({src('lowRisePct')}).</p>
      <NumberField label="Average unit" unit="m²" value={sale?.avgUnitM2 ?? SALE_DEFAULTS.avgUnitM2} min={10} max={1000} onCommit={(v) => set({ avgUnitM2: v ?? undefined })} />
      <p className="more-note-text">Default {SALE_DEFAULTS.avgUnitM2} m². Range: {SALE_SOURCES.avgUnitM2.range}, {SALE_SOURCES.avgUnitM2.source}. <a href={SALE_SOURCE_URL} target="_blank" rel="noopener noreferrer">Sources</a></p>
    </Section>
  );
}

function LandPrice() {
  const land = useApp((s) => s.input.landPriceBahtPerSqWah ?? null);
  return (
    <Section title="Land price">
      <NumberField label="Land price" unit="baht per sq wah" value={land} min={1} max={1_000_000_000} step={10000} allowEmpty placeholder="none" width={128}
        onCommit={(v) => app.getState().setInput({ landPriceBahtPerSqWah: v })} />
      <p className="more-note-text">Optional. Asking prices: Ekkamai 1.8 to 2.0 million, Thong Lo 2.6 million, Asok 2.55 to 3.0 million (Colliers; AREA survey 2026). Headline figures for the best plots.</p>
    </Section>
  );
}

function RulesOff() {
  const o = useApp((s) => s.input.options);
  const off = o.disabledRules.filter((id) => !LOCKED_RULES.includes(id));
  if (!off.length) return null;
  return (
    <Section title="Rules switched off">
      <ul className="more-list">
        {off.map((id) => (
          <li key={id}>
            {rule(id).label} <span className="more-note-text">{rule(id).clause}</span>
            <button type="button" className="btn btn-quiet" onClick={() => app.getState().setInput({ options: { ...o, disabledRules: o.disabledRules.filter((x) => x !== id) } })}>Turn on</button>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function MoreTab() {
  return (
    <div className="more">
      <Section title="Planned road"><PlannedWidth /></Section>
      <Section title="Canal or river edges"><WaterEdges /></Section>
      <Station />
      <Retention />
      <Parking />
      <Assumptions />
      <LandPrice />
      <RulesOff />
    </div>
  );
}
