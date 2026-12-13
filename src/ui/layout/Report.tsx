// The report layout: the 3D on the left, the panel on the right (M7.1).
import { MapView } from '../../map/MapView';
import { BackToPlot } from '../BackToPlot';
import { MapBoundary } from '../ErrorBoundary';
import { HeightsLegend } from '../HeightsLegend';
import { Panel } from '../panel/Panel';
import { Problems } from '../Problems';
import { Toolbar } from '../Toolbar';
import { MAP } from '../tokens';

export function Report({ onSiteError }: { onSiteError(): void }) {
  return (
    <div className="body body-report">
      <div className="stage">
        <Toolbar />
        <BackToPlot />
        <Problems />
        <div className="legend-corner"><HeightsLegend /></div>
        <MapBoundary><MapView tokens={MAP} onSiteError={onSiteError} /></MapBoundary>
      </div>
      <Panel />
    </div>
  );
}
