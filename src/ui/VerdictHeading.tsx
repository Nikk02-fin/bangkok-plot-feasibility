// The verdict: the panel's main heading. A screen reader hears it once it has held still for a second.
import { useEffect, useState } from 'react';

/**
 * The verdict sentence: the page's main heading. A screen reader hears it once it has held still for a second,
 * not on every frame of a corner drag.
 */
export function Verdict({ text, className }: { text: string; className: string }) {
  const [said, setSaid] = useState(text);
  useEffect(() => {
    const t = setTimeout(() => setSaid(text), 1000);
    return () => clearTimeout(t);
  }, [text]);
  return (
    <>
      <h1 className={className}>{text}</h1>
      <p className="sr-only" aria-live="polite" data-testid="verdict-live">{said}</p>
    </>
  );
}
