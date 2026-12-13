// Planned right-of-way of the frontage road (More tab). The road width itself is the combobox in the panel.
import { useState } from 'react';
import { setPlannedWidth, useApp, useUi } from '../state/app';

/** Planned right-of-way of the road (Plan ข้อ 44): a preset on the planned roads of the block, else empty. */
export function PlannedWidth() {
  const pw = useApp((s) => s.input.plannedWidthM ?? null);
  const strip = useApp((s) => s.result.stripAreaM2);
  const depth = useApp((s) => s.result.chosen?.stripDepthM ?? 0);
  const match = useUi((s) => s.plannedMatch);
  const source = useUi((s) => s.plannedSource);
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <div className="planned">
      <div className="road-row">
        <label htmlFor="planned-width" className="road-label">Planned width (m)</label>
        <input id="planned-width" type="number" inputMode="decimal" min={0} step={1} className="road-input" placeholder="none"
          value={typed ?? (pw === null ? '' : String(pw))}
          onFocus={() => setTyped(pw === null ? '' : String(pw))}
          onBlur={() => setTyped(null)}
          onChange={(e) => { const v = e.target.value; setTyped(v); const n = Number(v); setPlannedWidth(v.trim() === '' || !Number.isFinite(n) || n <= 0 ? null : n); }} />
        {pw !== null && <button type="button" className="btn btn-quiet" onClick={() => { setTyped(null); setPlannedWidth(null); }}>No planned road</button>}
      </div>
      {source === 'preset' && match && (
        <p className="field-note">Preset: road {match.id}, {match.street}, planned {match.plannedWidthM} m in the 2013 plan. {match.draftNote}</p>
      )}
      {depth > 0 && <p className="field-note planned-strip">Planned road strip: {Math.round(depth * 10) / 10} m deep, {Math.round(strip).toLocaleString('en-US')} m² of the plot, no building (Plan ข้อ 45); setbacks count from its line (ข้อ 36).</p>}
    </div>
  );
}
