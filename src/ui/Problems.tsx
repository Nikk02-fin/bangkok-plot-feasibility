// What is wrong with the input, in plain words, on the map where the user is looking.
import { useApp, useUi } from '../state/app';
import { problemText } from './messages';

export function Problems() {
  const problems = useApp((s) => s.result.problems);
  const lastValid = useApp((s) => s.result.lastValid);
  const corners = useApp((s) => s.input.ringLngLat.length);
  const mode = useUi((s) => s.mode);
  if (mode === 'drawing' || problems.length === 0) return null;
  // The frontage prompt already shows in the toolbar while the user is picking the edge.
  // Road problems show at the road field; the frontage prompt shows in the toolbar while picking the edge.
  const shown = problems.filter((p) => p !== 'no-road-width' && p !== 'bad-road-width' && !(mode === 'frontage' && p === 'no-frontage'));
  if (shown.length === 0) return null;
  return (
    <div className="problems">
      {shown.map((p) => {
        const m = problemText(p, { corners, lastValid });
        return <p key={p} className={`problem problem-${m.tone}`} role={m.tone === 'error' ? 'alert' : 'status'}>{m.text}</p>;
      })}
    </div>
  );
}
