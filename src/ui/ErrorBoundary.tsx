// Last line of defence: a rendering error shows a plain message instead of a blank page.
import { Component, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error(error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="crashed" role="alert" data-crashed="">
        <p className="crashed-title">This plot could not be shown.</p>
        <p>The plot is saved in the page link: reload the page.</p>
        <button type="button" className="btn btn-primary" onClick={() => location.reload()}>Reload</button>
      </div>
    );
  }
}

/** Around the map only: a 3D failure leaves the panel and its numbers working. */
export class MapBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error(error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <div className="map"><output className="map-off">3D map unavailable on this device. Every number in the panel still works.</output></div>;
  }
}
