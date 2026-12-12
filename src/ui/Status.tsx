// Status shown as a glyph and a word in a status colour: never colour alone, never the accent.
import { CONFIDENCE, STATUS, type StatusKind } from './tokens';

export function StatusMark({ kind }: { kind: StatusKind }) {
  const s = STATUS[kind];
  return (
    <span className={`status status-${kind}`}>
      <span aria-hidden="true" className="status-glyph">{s.glyph}</span>
      {s.word}
    </span>
  );
}

export function ConfidenceMark({ level }: { level: 'high' | 'medium' }) {
  return <span className={`conf conf-${level}`} role="img" aria-label={CONFIDENCE[level].word} title={CONFIDENCE[level].word} />;
}
