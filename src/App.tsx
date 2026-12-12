import { useEffect, useMemo, useState } from 'react';
import { MapView } from './map/MapView';
import { workedExampleWedge } from './map/wedge';
import './app.css';

const COMMIT = (import.meta.env.VITE_COMMIT as string | undefined) ?? 'local';

export function App() {
  const [siteFailed, setSiteFailed] = useState(false);
  const envelope = useMemo(() => workedExampleWedge(16), []);
  useEffect(() => { window.__wedge = workedExampleWedge; }, []);
  return (
    <div className="app">
      <header className="bar">
        <h1>Bangkok plot feasibility</h1>
        <span>Zone ย.10, Bangkok Comprehensive Plan B.E. 2556</span>
        <span data-testid="commit" className="commit">Build {COMMIT.slice(0, 7)}</span>
      </header>
      {siteFailed && <div role="alert" className="banner">Site context could not load. The allowed space is shown on plain ground.</div>}
      <MapView envelope={envelope} onSiteError={() => setSiteFailed(true)} />
    </div>
  );
}
