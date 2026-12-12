import { useEffect, useState } from 'react';
import { workedExampleWedge } from './map/wedge';
import { BLOCK_NAME } from './site/zone';
import { syncLink, ui, useApp, useUi } from './state/app';
import { CopyLink } from './ui/CopyLink';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { Hero } from './ui/layout/Hero';
import { Report } from './ui/layout/Report';
import { zoneText } from './ui/messages';
import './ui/tokens.css';
import './app.css';

const COMMIT = (import.meta.env.VITE_COMMIT as string | undefined) ?? 'local';
/** Two layouts until the candidate picks one (docs/plan.md Task M4.3): ?layout=hero or the report (default). */
const LAYOUT = typeof location !== 'undefined' && new URLSearchParams(location.search).get('layout') === 'hero' ? 'hero' : 'report';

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
  useEffect(() => { window.__wedge = workedExampleWedge; }, []); // perf hook (tests/perf/orbit.spec.ts)
  const Layout = LAYOUT === 'hero' ? Hero : Report;
  return (
    <div className={`app layout-${LAYOUT}`}>
      <header className="bar">
        <h1 className="brand">Plot feasibility</h1>
        <span data-testid="zone-badge" className="chip">{BLOCK_NAME} (approximate)</span>
        <span className="bar-plot">Bangkok</span>
        <span className="bar-end">
          <CopyLink />
          <span data-testid="commit" className="commit">Build {COMMIT.slice(0, 7)}</span>
        </span>
      </header>
      {siteFailed && <div role="alert" className="banner">Site context could not load. The allowed space is shown on plain ground.</div>}
      <LinkNote />
      <ZoneBanner />
      <ErrorBoundary>
        <Layout onSiteError={() => setSiteFailed(true)} />
      </ErrorBoundary>
    </div>
  );
}
