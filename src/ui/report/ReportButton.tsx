// "Download report (PDF)": take a picture of the 3D view, lay out the report, then open the browser's print dialog,
// where the user saves it as a PDF. The report leaves the page once printing is over.
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { snapshot } from '../../map/snapshot';
import { ui } from '../../state/app';

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

export function ReportButton() {
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const done = () => ui.setState({ report: null });
    // The browser's own print (Ctrl+P, Cmd+P) prints the report too, without the 3D picture: there is no frame to
    // capture it from inside 'beforeprint'.
    const before = () => { if (!ui.getState().report) flushSync(() => ui.setState({ report: { at: Date.now(), img: null } })); };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', done);
    return () => { window.removeEventListener('beforeprint', before); window.removeEventListener('afterprint', done); };
  }, []);
  const print = async () => {
    setBusy(true);
    const img = await snapshot();
    ui.setState({ report: { at: Date.now(), img } });
    await frame();
    await frame();
    const pic = document.querySelector<HTMLImageElement>('.report-map');
    if (pic) await pic.decode().catch(() => undefined);
    setBusy(false);
    window.print();
  };
  return (
    <button type="button" className="btn" onClick={() => void print()} disabled={busy} aria-busy={busy} aria-label="Download report (PDF)">
      <span className="wide" aria-hidden="true">{busy ? 'Preparing report' : 'Download report (PDF)'}</span>
      <span className="narrow" aria-hidden="true">{busy ? 'Preparing' : 'PDF'}</span>
    </button>
  );
}
