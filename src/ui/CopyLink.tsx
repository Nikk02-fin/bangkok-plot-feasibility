// "Copy link": the current input as a link, written now (the address bar's hash lags by up to 400 ms).
// If the clipboard is refused, the link is shown selected so it can be copied by hand.
import { useEffect, useRef, useState } from 'react';
import { app, ui } from '../state/app';
import { encodeHash } from '../state/url';

export function shareUrl(): string {
  return `${location.origin}${location.pathname}${encodeHash(app.getState().input, ui.getState().tab, ui.getState().plannedSource === 'typed', ui.getState().view)}`;
}

export function CopyLink() {
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle');
  const [url, setUrl] = useState('');
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (state === 'copied') { const t = setTimeout(() => setState('idle'), 2000); return () => clearTimeout(t); }
    if (state === 'manual') field.current?.select();
    return undefined;
  }, [state]);
  const copy = async () => {
    const u = shareUrl();
    setUrl(u);
    try { await navigator.clipboard.writeText(u); setState('copied'); } catch { setState('manual'); }
  };
  return (
    <span className="copy-link">
      <button type="button" className="btn" onClick={copy}>{state === 'copied' ? 'Copied' : 'Copy link'}</button>
      {state === 'manual' && (
        <input ref={field} className="copy-field" aria-label="Share link" readOnly value={url} onBlur={() => setState('idle')} />
      )}
    </span>
  );
}
