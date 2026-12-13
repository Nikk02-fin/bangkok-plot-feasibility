import { useEffect, useState } from 'react';
import { workedExampleWedge } from './map/wedge';
import { BLOCK_NAME } from './site/zone';
import { syncLink, syncPlannedPreset, ui, useApp, useUi } from './state/app';
import { CopyLink } from './ui/CopyLink';
import { PrintReport } from './ui/report/PrintReport';
import { ReportButton } from './ui/report/ReportButton';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { Report } from './ui/layout/Report';
import { zoneText } from './ui/messages';
import './ui/tokens.css';
import './app.css';

const COMMIT = (import.meta.env.VITE_COMMIT as string | undefined) ?? 'local';

function ZoneBanner() {
  const inside = useApp((s) => s.result.zone.inside);
  const corners = useApp((s) => s.input.ringLngLat.length);
  const text = corners > 0 ? zoneText(inside) : null;
  return text ? <div role="alert" className="banner banner-whatif">{text}</div> : null;
}

function LinkNote() {
  const show = useUi((s) => s.linkNote);
  if (!show) return null;
  return (
    <div role="alert" className="banner banner-link">
      This link couldn't be read. Showing an example plot instead.
      <button type="button" className="banner-close" aria-label="Dismiss" onClick={() => ui.setState({ linkNote: false })}>✕</button>
    </div>
  );
}

export function App() {
  const [siteFailed, setSiteFailed] = useState(false);
  useEffect(() => syncLink(), []);
  useEffect(() => syncPlannedPreset(), []);
  useEffect(() => { window.__wedge = workedExampleWedge; }, []); // perf hook (tests/perf/orbit.spec.ts)
  return (
    <>
    <div className="app">
      <header className="bar">
        <span className="brand">Plot feasibility</span>
        <span data-testid="zone-badge" className="chip">{BLOCK_NAME} (approximate)</span>
        <span className="bar-plot">Bangkok</span>
        <span className="bar-end">
          <ReportButton />
          <CopyLink />
          <span data-testid="commit" className="commit">Build {COMMIT.slice(0, 7)}</span>
        </span>
      </header>
      {siteFailed && <div role="alert" className="banner">Site context could not load. The allowed space is shown on plain ground.</div>}
      <LinkNote />
      <ZoneBanner />
      <main className="main">
        <ErrorBoundary>
          <Report onSiteError={() => setSiteFailed(true)} />
        </ErrorBoundary>
      </main>
    </div>
    <PrintReport />
    </>
  );
}
