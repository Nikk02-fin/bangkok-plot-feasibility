// The rules that apply, with their clauses and confidence. Never the first thing on screen.
import { PLAN_NAME } from '../engine/rules';
import { useApp } from '../state/app';
import { ConfidenceMark } from './Status';
import { CONFIDENCE } from './tokens';

export function RulesTable() {
  const rows = useApp((s) => s.result.rows).filter((r) => r.applies && r.enabled && r.id !== 'bma.highrise' && r.id !== 'bma.xl');
  return (
    <div className="rules-tab">
      <table className="rules">
        <thead><tr><th>Rule</th><th>Allowed</th><th>Clause</th></tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className={row.binding ? 'is-binding' : undefined}>
              <td><ConfidenceMark level={row.confidence} />{row.label}</td>
              <td>{row.value}{row.binding && <span className="tag">binding</span>}</td>
              <td className="clause">{row.clause}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="legend"><span><ConfidenceMark level="high" />{CONFIDENCE.high.word}</span><span><ConfidenceMark level="medium" />{CONFIDENCE.medium.word}</span></p>
      <p className="fineprint">{PLAN_NAME} Zone block traced by us, approximate.</p>
    </div>
  );
}
