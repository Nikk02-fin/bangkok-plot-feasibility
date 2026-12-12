// Shown whenever the plot is out of view or the map is zoomed out past 15 (src/map/finder.ts).
import { backToPlot, useUi } from '../state/app';

export function BackToPlot() {
  const show = useUi((s) => s.needBack && s.mode !== 'drawing');
  if (!show) return null;
  return <button type="button" className="btn btn-primary back-to-plot" onClick={backToPlot}>Back to my plot</button>;
}
