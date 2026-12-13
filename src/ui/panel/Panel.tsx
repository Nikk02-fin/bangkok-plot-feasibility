// The right panel (M7.1, the candidate's mockup panel-v7): the plot, two plain dropdowns, then tabs. Answer reads as
// labels and numbers, grouped by spacing; the tab bar is the panel's only line. Every row opens "why this number".
import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { MAX_ROAD_M } from '../../engine/assumptions';
import { FIXED_RULES } from '../../engine/limits';
import { PRESETS } from '../../site/presets';
import { streetFaced } from '../../site/streets';
import { BLOCK_NAME } from '../../site/zone';
import { app, ui, useApp, useUi } from '../../state/app';
import { TABS, type TabId } from '../../state/url';
import { Designs } from '../Designs';
import { problemText } from '../messages';
import { Verdict } from '../VerdictHeading';
import { RulesTable } from '../RulesTable';
import { openWhy, WhyPopover } from '../Why';
import { verdictPending } from './model';
import { MoreTab } from './MoreTab';
import { changedInMore, groups, hero, verdict, verdictLine, type Row } from './model';

const n0 = (x: number) => Math.round(x).toLocaleString('en-US');

/** A value with its unit: the number in mono, the unit small in the text face ("9,600" "m²"). */
function Value({ text }: { text: string }) {
  const m = /^([+−-]?[\d,.]+)\s?(.*)$/.exec(text);
  if (!m) return <span>{text}</span>;
  return <><span className="num">{m[1]}</span>{m[2] && <span className="u">{` ${m[2]}`}</span>}</>;
}

/** The plot's outline, drawn small: north up, scaled to fit. */
function PlotThumb({ ring }: { ring: [number, number][] }) {
  if (ring.length < 3) return <div className="thumb" aria-hidden="true" />;
  const kx = 111320 * Math.cos((ring[0]![1] * Math.PI) / 180), ky = 110574;
  const pts = ring.map(([lng, lat]) => [lng * kx, -lat * ky]);
  const xs = pts.map((p) => p[0]!), ys = pts.map((p) => p[1]!);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), s = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0) || 1;
  const d = pts.map(([x, y]) => `${(((x! - x0) / s) * 36 + 2).toFixed(1)},${(((y! - y0) / s) * 36 + 2).toFixed(1)}`).join(' ');
  return (
    <div className="thumb" aria-hidden="true">
      <svg viewBox="0 0 40 40" width="40" height="40"><polygon points={d} /></svg>
    </div>
  );
}

function PlotHeader() {
  const r = useApp((s) => s.result);
  const ring = useApp((s) => s.input.ringLngLat);
  const edge = useApp((s) => s.input.frontageEdge);
  const presetId = useUi((s) => s.presetId);
  const drawing = useUi((s) => s.mode === 'drawing');
  // While a new plot is drawn, the header names none: the old plot's name and road are not the new one's.
  const preset = drawing ? undefined : PRESETS.find((p) => p.id === presetId);
  const street = useMemo(() => streetFaced(ring, edge), [ring, edge]);
  const zone = r.zone.inside === 'all' ? 'zone ย.10' : r.zone.inside === 'none' ? `outside ${BLOCK_NAME}` : `partly outside ${BLOCK_NAME}`;
  const meta = [r.frontageM !== null ? <span key="f"><span className="num">{(Math.round(r.frontageM * 10) / 10).toLocaleString('en-US')}</span> m road frontage</span> : 'no road edge yet', zone, street]
    .filter(Boolean);
  return (
    <header className="plot-head">
      <PlotThumb ring={drawing ? [] : ring} />
      <div className="plot-text">
        <p className="plot-k">
          {preset ? preset.name : 'Your plot'}
          {preset && <> · <a href={preset.osm} target="_blank" rel="noreferrer">OSM outline</a></>}
        </p>
        <p className="plot-area" data-testid="fig-plot-area">{r.plotAreaM2 > 0 && !drawing ? <><span className="num">{n0(r.plotAreaM2)}</span><span className="u"> m²</span></> : <span className="plot-none">No plot yet</span>}</p>
        {!drawing && <p className="plot-meta">{meta.map((m, k) => <span key={k}>{k > 0 && ' · '}{m}</span>)}</p>}
        {r.plotAreaM2 > 0 && !drawing && <p className="plot-note">Floor area counts every floor, so it can be several times the plot area</p>}
      </div>
    </header>
  );
}

const WIDTHS = [4, 6, 8, 10, 12, 16, 18, 20, 24, 30, 40];

function setRoad(w: number | null) {
  app.getState().setInput({ roadWidthM: w });
  ui.setState({ roadEstimated: false, roadAssumed: false });
}

/** Road width: a combobox (ARIA APG) with the common widths, or any width typed in. */
function RoadWidthField() {
  const w = useApp((s) => s.input.roadWidthM);
  const estimated = useUi((s) => s.roadEstimated);
  const assumed = useUi((s) => s.roadAssumed);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const pick = (v: number) => { setRoad(v); setTyped(null); setOpen(false); setActive(-1); };
  const shown = typed ?? (w === null ? '' : String(w));
  const notNumber = typed !== null && typed.trim() !== '' && !Number.isFinite(Number(typed.trim().replace(',', '.')));
  const key = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const from = active >= 0 ? active : Math.max(0, WIDTHS.indexOf(w ?? -1));
      setOpen(true);
      setActive(open ? (from + (e.key === 'ArrowDown' ? 1 : WIDTHS.length - 1)) % WIDTHS.length : from);
    } else if (e.key === 'Enter' && open && active >= 0) { e.preventDefault(); pick(WIDTHS[active]!); }
    else if (e.key === 'Escape' && open) { e.preventDefault(); setOpen(false); }
  };
  return (
    <div className="sel">
      <label className="sel-label" htmlFor={`${id}-in`}>Road width{estimated && w !== null && <span className="tag tag-estimate" title="The example's road width is a rough estimate. Check the right-of-way on the survey.">estimate</span>}{assumed && w !== null && <span className="tag tag-estimate" title="Not known: the strictest case is assumed. Check the right-of-way on the survey.">assumed</span>}</label>
      <div className={open ? 'sel-box is-open' : 'sel-box'}>
        <input ref={input} id={`${id}-in`} className="sel-input num" type="text" inputMode="decimal" autoComplete="off"
          role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="none" aria-describedby={`${id}-hint`}
          aria-activedescendant={open && active >= 0 ? `${id}-o${active}` : undefined}
          value={shown}
          style={{ width: `${Math.max(2, shown.length) + 1.5}ch` }}
          onFocus={() => setTyped(w === null ? '' : String(w))}
          onBlur={() => { setTyped(null); setOpen(false); setActive(-1); }}
          onClick={() => setOpen((o) => !o)}
          onKeyDown={key}
          aria-invalid={notNumber || undefined}
          onChange={(e) => {
            const v = e.target.value;
            setTyped(v);
            if (v.trim() === '') { setRoad(null); return; }
            // A comma reads as a decimal point ("6,5" is 6.5 m); anything else that is not a number keeps the last width.
            const n = Number(v.trim().replace(',', '.'));
            if (Number.isFinite(n)) setRoad(n);
          }} />
        <span className="sel-unit" aria-hidden="true">m</span>
        <span className="sel-fill" aria-hidden="true" onMouseDown={(e) => { e.preventDefault(); input.current?.focus(); setOpen((o) => !o); }} />
        <button type="button" className="sel-chev" tabIndex={-1} aria-label="Common road widths" onMouseDown={(e) => e.preventDefault()} onClick={() => { setOpen((o) => !o); input.current?.focus(); }} />
        {open && (
          // The ARIA combobox pattern: the input keeps focus and drives the list by aria-activedescendant, so the
          // options take clicks but no keys of their own; a native select cannot also take a typed width.
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role, jsx-a11y/prefer-tag-over-role
          <ul className="sel-list" role="listbox" id={`${id}-list`} aria-label="Common road widths">
            {WIDTHS.map((c, k) => (
              // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-to-interactive-role, jsx-a11y/prefer-tag-over-role
              <li key={c} id={`${id}-o${k}`} role="option" aria-selected={w === c} className={k === active ? 'is-active' : undefined}
                onMouseDown={(e) => e.preventDefault()} onClick={() => pick(c)}>{c} m</li>
            ))}
          </ul>
        )}
      </div>
      <span id={`${id}-hint`} className="sr-only">Right-of-way, boundary to boundary, 0 to {MAX_ROAD_M} m.</span>
      {notNumber && <p className="field-error sel-error" role="alert">Road width: a number of metres, up to {MAX_ROAD_M}.</p>}
    </div>
  );
}

function BuildingField() {
  const type = useApp((s) => s.input.type);
  const id = useId();
  return (
    <div className="sel">
      <label className="sel-label" htmlFor={id}>Building</label>
      <div className="sel-box">
        <select id={id} className="sel-select" value={type} onChange={(e) => app.getState().setInput({ type: e.target.value as 'condo' | 'office' })}>
          <option value="condo">Condo</option>
          <option value="office">Office</option>
        </select>
      </div>
    </div>
  );
}

function Fields() {
  const problems = useApp((s) => s.result.problems);
  // While the map guides a new plot (steps 2 and 3), an empty road width is the next step, not an error.
  const guided = useUi((s) => s.mode === 'frontage' || s.mode === 'width');
  const roadProblem = problems.find((p) => p === 'bad-road-width' || (p === 'no-road-width' && !guided));
  return (
    <>
      <div className="fields">
        <BuildingField />
        <RoadWidthField />
      </div>
      {roadProblem && <p className="field-error" role="alert"><span aria-hidden="true">✕ </span>{problemText(roadProblem, { corners: 3, lastValid: false }).text}</p>}
    </>
  );
}

const TAB_LABEL: Record<TabId, string> = { answer: 'Answer', designs: 'Designs', rules: 'Rules', more: 'More' };

function useCounts(): Partial<Record<TabId, number>> {
  const r = useApp((s) => s.result);
  return {
    designs: r.lastValid ? undefined : r.designs.length,
    rules: r.rows.filter((x) => x.applies && x.enabled && !FIXED_RULES.includes(x.id)).length,
  };
}

function TabBar() {
  const tab = useUi((s) => s.tab);
  const counts = useCounts();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const go = (t: TabId) => { ui.setState({ tab: t, why: null }); refs.current[t]?.focus(); };
  const key = (e: KeyboardEvent<HTMLButtonElement>) => {
    const k = TABS.indexOf(tab);
    const next = e.key === 'ArrowRight' ? TABS[(k + 1) % TABS.length] : e.key === 'ArrowLeft' ? TABS[(k + TABS.length - 1) % TABS.length]
      : e.key === 'Home' ? TABS[0] : e.key === 'End' ? TABS[TABS.length - 1] : null;
    if (next) { e.preventDefault(); go(next); }
  };
  return (
    <div className="tabs" role="tablist" aria-label="Feasibility">
      {TABS.map((t) => (
        <button key={t} ref={(el) => { refs.current[t] = el; }} type="button" role="tab" id={`tab-${t}`} aria-selected={tab === t} aria-controls={`tabpanel-${t}`}
          tabIndex={tab === t ? 0 : -1} className="tab" onClick={() => go(t)} onKeyDown={key}>
          {TAB_LABEL[t]}{counts[t] !== undefined && <span className="tab-count">{counts[t]}</span>}
        </button>
      ))}
    </div>
  );
}

function RowButton({ row }: { row: Row }) {
  const open = useUi((s) => s.why === row.id);
  const pct = row.bar ? Math.min(100, (row.bar.used / Math.max(row.bar.of, 1e-9)) * 100) : 0;
  const onClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (row.action === 'try' && row.tryRetentionM3) {
      const o = app.getState().input.options;
      app.getState().setInput({ options: { ...o, retentionM3: row.tryRetentionM3 } });
      return;
    }
    openWhy(row.id, e.currentTarget);
  };
  return (
    <button type="button" className={open ? 'row is-open' : 'row'} data-why={row.action === 'why' ? row.id : undefined} data-row={row.label}
      aria-haspopup={row.action === 'why' ? 'dialog' : undefined} aria-expanded={row.action === 'why' ? open : undefined} onClick={onClick}>
      <span className="row-l">
        <span className="row-label">{row.label}{row.limit && <span className="tag tag-limit">Limit</span>}</span>
        <span className="row-calc">{row.calc}</span>
      </span>
      <span className="row-m">
        <span className="row-v"><Value text={row.value} /></span>
        {row.bar && <span className={pct >= 99.95 ? 'meter is-full' : 'meter'} aria-hidden="true"><i style={{ width: `${pct}%` }} /></span>}
        {row.bar && <span className="row-note">{row.bar.note}</span>}
      </span>
      <span className="row-why" aria-hidden="true">{row.action === 'try' ? 'Try ›' : 'Why ›'}</span>
    </button>
  );
}

function AnswerTab() {
  const r = useApp((s) => s.result);
  const i = useApp((s) => s.input);
  const drawing = useUi((s) => s.mode === 'drawing');
  const step = useUi((s) => s.mode === 'frontage' || s.mode === 'width' ? s.mode : null);
  const estimated = useUi((s) => s.roadEstimated);
  const assumed = useUi((s) => s.roadAssumed);
  const plannedFromPreset = useUi((s) => s.plannedSource === 'preset');
  const v = verdict(r, i);
  const line = verdictLine(r, i);
  const pair = useMemo(() => hero(r, i), [r, i]);
  const grouped = useMemo(() => groups(r, i), [r, i]);
  const changed = changedInMore(i, plannedFromPreset);
  return (
    <div className={drawing ? 'answer answers-dimmed' : 'answer'} aria-busy={drawing}>
      <Verdict className="verdict" text={drawing ? 'Drawing a new plot.' : step === 'frontage' ? 'Pick the road side on the map.' : step === 'width' ? 'Pick the road width on the map.' : v ?? verdictPending(r)} />
      {line && !drawing && <p className="verdict-line" data-testid="verdict-line">{line}</p>}
      {v && estimated && !drawing && !r.noBuilding && <p className="verdict-caveat">Road width: the example&apos;s estimate. Set it to confirm.</p>}
      {v && assumed && !drawing && <p className="verdict-caveat" data-testid="road-assumed">Road width: {i.roadWidthM} m assumed, the strictest case, because it was not known. Set the real width to see more.</p>}
      {pair.length > 0 && !drawing && (
        <div className="hero">
          {pair.map((h) => (
            <button key={h.id} type="button" className="hero-cell" data-why={h.id} data-testid={`fig-${h.id}`} aria-haspopup="dialog" onClick={(e) => openWhy(h.id, e.currentTarget)}>
              <span className="hero-k">{h.label}</span>
              <span className="hero-v"><Value text={h.value} /></span>
              <span className="hero-s">{h.sub}</span>
              <span className="hero-why" aria-hidden="true">Why ›</span>
            </button>
          ))}
        </div>
      )}
      {!drawing && grouped.map((g, k) => (
        <section key={g.title} className="group" aria-labelledby={`group-${k}`}>
          <div className="ghead">
            <h2 id={`group-${k}`} className="gtitle">{g.title}</h2>
            {k === 0 && <span className="ghint">Click a row to see the law and the calculation</span>}
          </div>
          {g.rows.map((row) => <RowButton key={row.label} row={row} />)}
        </section>
      ))}
      {!drawing && changed.length > 0 && (
        <button type="button" className="more-note" onClick={() => ui.setState({ tab: 'more', why: null })}>
          Changed in More: {changed.join(', ')} <span aria-hidden="true">›</span>
        </button>
      )}
    </div>
  );
}

export function Panel() {
  const tab = useUi((s) => s.tab);
  const r = useApp((s) => s.result);
  return (
    <aside className="panel" aria-label="Feasibility">
      <PlotHeader />
      <Fields />
      <TabBar />
      {TABS.map((t) => (
        <div key={t} role="tabpanel" id={`tabpanel-${t}`} aria-labelledby={`tab-${t}`} tabIndex={0} hidden={tab !== t} className="tabpanel">
          {tab === t && t === 'answer' && <AnswerTab />}
          {tab === t && t === 'designs' && (r.designs.length || r.noBuilding ? <Designs /> : <p className="empty">Designs: set the outline, its road edge and the road width.</p>)}
          {tab === t && t === 'rules' && (r.rows.length && r.plot ? <RulesTable /> : <p className="empty">Rules: set the outline, its road edge and the road width.</p>)}
          {tab === t && t === 'more' && <MoreTab />}
        </div>
      ))}
      <WhyPopover />
    </aside>
  );
}
