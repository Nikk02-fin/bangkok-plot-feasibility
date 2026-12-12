// Inputs for M4: the road. M6 adds building type, station, class, floor height and the parking toggle.
import { useState } from 'react';
import { app, ui, useApp, useUi } from '../state/app';
import { formatM } from './format';

const CHIPS = [6, 8, 10, 12, 16, 18, 30];

function setRoad(w: number | null) {
  app.getState().setInput({ roadWidthM: w });
  ui.setState({ roadEstimated: false });
}

export function RoadInput() {
  const w = useApp((s) => s.input.roadWidthM);
  const frontageM = useApp((s) => s.result.frontageM);
  const estimated = useUi((s) => s.roadEstimated);
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <fieldset className="field">
      <legend className="field-label">Road this plot faces</legend>
      <div className="road-row">
        <label htmlFor="road-width" className="road-label">Road width (m)</label>
        <input
          id="road-width" type="number" inputMode="decimal" min={0} step={0.5} className="road-input"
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
        {estimated && w !== null && <span className="tag tag-estimate" title="The example's road width is a rough estimate. Check the right-of-way on the survey.">estimate</span>}
      </div>
      <fieldset className="chips" aria-label="Common road widths">
        {CHIPS.map((c) => (
          <button key={c} type="button" className="chip-btn" aria-pressed={w === c && !estimated} onClick={() => setRoad(c)}>{c} m</button>
        ))}
      </fieldset>
      <p className="field-note">
        Right-of-way, boundary to boundary. {frontageM === null ? 'Road edge not set: click the edge of the plot that faces the road.' : `Road edge ${formatM(frontageM)} long.`}
      </p>
    </fieldset>
  );
}
