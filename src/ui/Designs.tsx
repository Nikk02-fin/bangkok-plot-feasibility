// 3. What it might look like: the designs that fit, each with its checklist and floor table, the options that
// lost and why, or the rule that leaves no legal building. Picking a design draws it inside the allowed space.
import { useMemo } from 'react';
import { checkDesign } from '../designs/check';
import type { CheckItem, Design } from '../designs/types';
import { ROOFTOP_M } from '../engine/assumptions';
import { rule } from '../engine/rules';
import { app, ui, useApp, useUi } from '../state/app';
import { formatArea, formatM } from './format';
import { Fig } from './Why';
import { areaM2 } from '../geo/project';
import { StatusMark } from './Status';
import { plural } from './panel/model';

const KIND = { pass: 'pass', fail: 'fail', confirm: 'caution' } as const;
const USE = { parking: 'Parking', residential: 'Homes', office: 'Offices', lobby: 'Lobby and homes' } as const;
const levelName = (l: number) => (l < 0 ? `B${-l}` : l === 1 ? 'Ground' : String(l));
const storeys = (d: Design) => d.floors.filter((f) => f.level > 0).length;

/** A small elevation: one bar per floor, as wide as its plate; basements under the ground line. */
function Elevation({ d, maxArea, maxFloors }: { d: Design; maxArea: number; maxFloors: number }) {
  const W = 96, H = 56, ground = H - 10;
  const fh = Math.min(4, (ground - 2) / Math.max(1, maxFloors));
  return (
    <svg className="elev" viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
      <line className="elev-ground" x1="0" x2={W} y1={ground} y2={ground} />
      {d.floors.map((f) => {
        const w = Math.max(4, (f.areaM2 / maxArea) * (W - 8));
        const y = f.level > 0 ? ground - f.level * fh : ground + (-f.level - 1) * 3 + 1;
        return <rect key={f.index} className={f.level < 0 ? 'elev-below' : f.use === 'parking' ? 'elev-parking' : 'elev-floor'} x={W - 4 - w} y={y} width={w} height={f.level > 0 ? fh - 0.6 : 2.4} />;
      })}
    </svg>
  );
}

function Checklist({ items }: { items: CheckItem[] }) {
  return (
    <ul className="checks" aria-label="Checklist">
      {items.map((c) => (
        <li key={c.rule + c.label} className={`check check-${c.status}`}>
          <StatusMark kind={KIND[c.status]} />
          <span className="check-label">{c.label}</span>
          <span className="check-detail">Required {c.required} · This design {c.actual}{c.note ? `. ${c.note}` : ''}</span>
          <span className="check-clause">{c.clause}</span>
        </li>
      ))}
    </ul>
  );
}

function FloorTable({ d }: { d: Design }) {
  const rows = d.floors.map((f, k) => ({ f, run: d.floors.slice(0, k + 1).reduce((s, x) => s + x.areaM2, 0) }));
  return (
    <details className="floor-table">
      <summary>Floor by floor: {plural(storeys(d), 'floor')} above ground{d.floors.some((f) => f.level < 0) ? `, ${d.floors.filter((f) => f.level < 0).length} below` : ''}</summary>
      <table className="rules">
        <thead><tr><th>Floor</th><th>Use</th><th>Area</th><th>Running total</th></tr></thead>
        <tbody>
          <tr className="roof-row"><td>Roof</td><td>Rooftop rooms</td><td colSpan={2}>{formatM(d.rooftopM)} above the roof deck at {formatM(d.heightM)}; not floor area</td></tr>
          {[...rows].reverse().map(({ f, run: total }) => (
            <tr key={f.index}><td>{levelName(f.level)}</td><td>{USE[f.use]}</td><td>{formatArea(f.areaM2)}</td><td>{formatArea(total)}</td></tr>
          ))}
        </tbody>
        <tfoot><tr><td colSpan={2}>Floor area</td><td colSpan={2} data-testid="floor-total">{formatArea(d.gfaM2)}</td></tr></tfoot>
      </table>
    </details>
  );
}

function RooftopInput() {
  const v = useApp((s) => s.input.rooftopM) ?? ROOFTOP_M;
  return (
    <label className="assume-field rooftop">Rooftop rooms
      <input type="number" className="assume-input" min={0} max={12} step={0.5} value={v} aria-label="Height of rooftop rooms above the roof deck (m)"
        onChange={(e) => { const n = Number(e.target.value); if (Number.isFinite(n) && n >= 0 && n <= 12) app.getState().setInput({ rooftopM: n }); }} /> m
      <span className="assume-default">Our assumption. Default {ROOFTOP_M} m; counted under the sky plane ({rule('bma.rooftop').clause}).</span>
    </label>
  );
}

export function Designs() {
  const r = useApp((s) => s.result);
  const i = useApp((s) => s.input);
  const pickedId = useUi((s) => s.designId);
  const d = r.designs.find((x) => x.id === pickedId) ?? r.designs[0] ?? null;
  const checks = useMemo(() => (d ? checkDesign(d, r, i) : []), [d, r, i]);
  const env = d ? r.envelopes[d.sizeClass === 'low' ? 0 : 1] : null;
  const inside = useMemo(() => (env ? Math.round(areaM2(env.footprint)) : 0), [env]);
  const maxArea = Math.max(1, ...r.designs.flatMap((x) => x.floors.map((f) => f.areaM2)));
  const maxFloors = Math.max(1, ...r.designs.map(storeys));
  if (!d && !r.noBuilding) return null;
  return (
    <section className="designs-tab" aria-label="Designs that fit">
      {r.noBuilding ? (
        <output className="no-building"><StatusMark kind="fail" /> No legal building: {r.noBuilding.reason} ({rule(r.noBuilding.blockedBy).clause})</output>
      ) : d && (
        <>
          <fieldset className="designs">
            <legend className="sr-only">Designs that fit</legend>
            {r.designs.map((x) => (
              <button key={x.id} type="button" className="design-tab" aria-pressed={x.id === d.id} onClick={() => ui.setState({ designId: x.id })}>
                <Elevation d={x} maxArea={maxArea} maxFloors={maxFloors} />
                <span className="design-name">{x.name}</span>
                <span className="design-fig"><span className="num">{storeys(x)}</span> {storeys(x) === 1 ? 'floor' : 'floors'}, <span className="num">{(Math.round(x.heightM * 10) / 10).toLocaleString('en-US')}</span> m</span>
                <span className="design-sub">{formatArea(x.gfaM2)}, parking {x.parking.placement === 'basement' ? 'below ground' : 'in the podium'}</span>
              </button>
            ))}
          </fieldset>
          <div className="design-detail" aria-live="polite">
            <h2 className="gtitle design-title">{d.name}</h2>
            <dl className="design-facts">
              <div><dt>Floor area</dt><dd className="num">{formatArea(d.gfaM2)}</dd></div>
              <div><dt>Floors</dt><dd><span className="num">{storeys(d)}</span> above ground{d.floors.some((f) => f.level < 0) ? <>, <span className="num">{d.floors.filter((f) => f.level < 0).length}</span> below</> : ''}</dd></div>
              <div><dt>Height</dt><dd className="num">{formatM(d.heightM)}</dd></div>
              {d.units !== null && <div><dt>Units</dt><dd className="num">{d.units.toLocaleString('en-US')}</dd></div>}
              <div><dt>Parking</dt><dd><span className="num">{d.parking.spaces.toLocaleString('en-US')}</span> {d.parking.spaces === 1 ? 'space' : 'spaces'}, {d.parking.placement === 'basement' ? 'below ground' : 'in the podium'}</dd></div>
              <div><dt>Ground covered</dt><dd className="num">{formatArea(d.coverageM2)}</dd></div>
              <div><dt>Inside the building lines</dt><dd className="num" data-testid="fig-footprint">{d.id === r.designs[0]?.id ? <Fig id="footprint">{formatArea(inside)}</Fig> : formatArea(inside)}</dd></div>
            </dl>
            <Checklist items={checks} />
            <RooftopInput />
            <FloorTable d={d} />
          </div>
        </>
      )}
      {r.alsoConsidered.length > 0 && (
        <div className="also">
          <h3 className="also-title">Also considered</h3>
          <ul className="also-list">
            {r.alsoConsidered.map((a) => <li key={a.id}><span className="also-name">{a.name}:</span> {a.lostBecause}</li>)}
          </ul>
        </div>
      )}
    </section>
  );
}
