// "Why this number" (plan M6 step 3): every headline figure is a button; it opens one popover with the sum in the real
// numbers, the Thai clause with a link to the source page, whether the rule sets the figure, and the switches
// that move it (the rule toggles live here). One popover at a time; Escape or a click outside closes it.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { derivations, optionOn, sourceName, type Derivation, type FigureId, type OptionSwitch } from '../derive';
import { rule } from '../engine/rules';
import type { Options, RuleId } from '../engine/types';
import { app, ui, useApp, useUi } from '../state/app';

/** The figure buttons on screen, so the popover can sit under the one that opened it. */
const anchors = new Map<FigureId, HTMLButtonElement>();

export function Fig({ id, children }: { id: FigureId; children: ReactNode }) {
  const open = useUi((s) => s.why === id);
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) anchors.set(id, el);
    return () => { if (el && anchors.get(id) === el) anchors.delete(id); };
  }, [id]);
  return (
    <button ref={ref} type="button" className="fig" data-why={id} aria-haspopup="dialog" aria-expanded={open}
      onClick={() => ui.setState({ why: open ? null : id })}>
      {children}
    </button>
  );
}

const OPTION_TEXT: Record<OptionSwitch, { label: string; help: string }> = {
  stripInPlotArea: { label: 'Count the planned road strip in plot area', help: 'Off is the stricter reading: the strip will become road.' },
  parkingCountsInFar: { label: "If parking didn't count", help: 'Counting it is the legal reading: Plan ข้อ 4 and ข้อ 54, Bangkok announcement ป.281/2535.' },
  permeableBase: { label: 'Planted ground: half of the required open space only', help: 'Off is the stricter reading: half of all the ground the design leaves open.' },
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
    case '%': return `${Math.round(d.value * 100) / 100} %`;
    case '': return n(d.value);
    default: return `${n(d.value)} ${d.unit}`;
  }
}

export function WhyPopover() {
  const id = useUi((s) => s.why);
  const r = useApp((s) => s.result);
  const i = useApp((s) => s.input);
  const d = id ? derivations(r, i)[id] : undefined;
  const box = useRef<HTMLDialogElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    if (!id || !d) return;
    const place = () => {
      const a = anchors.get(id), b = box.current;
      if (!a || !b) return;
      const ar = a.getBoundingClientRect();
      const w = b.offsetWidth, h = b.offsetHeight;
      const left = Math.min(Math.max(8, ar.left), window.innerWidth - w - 8);
      const below = ar.bottom + 6;
      const top = below + h > window.innerHeight - 8 && ar.top - h - 6 > 8 ? ar.top - h - 6 : below;
      setPos((p) => (p && p.top === top && p.left === left ? p : { top, left }));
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
      const a = anchors.get(id);
      if (e instanceof KeyboardEvent) {
        if (e.key !== 'Escape') return;
        ui.setState({ why: null });
        a?.focus();
        return;
      }
      const t = e.target as Node;
      if (!box.current?.contains(t) && !a?.contains(t) && !(t instanceof Element && t.closest('.fig'))) ui.setState({ why: null });
    };
    // Non-modal: when keyboard focus moves on past the popover, it closes, so it never trails behind the reader.
    const left = (e: FocusEvent) => {
      const to = e.relatedTarget as Node | null;
      if (to && !box.current?.contains(to) && to !== anchors.get(id)) ui.setState({ why: null });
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
  return (
    <dialog ref={box} open className="why" aria-labelledby="why-title" tabIndex={-1} data-testid="why"
      style={pos ? { top: pos.top, left: pos.left } : { visibility: 'hidden' }}>
      <p className="why-title" id="why-title">{d.label}{d.tag && <span className={d.tag === 'What-if' ? 'tag tag-whatif' : 'tag tag-assume'}>{d.tag}</span>}</p>
      <p className="why-value">{value(d)}</p>
      <p className="why-formula" data-testid="why-formula">{d.formula}</p>
      {d.note && <p className="why-note">{d.note}</p>}
      {d.clause && d.ruleId && (
        <p className="why-clause">
          {rule(d.ruleId).label}: {d.clause}
          {d.sourceUrl && <> · <a href={d.sourceUrl} target="_blank" rel="noopener noreferrer">{sourceName(d.ruleId)}, page {page} (PDF)</a></>}
        </p>
      )}
      {d.ruleId && <p className="why-binds">{d.binds ? 'This rule sets the figure.' : 'This rule applies, but does not set the figure here.'}</p>}
      {d.tag === 'Assumption' && <p className="why-binds">Our assumption, not law: change it under "Our assumptions".</p>}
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
