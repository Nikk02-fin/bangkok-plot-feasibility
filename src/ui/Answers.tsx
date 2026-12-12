// The brief's three questions, answered: how big, how tall, and what it might look like, as numbered sections
// of the memo.
import { useMemo } from 'react';
import { answers, SALE_DEFAULTS, SALE_SOURCES, storeys, type Answers as A } from '../designs/answers';
import { SALE_SOURCE_URL, type Sale } from '../designs/sale';
import { RETENTION_M2_PER_M3, bonusM2, shownPct } from '../engine/bonus';
import { farBonus } from '../engine/limits';
import { useState } from 'react';
import { Fig } from './Why';
import { rule } from '../engine/rules';
import { app, useApp } from '../state/app';
import { formatArea, formatM } from './format';

export function useAnswers(): A | null {
  const r = useApp((s) => s.result);
  const i = useApp((s) => s.input);
  return useMemo(() => answers(r, i), [r, i]);
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="answer answer-memo" aria-labelledby={`answer-${n}`}>
      <h2 id={`answer-${n}`} className="answer-q"><span className="answer-n">{n}</span>{title}</h2>
      {children}
    </section>
  );
}

/** A number field that lets the user type freely and commits only a valid value; blank commits null when allowed. */
function NumberField({ label, unit, value, min, max, step = 1, onCommit, allowEmpty = false, placeholder, width }: {
  label: string; unit: string; value: number | null; min: number; max: number; step?: number;
  onCommit(v: number | null): void; allowEmpty?: boolean; placeholder?: string; width?: number;
}) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <label className="assume-field">{label}
      <input type="number" className="assume-input" min={min} max={max} step={step} inputMode="decimal" placeholder={placeholder}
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

const n0 = (x: number) => Math.round(x).toLocaleString('en-US');

function SaleControls({ big }: { big: A['big'] }) {
  const sale = useApp((s) => s.input.sale);
  const land = useApp((s) => s.input.landPriceBahtPerSqWah ?? null);
  const set = (patch: Sale) => app.getState().setInput({ sale: { ...sale, ...patch } });
  const changed = Object.values(sale ?? {}).some((v) => v !== undefined);
  const src = (k: keyof typeof SALE_SOURCES) => `${SALE_SOURCES[k].range}: ${SALE_SOURCES[k].source}`;
  return (
    <details className="assume">
      <summary className="assume-summary">
        <span className="assume-title">Our assumptions, not law:</span> {big.sharePct} % sellable, {big.avgUnitM2} m² units{changed ? '' : ' (conservative defaults)'}{land !== null ? `, land at ${n0(land)} baht per sq wah` : ''}
      </summary>
      <fieldset className="assume-body">
        <legend className="sr-only">Sale assumptions</legend>
        <NumberField label="Sellable, high-rise" unit="% of floor area" value={sale?.highRisePct ?? SALE_DEFAULTS.highRisePct} min={1} max={100} onCommit={(v) => set({ highRisePct: v ?? undefined })} />
        <span className="assume-default">Default {SALE_DEFAULTS.highRisePct} %, conservative: low end of the sourced range ({src('highRisePct')}).</span>
        <NumberField label="Sellable, low-rise" unit="% of floor area" value={sale?.lowRisePct ?? SALE_DEFAULTS.lowRisePct} min={1} max={100} onCommit={(v) => set({ lowRisePct: v ?? undefined })} />
        <span className="assume-default">Default {SALE_DEFAULTS.lowRisePct} %, conservative: low end of the sourced range ({src('lowRisePct')}).</span>
        <NumberField label="Average unit" unit="m²" value={sale?.avgUnitM2 ?? SALE_DEFAULTS.avgUnitM2} min={10} max={1000} onCommit={(v) => set({ avgUnitM2: v ?? undefined })} />
        <span className="assume-default">Default {SALE_DEFAULTS.avgUnitM2} m²: {SALE_SOURCES.avgUnitM2.source} run {SALE_SOURCES.avgUnitM2.range}. <a href={SALE_SOURCE_URL} target="_blank" rel="noopener noreferrer">Where these ranges come from</a></span>
        <NumberField label="Land price" unit="baht per sq wah" value={land} min={1} max={1_000_000_000} step={10000} allowEmpty placeholder="none" width={112}
          onCommit={(v) => app.getState().setInput({ landPriceBahtPerSqWah: v })} />
        <span className="assume-default">Optional. Asking prices: Ekkamai 1.8 to 2.0 million, Thong Lo 2.6 million, Asok 2.55 to 3.0 million (Colliers; AREA survey 2026). Headline figures for the best plots.</span>
      </fieldset>
    </details>
  );
}

function ParkingWhatIf() {
  const o = useApp((s) => s.input.options);
  return (
    <label className="whatif">
      <input type="checkbox" role="switch" aria-checked={!o.parkingCountsInFar} checked={!o.parkingCountsInFar} onChange={(e) => app.getState().setInput({ options: { ...o, parkingCountsInFar: !e.target.checked } })} />
      <span>If parking didn&apos;t count <span className="whatif-help">Counting it is the legal reading: Plan ข้อ 4 and ข้อ 54, Bangkok announcement ป.281/2535.</span></span>
    </label>
  );
}

function RetentionBonus({ big }: { big: A['big'] }) {
  const r = useApp((s) => s.result);
  const o = useApp((s) => s.input.options);
  const { pct, capped } = farBonus(r.engine);
  const min = Math.ceil(r.plotAreaM2 / RETENTION_M2_PER_M3);
  const extra = bonusM2(big.farM2, pct);
  const kept = pct > 0 && big.capRule !== 'plan.far' && big.capM2 < big.farM2 + extra;
  const capLabel = r.rows.find((row) => row.id === big.capRule)?.label.toLowerCase() ?? big.capRule;
  return (
    <details className="assume bonus">
      <summary className="assume-summary"><span className="bonus-title">Rainwater retention bonus:</span> {o.retentionM3 > 0 ? `${n0(o.retentionM3)} m³, +${shownPct(big.farM2, pct)} %` : 'off'}</summary>
      <div className="assume-body">
        <NumberField label="Retention volume" unit="m³" value={o.retentionM3 > 0 ? o.retentionM3 : null} min={0} max={1_000_000} allowEmpty placeholder="0"
          onCommit={(v) => app.getState().setInput({ options: { ...o, retentionM3: v ?? 0 } })} />
        <span className="assume-default" data-testid="bonus-line">
          {pct === 0
            ? `Under ${n0(min)} m³ earns nothing on this plot.`
            : `Earns +${shownPct(big.farM2, pct)} %: +${n0(extra)} m² of floor area (cap +20 %${capped ? ', reached' : ''}).${kept ? ` The ${capLabel} keeps the floor area at ${n0(big.capM2)} m², so the bonus adds ${n0(Math.max(0, big.capM2 - big.farM2))} m² here.` : ''}`}
        </span>
        <span className="assume-default">1 m³ per 50 m² of plot earns 5 % (Plan ข้อ 55). All bonuses together: at most 20 % (ข้อ 57). Energy-saving and below-market housing bonuses are not modelled, nor any cost.</span>
      </div>
    </details>
  );
}

export function HowBig() {
  const a = useAnswers();
  const r = useApp((s) => s.result);
  const type = useApp((s) => s.input.type);
  const o = useApp((s) => s.input.options);
  if (!a) return null;
  const b = a.big;
  const whatIf = !o.parkingCountsInFar;
  const label = (id: string) => r.rows.find((row) => row.id === id)?.label.toLowerCase() ?? id;
  const strip = r.ratioPlotAreaM2 < r.plotAreaM2 ? ' of plot outside the planned road strip' : ' plot';
  const { pct } = farBonus(r.engine);
  const extra = bonusM2(b.farM2, pct);
  const allowed = b.farM2 + extra;
  const tagWhatIf = whatIf ? <span className="tag tag-whatif">What-if</span> : null;
  return (
    <Section n={1} title="How big">
      {b.landCostPerSellableM2 !== null && (
        <p className="answer-land" data-testid="fig-land-cost">Land cost per sellable m²: <Fig id="landCost">{n0(b.landCostPerSellableM2)} baht</Fig><span className="tag tag-assume">Assumption</span></p>
      )}
      <p className="answer-figure" data-testid="fig-floor-area"><Fig id="floorArea">{formatArea(b.floorAreaM2)}</Fig><span className="answer-unit"> of floor area</span></p>
      <p className="answer-why" data-testid="far-sum">
        {b.far} : 1 floor area ratio x {formatArea(b.ratioPlotAreaM2)}{strip} = {formatArea(b.farM2)} ({rule('plan.far').clause}).
        {pct > 0 ? ` Rainwater bonus: + ${shownPct(b.farM2, pct)} % of ${formatArea(b.farM2)} = + ${formatArea(extra)}, ${formatArea(allowed)} (${rule('plan.bonus.retention').clause}).` : ''}
        {b.capM2 < allowed ? ` The ${label(b.capRule)} caps it at ${formatArea(b.capM2)}.` : ''}
        {b.floorAreaM2 < b.capM2 ? ` This ${a.lead.name.toLowerCase()} reaches ${formatArea(b.floorAreaM2)} before ${a.lead.sizeClass === 'low' ? 'the 23 m limit' : 'the sky plane'} stops it.` : ''}
      </p>
      <dl className="answer-facts">
        <div><dt>{type === 'condo' ? 'Sellable' : 'Lettable'}{tagWhatIf}</dt><dd data-testid="fig-sellable"><Fig id="sellable">{formatArea(b.sellableM2)}</Fig></dd></div>
        {b.units !== null && <div><dt>Units{tagWhatIf}</dt><dd data-testid="fig-units"><Fig id="units">{b.units.toLocaleString('en-US')}</Fig></dd></div>}
        <div><dt>Parking</dt><dd data-testid="fig-parking"><Fig id="parking">{b.parkingSpaces.toLocaleString('en-US')} spaces</Fig></dd></div>
      </dl>
      <p className="answer-note" data-testid="parking-note">{b.parkingInFloorArea ? `Parking takes ${formatArea(b.parkingAreaM2)} of the floor area.` : `Parking adds ${formatArea(b.parkingAreaM2)} outside the floor area.`}</p>
      <ParkingWhatIf />
      <RetentionBonus big={b} />
      <SaleControls big={b} />
    </Section>
  );
}

export function HowTall() {
  const a = useAnswers();
  const designs = useApp((s) => s.result.designs);
  if (!a) return null;
  const t = a.tall;
  const tallest = designs.reduce<(typeof designs)[number] | null>((best, d) => (!best || d.heightM > best.heightM ? d : best), null);
  return (
    <Section n={2} title="How tall">
      <p className="answer-figure" data-testid="fig-height"><Fig id="height">{t.floors} floors<span className="answer-unit">, {formatM(t.heightM)}</span></Fig></p>
      <p className="answer-note">
        {t.capM !== null
          ? `The teal shape is the space the law allows a low-rise: under ${t.capM} m. This ${a.lead.name.toLowerCase()} reaches ${formatM(t.heightM)}.`
          : `The teal shape is the space the law allows, up to ${formatM(t.backM)} at the back, ${formatM(t.frontM)} at the front building line. This ${a.lead.name.toLowerCase()} reaches ${formatM(t.heightM)}.`}
        {tallest && tallest !== a.lead && tallest.heightM > t.heightM + 0.01 ? ` The ${tallest.name.toLowerCase()} goes to ${storeys(tallest)} floors, ${formatM(tallest.heightM)}.` : ''}
      </p>
    </Section>
  );
}
