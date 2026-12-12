// Hero layout: the rules in a drawer from the right, closed by default. The tab sits with the map's top-right
// controls; the drawer itself is a direct child of the stage so it stacks above the answer cards.
import { useEffect, useRef } from 'react';
import { ui, useUi } from '../state/app';
import { RulesTable } from './RulesTable';

export function RulesTab() {
  const open = useUi((s) => s.rulesOpen);
  return <button type="button" className="btn rules-tab" aria-expanded={open} aria-controls="rules-drawer" onClick={() => ui.setState({ rulesOpen: !open })}>Rules and clauses</button>;
}

export function RulesDrawer() {
  const open = useUi((s) => s.rulesOpen);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return undefined;
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') ui.setState({ rulesOpen: false }); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);
  return (
    <aside id="rules-drawer" className="drawer" aria-label="Rules that apply" hidden={!open}>
      <div className="drawer-head">
        <h2 className="drawer-title">Rules that apply</h2>
        <button ref={close} type="button" className="btn" onClick={() => ui.setState({ rulesOpen: false })}>Close</button>
      </div>
      <RulesTable />
    </aside>
  );
}
