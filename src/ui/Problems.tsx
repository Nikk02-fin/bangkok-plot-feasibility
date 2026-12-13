// What is wrong with the input, in plain words, on the map where the user is looking.
import { useApp, useUi } from '../state/app';
import { problemText } from './messages';

export function Problems() {
  const problems = useApp((s) => s.result.problems);
  const lastValid = useApp((s) => s.result.lastValid);
  const corners = useApp((s) => s.input.ringLngLat.length);
  const mode = useUi((s) => s.mode);
  if (mode === 'drawing' || problems.length === 0) return null;
  // Road problems show at the road field; while the map guides a new plot (steps 2 and 3), the step card asks for
  // the road side and width instead.
  const guided = mode === 'frontage' || mode === 'width';
  const shown = problems.filter((p) => p !== 'no-road-width' && p !== 'bad-road-width' && !(guided && p === 'no-frontage'));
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
