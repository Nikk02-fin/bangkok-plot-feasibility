// Draw a plot, or start from an example. While drawing, what to do next in words, with buttons for every key
// shortcut.
import { cancelDrawing, finishDrawing, startDrawing, undoCorner } from '../map/draw';
import { areaM2, toLocal } from '../geo/project';
import { PRESETS } from '../site/presets';
import { pickPreset, useUi } from '../state/app';
import { formatArea } from './format';

export function DrawingCard() {
  const draft = useUi((s) => s.draft);
  const area = draft.length >= 3 ? areaM2([[toLocal(draft).ring]]) : 0;
  return (
    <section className="toolbar toolbar-drawing" aria-label="Drawing a plot">
      <p className="tool-title">Drawing a plot</p>
      <p className="tool-hint">
        {draft.length === 0 ? 'Click on the map to place the first corner.'
          : draft.length < 3 ? 'Keep clicking to place corners. A plot needs at least 3.'
            : 'Click the first corner, or double-click, to finish.'}
      </p>
      <p className="tool-meta">{draft.length} {draft.length === 1 ? 'corner' : 'corners'}{draft.length >= 3 ? ` · ${formatArea(area)}` : ''}</p>
      <div className="tool-actions">
        <button type="button" className="btn btn-primary" onClick={finishDrawing} disabled={draft.length < 3}>Finish</button>
        <button type="button" className="btn" onClick={undoCorner} disabled={draft.length === 0}>Undo corner</button>
        <button type="button" className="btn" onClick={cancelDrawing}>Cancel</button>
      </div>
      <p className="tool-keys">Enter finishes · Backspace removes the last corner · Esc cancels</p>
    </section>
  );
}

function Examples() {
  const presetId = useUi((s) => s.presetId);
  return (
    <fieldset aria-label="Examples" className="examples">
      <legend className="examples-label">or start from an example</legend>
      {PRESETS.map((p) => (
        <button key={p.id} type="button" className="btn btn-quiet" aria-pressed={presetId === p.id} title={p.note} onClick={() => pickPreset(p)}>{p.name}</button>
      ))}
    </fieldset>
  );
}

/** The plot card on the map. */
export function Toolbar() {
  const mode = useUi((s) => s.mode);
  if (mode === 'drawing') return <DrawingCard />;
  return (
    <section className="toolbar" aria-label="Plot">
      <button type="button" className="btn btn-primary" onClick={startDrawing}>Draw a plot</button>
      <Examples />
      {mode === 'frontage' && <output className="tool-prompt">Now click the edge that faces the road.</output>}
      {mode === 'idle' && <p className="tool-tip">Drag a corner to reshape the plot. Click an edge to make it the road side.</p>}
    </section>
  );
}
