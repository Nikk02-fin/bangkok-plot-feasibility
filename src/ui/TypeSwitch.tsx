// Condo or office: the two building types the rules are read for.
import { app, useApp } from '../state/app';

export function TypeSwitch() {
  const type = useApp((s) => s.input.type);
  return (
    <fieldset className="segmented" aria-label="Building type">
      {(['condo', 'office'] as const).map((t) => (
        <button key={t} type="button" aria-pressed={type === t} onClick={() => app.getState().setInput({ type: t })}>{t === 'condo' ? 'Condo' : 'Office'}</button>
      ))}
    </fieldset>
  );
}
