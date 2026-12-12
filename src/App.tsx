import { useEffect, useState } from 'react';
import { MapView } from './map/MapView';
import { workedExampleWedge } from './map/wedge';
import { BLOCK_NAME } from './site/zone';
import { syncLink, useApp } from './state/app';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { HeightsLegend } from './ui/HeightsLegend';
import { zoneText } from './ui/messages';
import { Panel } from './ui/Panel';
import { Problems } from './ui/Problems';
import { Toolbar } from './ui/Toolbar';
import { MAP } from './ui/tokens';
import './ui/tokens.css';
import './app.css';

const COMMIT = (import.meta.env.VITE_COMMIT as string | undefined) ?? 'local';

function ZoneBanner() {
  const inside = useApp((s) => s.result.zone.inside);
  const corners = useApp((s) => s.input.ringLngLat.length);
  const text = corners > 0 ? zoneText(inside) : null;
  return text ? <div role="alert" className="banner banner-whatif">{text}</div> : null;
}

export function App() {
  const [siteFailed, setSiteFailed] = useState(false);
  useEffect(() => syncLink(), []);
  useEffect(() => { window.__wedge = workedExampleWedge; }, []); // perf hook (tests/perf/orbit.spec.ts)
  return (
    <div className="app">
      <header className="bar">
        <span className="brand">Plot feasibility</span>
        <span data-testid="zone-badge" className="chip">{BLOCK_NAME} (approximate)</span>
        <span className="bar-plot">Bangkok, zone ย.10</span>
        <span data-testid="commit" className="commit">Build {COMMIT.slice(0, 7)}</span>
      </header>
      {siteFailed && <div role="alert" className="banner">Site context could not load. The allowed space is shown on plain ground.</div>}
      <ZoneBanner />
      <ErrorBoundary>
        <div className="body">
          <div className="stage">
            <MapView tokens={MAP} onSiteError={() => setSiteFailed(true)} />
            <Toolbar />
            <Problems />
            <HeightsLegend />
          </div>
          <Panel />
        </div>
      </ErrorBoundary>
    </div>
  );
}
