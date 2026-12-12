import { useEffect, useMemo, useState } from 'react';
import { MapView } from './map/MapView';
import { DEMO_ORIGIN, DEMO_PLOT, demoPlotLngLat, offsetLngLat, workedExampleWedge } from './map/wedge';
import { Panel } from './ui/Panel';
import { DIRECTIONS, directionFromUrl } from './ui/tokens';
import './ui/tokens.css';
import './app.css';

const COMMIT = (import.meta.env.VITE_COMMIT as string | undefined) ?? 'local';
const ROAD_M = 16;

export function App() {
  const direction = DIRECTIONS[directionFromUrl(window.location.search)];
  const [siteFailed, setSiteFailed] = useState(false);
  const envelope = useMemo(() => workedExampleWedge(ROAD_M), []);
  const plot = useMemo(() => demoPlotLngLat(), []);
  useEffect(() => {
    document.documentElement.dataset.direction = direction.id;
    window.__wedge = workedExampleWedge;
  }, [direction.id]);
  useEffect(() => { window.__camera = camera; });
  const camera = {
    center: offsetLngLat(DEMO_ORIGIN, DEMO_PLOT.widthM / 2, DEMO_PLOT.depthM / 2 + 30),
    zoom: 17.05, pitch: 60, bearing: -28,
  };
  return (
    <div className="app">
      <header className="bar">
        <span className="brand">Plot feasibility</span>
        <span className="bar-plot">Worked example · {(DEMO_PLOT.widthM * DEMO_PLOT.depthM).toLocaleString('en-US')} m²</span>
        <span className="chip">ย.10-4 (approximate)</span>
        <span data-testid="commit" className="commit">Build {COMMIT.slice(0, 7)}</span>
      </header>
      {siteFailed && <div role="alert" className="banner">Site context could not load. The allowed space is shown on plain ground.</div>}
      <div className="body">
        <MapView key={direction.id} tokens={direction.map} envelope={envelope} plot={plot} camera={camera}
          onSiteError={() => setSiteFailed(true)} />
        <Panel widthM={DEMO_PLOT.widthM} depthM={DEMO_PLOT.depthM} roadWidthM={ROAD_M} />
      </div>
    </div>
  );
}
