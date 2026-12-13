// "Why this number": every headline figure opens one popover with the sum in the real numbers, the rule, whether it
// limits this plot, the Thai clause with a link to the source page, and the switches that move it (the rule toggles
// live here). It opens beside the panel, over the map, so it never covers the numbers it explains (M7.1); on a
// phone it is a sheet at the bottom. One at a time; Escape, a click outside or focus moving on closes it.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { derivations, optionOn, sourceName, type Derivation, type FigureId, type OptionSwitch } from '../derive';
import { rule } from '../engine/rules';
import type { Options, RuleId } from '../engine/types';
import { app, ui, useApp, useUi } from '../state/app';

/** The element that opened the popover, so focus can return to it and the popover can sit level with it. */
let anchor: HTMLElement | null = null;

export function openWhy(id: FigureId, from: HTMLElement) {
  const open = ui.getState().why === id && anchor === from;
  anchor = from;
  ui.setState({ why: open ? null : id });
}

/** A figure that opens its popover: a plain button around the number. */
export function Fig({ id, children }: { id: FigureId; children: ReactNode }) {
  const open = useUi((s) => s.why === id);
  return (
    <button type="button" className="fig" data-why={id} aria-haspopup="dialog" aria-expanded={open} onClick={(e) => openWhy(id, e.currentTarget)}>
      {children}
    </button>
  );
}

const OPTION_TEXT: Record<OptionSwitch, { label: string; help: string }> = {
  stripInPlotArea: { label: 'Count the planned road strip in plot area', help: 'Off: the stricter reading, the strip becomes road.' },
  parkingCountsInFar: { label: "If parking didn't count", help: 'Legal reading: parking counts (Plan ข้อ 4 and ข้อ 54, Bangkok announcement ป.281/2535).' },
  permeableBase: { label: 'Planted ground: half of the required open space only', help: 'Off: the stricter reading, half of all the ground the design leaves open.' },
};

function setOption(o: Options, s: OptionSwitch, on: boolean): Options {
  if (s === 'permeableBase') return { ...o, permeableBase: on ? 'required' : 'left-open' };
  if (s === 'parkingCountsInFar') return { ...o, parkingCountsInFar: !on };
  return { ...o, [s]: on };
}
/** The parking switch reads as a what-if, so "on" means parking does not count. */
const shownOn = (o: Options, s: OptionSwitch) => (s === 'parkingCountsInFar' ? !o.parkingCountsInFar : optionOn(o, s));

function value(d: Derivation): string {
  const n = (x: number) => Math.round(x).toLocaleString('en-US');
  switch (d.unit) {
    case 'm': return `${(Math.round(d.value * 10) / 10).toLocaleString('en-US')} m`;
    case 'm²': return `${n(d.value)} m²`;
    case '%': return `${Math.round(d.value * 1000) / 1000} %`;
    case '': return n(d.value);
    default: return `${n(d.value)} ${d.unit}`;
  }
}

/** The sum in the text face, its numbers in mono (mono is for numeric values only). */
function Sum({ text }: { text: string }) {
  const parts = text.split(/(\d[\d,.]*\d|\d)/);
  return <p className="why-sum" data-testid="why-formula">{parts.map((p, k) => (k % 2 ? <span key={k} className="num">{p}</span> : p))}</p>;
}

const NARROW = '(max-width: 899px)';
const GAP = 12;
const HEADER_PX = 48;

export function WhyPopover() {
  const id = useUi((s) => s.why);
  const r = useApp((s) => s.result);
  const i = useApp((s) => s.input);
  const d = id ? derivations(r, i)[id] : undefined;
  const box = useRef<HTMLDialogElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | 'sheet' | null>(null);

  useLayoutEffect(() => {
    if (!id || !d) return;
    const place = () => {
      const b = box.current, a = anchor;
      if (!b || !a) return;
      if (matchMedia(NARROW).matches) { setPos('sheet'); return; }
      const panel = a.closest('.panel')?.getBoundingClientRect() ?? a.getBoundingClientRect();
      const ar = a.getBoundingClientRect();
      const h = b.offsetHeight, w = b.offsetWidth;
      const left = Math.max(GAP, panel.left - w - GAP);
      const top = Math.max(HEADER_PX + GAP, Math.min(ar.top - 12, window.innerHeight - h - GAP));
      setPos((p) => (p && p !== 'sheet' && p.top === top && p.left === left ? p : { top, left }));
    };
    place();
    window.addEventListener('resize', place);
    document.addEventListener('scroll', place, true);
    return () => { window.removeEventListener('resize', place); document.removeEventListener('scroll', place, true); };
  }, [id, d]);

  useEffect(() => {
    if (!id) return;
    box.current?.focus({ preventScroll: true });
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent) {
        if (e.key !== 'Escape') return;
        ui.setState({ why: null });
        anchor?.focus();
        return;
      }
      const t = e.target as Node;
      if (!box.current?.contains(t) && !anchor?.contains(t) && !(t instanceof Element && t.closest('[data-why]'))) ui.setState({ why: null });
    };
    // Non-modal: when keyboard focus moves on past the popover, it closes, so it never trails behind the reader.
    const left = (e: FocusEvent) => {
      const to = e.relatedTarget as Node | null;
      if (to && !box.current?.contains(to) && to !== anchor) ui.setState({ why: null });
    };
    const el = box.current;
    document.addEventListener('keydown', close);
    document.addEventListener('pointerdown', close);
    el?.addEventListener('focusout', left);
    return () => { document.removeEventListener('keydown', close); document.removeEventListener('pointerdown', close); el?.removeEventListener('focusout', left); };
  }, [id]);

  if (!id || !d) return null;
  const o = i.options;
  const toggleRule = (rid: RuleId, on: boolean) => {
    const rest = o.disabledRules.filter((x) => x !== rid);
    app.getState().setInput({ options: { ...o, disabledRules: on ? rest : [...rest, rid] } });
  };
  const page = d.sourceUrl ? /#page=(\d+)$/.exec(d.sourceUrl)?.[1] : null;
  const rd = d.ruleId ? rule(d.ruleId) : null;
  const style = pos === 'sheet' ? undefined : pos ? { top: pos.top, left: pos.left } : { visibility: 'hidden' as const };
  return (
    <dialog ref={box} open className={pos === 'sheet' ? 'why why-sheet' : 'why'} aria-labelledby="why-title" tabIndex={-1} data-testid="why" style={style}>
      <p className="why-title" id="why-title">{d.label}: <span className="num">{value(d)}</span>{d.tag && <span className={d.tag === 'What-if' ? 'tag tag-whatif' : 'tag tag-assume'}>{d.tag}</span>}</p>
      <Sum text={d.formula} />
      {rd && (
        <p className="why-rule">
          {rd.label}: {rd.display}.{d.binds && <> <span className="why-binds">Limiting rule for this plot.</span></>}
        </p>
      )}
      {d.clause && d.ruleId && (
        <p className="why-clause">
          {sourceName(d.ruleId)}, {d.clause}.
          {d.sourceUrl && <> <a href={d.sourceUrl} target="_blank" rel="noopener noreferrer">Open page {page} (PDF)</a></>}
        </p>
      )}
      {d.note && <p className="why-note">{d.note}</p>}
      {d.tag === 'Assumption' && <p className="why-note">Our assumption, not law. Change it in More.</p>}
      {(d.toggles.length > 0 || d.options.length > 0) && (
        <fieldset className="why-switches">
          <legend className="why-legend">Switches</legend>
          {d.toggles.map((rid) => {
            const on = !o.disabledRules.includes(rid);
            return (
              <label key={rid} className="why-switch">
                <input type="checkbox" role="switch" aria-checked={on} checked={on} onChange={(e) => toggleRule(rid, e.target.checked)} />
                <span>Apply: {rule(rid).label} <span className="why-switch-clause">{rule(rid).clause}</span></span>
              </label>
            );
          })}
          {d.options.map((s) => (
            <label key={s} className="why-switch">
              <input type="checkbox" role="switch" aria-checked={shownOn(o, s)} checked={shownOn(o, s)} onChange={(e) => app.getState().setInput({ options: setOption(o, s, e.target.checked) })} />
              <span>{OPTION_TEXT[s].label} <span className="why-switch-clause">{OPTION_TEXT[s].help}</span></span>
            </label>
          ))}
        </fieldset>
      )}
    </dialog>
  );
}
