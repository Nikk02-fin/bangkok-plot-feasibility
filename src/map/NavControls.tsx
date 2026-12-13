// On-screen 3D navigation (candidate's call, 13 Dec): zoom, rotate, tilt, compass, reset and a gesture list, so a
// first-time client is never stuck at one angle. Every MapLibre gesture and key stays as it was.
import type { Map as MapLibreMap } from 'maplibre-gl';
import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { app, ui, useUi } from '../state/app';
import {
  GESTURES, HINT_KEY, HOLD_DELAY_MS, HOLD_EVERY_MS, PITCH_MAX, PITCH_MIN, ROTATE_STEP_DEG, TILT_STEP_DEG, ZOOM_STEP,
  hintFor, nextBearing, nextPitch, platformOf, wrapBearing, type Platform,
} from './nav';

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

function readSeen(): boolean {
  try { return localStorage.getItem(HINT_KEY) === '1'; } catch { return false; }
}
function writeSeen() {
  try { localStorage.setItem(HINT_KEY, '1'); } catch { /* private mode: the hint just comes back next visit */ }
}

/** A button that steps once per click or key press, and keeps stepping while a pointer holds it down. */
function HoldButton({ label, onStep, off, children }: { label: string; onStep(): boolean; off: boolean; children: ReactNode }) {
  const timer = useRef<number | null>(null);
  const viaPointer = useRef(false);
  const stop = () => { if (timer.current !== null) { clearTimeout(timer.current); clearInterval(timer.current); timer.current = null; } };
  useEffect(() => () => {
    const t = timer.current;
    if (t !== null) { clearTimeout(t); clearInterval(t); }
  }, []);
  const down = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    viaPointer.current = true;
    stop();
    if (!onStep()) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    timer.current = window.setTimeout(() => {
      timer.current = window.setInterval(() => { if (!onStep()) stop(); }, HOLD_EVERY_MS);
    }, HOLD_DELAY_MS);
  };
  return (
    <button type="button" className="nav-btn" aria-label={label} title={label} aria-disabled={off || undefined}
      onPointerDown={down} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop} onBlur={stop}
      // Enter, Space and assistive tech click without a pointer: one step each.
      onClick={() => { if (viaPointer.current) viaPointer.current = false; else onStep(); }}>
      {children}
    </button>
  );
}

const Icon = ({ d }: { d: string }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

export function NavControls({ map, onReset }: { map: MapLibreMap; onReset(): void }) {
  const [platform] = useState<Platform>(() => platformOf(navigator, coarse()));
  const [hint, setHint] = useState(() => !readSeen());
  const [help, setHelp] = useState(false);
  const [cam, setCam] = useState(() => ({ bearing: Math.round(map.getBearing()), pitch: map.getPitch(), zoom: map.getZoom() }));
  const view = useUi((s) => s.view);
  const plan = view === '2d';
  const needle = useRef<SVGGElement>(null);
  const helpBtn = useRef<HTMLButtonElement>(null);
  const helpBox = useRef<HTMLDialogElement>(null);
  const helpId = useId();
  // Where a run of clicks is heading, so quick clicks add up to whole steps while the camera is still easing.
  const target = useRef<{ bearing?: number; pitch?: number; zoom?: number }>({});

  const seen = () => { setHint(false); writeSeen(); };

  useEffect(() => {
    const onMove = () => {
      const b = map.getBearing();
      if (needle.current) needle.current.style.transform = `rotate(${-b}deg)`;
      setCam((c) => {
        const next = { bearing: Math.round(b), pitch: Math.round(map.getPitch() * 10) / 10, zoom: Math.round(map.getZoom() * 100) / 100 };
        return c.bearing === next.bearing && c.pitch === next.pitch && c.zoom === next.zoom ? c : next;
      });
    };
    const onEnd = () => { target.current = {}; };
    // A user who turns or tilts the map by hand has found out how: the hint has done its job.
    const byHand = (e: { originalEvent?: unknown }) => { if (e.originalEvent) { setHint(false); writeSeen(); } };
    onMove();
    map.on('move', onMove);
    map.on('moveend', onEnd);
    map.on('rotatestart', byHand);
    map.on('pitchstart', byHand);
    return () => { map.off('move', onMove); map.off('moveend', onEnd); map.off('rotatestart', byHand); map.off('pitchstart', byHand); };
  }, [map]);

  useEffect(() => {
    if (!help) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !helpBox.current?.contains(e.target as Node) && e.target !== helpBtn.current) {
        setHelp(false);
        if (e instanceof KeyboardEvent) helpBtn.current?.focus();
      }
    };
    document.addEventListener('keydown', close);
    document.addEventListener('pointerdown', close);
    return () => { document.removeEventListener('keydown', close); document.removeEventListener('pointerdown', close); };
  }, [help]);

  /** Turn, tilt or zoom one step toward the pending target, around the plot when it is on screen. */
  const step = (change: { bearing?: number; pitch?: number; zoom?: number }) => {
    const t = target.current;
    const next = {
      bearing: change.bearing ?? t.bearing ?? map.getBearing(),
      pitch: change.pitch ?? t.pitch ?? map.getPitch(),
      zoom: change.zoom ?? t.zoom ?? map.getZoom(),
    };
    target.current = { ...t, ...change };
    const ring = app.getState().input.ringLngLat;
    let around: [number, number] | undefined;
    if (ring.length >= 3) {
      const c: [number, number] = [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
      const q = map.project(c);
      const { clientWidth: w, clientHeight: h } = map.getContainer();
      if (q.x >= 0 && q.y >= 0 && q.x <= w && q.y <= h) around = c;
    }
    map.easeTo({ ...next, around, duration: reduced() ? 0 : 220, easeId: 'nav-controls' });
  };
  const current = () => ({ bearing: target.current.bearing ?? map.getBearing(), pitch: target.current.pitch ?? map.getPitch(), zoom: target.current.zoom ?? map.getZoom() });

  const rotate = (dir: 1 | -1) => () => { seen(); step({ bearing: nextBearing(current().bearing, dir) }); return true; };
  const tilt = (dir: 1 | -1) => () => {
    if (ui.getState().view === '2d') return false; // the plan view stays flat
    const from = current().pitch;
    const to = nextPitch(from, dir);
    if (to === from) return false;
    seen();
    step({ pitch: to });
    return true;
  };
  const zoom = (dir: 1 | -1) => () => {
    const from = current().zoom;
    const to = Math.min(map.getMaxZoom(), Math.max(map.getMinZoom(), from + dir * ZOOM_STEP));
    if (to !== from) step({ zoom: to });
  };
  const north = () => { step({ bearing: 0 }); };
  const reset = () => { target.current = {}; onReset(); };

  const atTop = cam.pitch >= PITCH_MAX - 0.05;
  const atFlat = cam.pitch <= PITCH_MIN + 0.05;
  const heading = (wrapBearing(cam.bearing) + 360) % 360;

  return (
    <div className="nav" data-testid="nav">
      <div className="nav-anchor">
      <fieldset className="nav-pad">
        <legend className="sr-only">Map view</legend>
        <fieldset className="nav-view">
          <legend className="sr-only">2D plan or 3D view</legend>
          <button type="button" className="nav-view-btn" aria-label="2D plan view" aria-pressed={plan} title="2D plan view, from straight above" onClick={() => ui.setState({ view: '2d' })}>2D</button>
          <button type="button" className="nav-view-btn" aria-label="3D view" aria-pressed={!plan} title="3D view" onClick={() => ui.setState({ view: '3d' })}>3D</button>
        </fieldset>
        <button type="button" className="nav-btn" aria-label="Zoom in" title="Zoom in" aria-disabled={cam.zoom >= map.getMaxZoom() || undefined} onClick={zoom(1)}>
          <Icon d="M8 3.5v9M3.5 8h9" />
        </button>
        <button type="button" className="nav-btn" aria-label="Zoom out" title="Zoom out" aria-disabled={cam.zoom <= map.getMinZoom() || undefined} onClick={zoom(-1)}>
          <Icon d="M3.5 8h9" />
        </button>
        <HoldButton label={`Rotate left ${ROTATE_STEP_DEG}°`} onStep={rotate(-1)} off={false}>
          <Icon d="M3.5 6.5A5 5 0 1 1 3.3 10M3.5 2.8v3.7h3.7" />
        </HoldButton>
        <HoldButton label={`Rotate right ${ROTATE_STEP_DEG}°`} onStep={rotate(1)} off={false}>
          <Icon d="M12.5 6.5A5 5 0 1 0 12.7 10M12.5 2.8v3.7H8.8" />
        </HoldButton>
        <HoldButton label={`Tilt up ${TILT_STEP_DEG}°, toward the horizon`} onStep={tilt(1)} off={atTop || plan}>
          <Icon d="M2 13.5h12M4.5 13.5 7 9.5h2l2.5 4M8 7.5V2.5M5.8 4.7 8 2.5l2.2 2.2" />
        </HoldButton>
        <HoldButton label={`Tilt down ${TILT_STEP_DEG}°, toward a top-down view`} onStep={tilt(-1)} off={atFlat || plan}>
          <Icon d="M3 9.5h10v4H3zM8 2.5v5M5.8 5.3 8 7.5l2.2-2.2" />
        </HoldButton>
        <button type="button" className="nav-btn nav-compass" aria-label={`Face north (the view faces ${heading}°)`} title={`Face north (now ${heading}°)`}
          onClick={north}>
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <g ref={needle} className="nav-needle" style={{ transform: `rotate(${-cam.bearing}deg)` }}>
              <path d="M9 1.5 11.6 9H6.4z" className="nav-needle-n" />
              <path d="M9 16.5 6.4 9h5.2z" className="nav-needle-s" />
            </g>
          </svg>
        </button>
        <button type="button" className="nav-btn" aria-label="Reset view: frame the plot" title="Reset view: frame the plot" onClick={reset}>
          <Icon d="M2.5 5.5v-3h3M10.5 2.5h3v3M13.5 10.5v3h-3M5.5 13.5h-3v-3M6 6h4v4H6z" />
        </button>
        <button ref={helpBtn} type="button" className="nav-btn nav-help-btn" aria-label="How to move around the 3D view" title="How to move around the 3D view"
          aria-expanded={help} aria-controls={helpId} onClick={() => setHelp((h) => !h)}>?</button>
      </fieldset>
      {help && (
        <dialog ref={helpBox} id={helpId} className="nav-help" open aria-label="How to move around the 3D view">
          <p className="nav-help-title">Moving around the 3D view</p>
          <dl className="nav-help-list">
            {GESTURES(platform).map((g) => (
              <div key={g.action}><dt>{g.action}</dt><dd>{g.how.join('; ')}</dd></div>
            ))}
          </dl>
          <p className="nav-help-note">Keys work once the map has focus: click it, or Tab to it.</p>
        </dialog>
      )}
      </div>
      {hint && (
        <div className="nav-hint" role="note" data-testid="nav-hint">
          <p>{hintFor(platform)}</p>
          <button type="button" className="btn btn-quiet" aria-label="Got it: hide this tip" onClick={seen}>Got it</button>
        </div>
      )}
    </div>
  );
}
