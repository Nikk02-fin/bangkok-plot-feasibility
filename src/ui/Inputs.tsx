// The road the plot faces: width in metres (typed or a common width), right-of-way. Problems with the road are
// shown here, at the field, not across the map.
import { useState } from 'react';
import { app, setPlannedWidth, ui, useApp, useUi } from '../state/app';
import { problemText } from './messages';

const CHIPS = [6, 8, 10, 12, 16, 18, 30];

function setRoad(w: number | null) {
  app.getState().setInput({ roadWidthM: w });
  ui.setState({ roadEstimated: false });
}

export function RoadInput({ lead, shortHint = false }: { lead?: React.ReactNode; shortHint?: boolean }) {
  const w = useApp((s) => s.input.roadWidthM);
  const problems = useApp((s) => s.result.problems);
  const estimated = useUi((s) => s.roadEstimated);
  const [typed, setTyped] = useState<string | null>(null);
  const roadProblem = problems.find((p) => p === 'no-road-width' || p === 'bad-road-width');
  const message = roadProblem ? problemText(roadProblem, { corners: 3, lastValid: false }) : null;
  return (
    <fieldset className="field">
      <legend className="sr-only">Road this plot faces</legend>
      <div className="road-row">
        {lead}
        <label htmlFor="road-width" className="road-label">Road width (m)</label>
        <input
          id="road-width" type="number" inputMode="decimal" min={0} step={0.5}
          className={roadProblem ? 'road-input road-input-bad' : 'road-input'}
          aria-invalid={roadProblem ? true : undefined} aria-describedby="road-hint"
          value={typed ?? (w === null ? '' : String(w))}
          onFocus={() => setTyped(w === null ? '' : String(w))}
          onBlur={() => setTyped(null)}
          onChange={(e) => {
            const v = e.target.value;
            setTyped(v);
            const n = Number(v);
            setRoad(v.trim() === '' || !Number.isFinite(n) ? null : n);
          }}
        />
        <span className={estimated && w !== null ? 'tag tag-estimate' : 'tag tag-estimate tag-hidden'} aria-hidden={!(estimated && w !== null)}
          title="The example's road width is a rough estimate. Check the right-of-way on the survey.">estimate</span>
      </div>
      <fieldset className="chips" aria-label="Common road widths">
        {CHIPS.map((c) => (
          <button key={c} type="button" className="chip-btn" aria-pressed={w === c && !estimated} onClick={() => setRoad(c)}>{c} m</button>
        ))}
      </fieldset>
      {message
        ? <p className="field-error" role="alert"><span aria-hidden="true">✕ </span>{message.text}</p>
        : <p id="road-hint" className="field-note">Right-of-way, boundary to boundary.{shortHint ? '' : ' The thick edge on the map is the road side: click another edge to change it.'}</p>}
    </fieldset>
  );
}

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
