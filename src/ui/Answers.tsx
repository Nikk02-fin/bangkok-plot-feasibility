// The brief's three questions, answered: how big, how tall, and what it might look like. Two presentations:
// 'card' floats over the map (hero layout), 'memo' is a numbered section in the report.
import { useMemo } from 'react';
import { answers, SALE_DEFAULTS, type Answers as A, type Look } from '../designs/answers';
import { rule } from '../engine/rules';
import { app, useApp } from '../state/app';
import { formatArea, formatM } from './format';

type Variant = 'card' | 'memo';

export function useAnswers(): A | null {
  const r = useApp((s) => s.result);
  const i = useApp((s) => s.input);
  return useMemo(() => answers(r, i), [r, i]);
}

function Section({ n, title, variant, children }: { n: number; title: string; variant: Variant; children: React.ReactNode }) {
  return (
    <section className={`answer answer-${variant}`} aria-labelledby={`answer-${n}-${variant}`}>
      <h3 id={`answer-${n}-${variant}`} className="answer-q"><span className="answer-n">{n}</span>{title}</h3>
      {children}
    </section>
  );
}

function SaleControls({ big }: { big: A['big'] }) {
  const sale = useApp((s) => s.input.sale);
  const set = (patch: { efficiencyPct?: number; avgUnitM2?: number }) => app.getState().setInput({ sale: { ...sale, ...patch } });
  const num = (v: string, lo: number, hi: number) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
  const high = big.defaultSharePct === SALE_DEFAULTS.highRiseSharePct;
  const changed = big.sharePct !== big.defaultSharePct || big.avgUnitM2 !== SALE_DEFAULTS.avgUnitM2;
  return (
    <details className="assume">
      <summary className="assume-summary">
        <span className="assume-title">Our assumptions, not law:</span> {big.sharePct} % sellable, {big.avgUnitM2} m² units{changed ? '' : ' (defaults)'}
      </summary>
      <fieldset className="assume-body">
      <legend className="sr-only">Sale assumptions</legend>
      <label className="assume-field">Sellable
        <input type="number" className="assume-input" min={1} max={100} step={1} value={big.sharePct} aria-label="Sellable share of gross floor area (%)"
          onChange={(e) => { const n = num(e.target.value, 1, 100); if (n !== null) set({ efficiencyPct: n }); }} /> % of floor area</label>
      <label className="assume-field">Average unit
        <input type="number" className="assume-input" min={10} max={1000} step={1} value={big.avgUnitM2} aria-label="Average unit size (m²)"
          onChange={(e) => { const n = num(e.target.value, 10, 1000); if (n !== null) set({ avgUnitM2: n }); }} /> m²</label>
      <span className="assume-default">
        Defaults {big.defaultSharePct} % ({high ? 'high-rise range 50 to 60 %' : 'low-rise range 60 to 70 %'}) and {SALE_DEFAULTS.avgUnitM2} m², from Bangkok project studies
      </span>
      </fieldset>
    </details>
  );
}

export function HowBig({ variant }: { variant: Variant }) {
  const a = useAnswers();
  const r = useApp((s) => s.result);
  const type = useApp((s) => s.input.type);
  if (!a || !r.chosen) return null;
  const b = a.big;
  const c = r.chosen;
  const why = c.gfaBinding === 'plan.far'
    ? `${rule('plan.far').value} : 1 floor area ratio x ${formatArea(r.plotAreaM2)} plot (${rule('plan.far').clause}).`
    : `Capped by ${r.rows.find((row) => row.id === c.gfaBinding)?.label ?? c.gfaBinding}.`;
  return (
    <Section n={1} title="How big" variant={variant}>
      <p className="answer-figure" data-testid={variant === 'memo' ? 'fig-floor-area' : undefined}>{formatArea(b.floorAreaM2)}<span className="answer-unit"> of floor area</span></p>
      <p className="answer-why">{why}</p>
      <dl className="answer-facts">
        <div><dt>{type === 'condo' ? 'Sellable' : 'Lettable'}</dt><dd>{formatArea(b.sellableM2)}</dd></div>
        {b.units !== null && <div><dt>Units</dt><dd>{b.units.toLocaleString('en-US')}</dd></div>}
        <div><dt>Parking</dt><dd>{b.parkingSpaces.toLocaleString('en-US')} spaces</dd></div>
      </dl>
      <p className="answer-note">{b.parkingInFloorArea ? `Parking takes ${formatArea(b.parkingAreaM2)} of the floor area.` : `Parking adds ${formatArea(b.parkingAreaM2)} outside the floor area.`}</p>
      <SaleControls big={b} />
    </Section>
  );
}

export function HowTall({ variant }: { variant: Variant }) {
  const a = useAnswers();
  const cap = useApp((s) => s.result.chosen?.heightCapM ?? null);
  if (!a) return null;
  const t = a.tall;
  return (
    <Section n={2} title="How tall" variant={variant}>
      <p className="answer-figure" data-testid={variant === 'memo' ? 'fig-height' : undefined}>{t.floors} floors<span className="answer-unit">, {formatM(t.heightM)}</span></p>
      <p className="answer-note">
        {cap !== null
          ? `The teal shape is the space the law allows, kept under ${cap} m. Using the full floor area, the building reaches ${formatM(t.heightM)}.`
          : `The teal shape is the space the law allows, up to ${formatM(t.backM)} at the back. Using the full floor area, the building reaches ${formatM(t.heightM)}${t.stepsBack ? `; above ${formatM(t.frontM)} its floors step back from the street` : ''}.`}
      </p>
    </Section>
  );
}

const same = (a: Look, b: Look) => a.floors === b.floors && a.heightM === b.heightM && a.floorAreaM2 === b.floorAreaM2;

export function Looks({ variant }: { variant: Variant }) {
  const a = useAnswers();
  if (!a) return null;
  const slab = a.look.find((d) => d.id === 'slab');
  return (
    <Section n={3} title="What it might look like" variant={variant}>
      <ul className="looks">
        {a.look.map((d) => (
          <li key={d.id} className="look">
            <span className="look-name">{d.name}</span>
            {d.id !== 'slab' && slab && same(d, slab)
              ? <span className="look-fig">same as Slab here</span>
              : <span className="look-fig">{d.floors} floors, {formatM(d.heightM)}</span>}
            <span className="look-sub">{formatArea(d.footprintM2)} floors{d.floorAreaM2 !== a.big.floorAreaM2 ? `, ${formatArea(d.floorAreaM2)} in all` : ''}</span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
