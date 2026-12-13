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
