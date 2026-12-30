// One short link for a list of homes. The longer link works straight away and needs no storage,
// so there is always a working link, even if the short one cannot be made.
import { useEffect, useState } from 'react';

const site = () => (/(^|\.)propedia\.ca$/.test(window.location.hostname) ? 'https://propedia.ca' : window.location.origin);

export function useShareLink(homes) {
  const keys = homes.map(l => l.ListingKey).join('.');
  const [made, setMade] = useState({ keys: '', code: '' });
  useEffect(() => {
    if (!keys) return undefined;
    let live = true;
    fetch('/api/links', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ keys: keys.split('.') }), signal: AbortSignal.timeout?.(8000) })
      .then(r => (r.ok ? r.json() : null)).catch(() => null)
      .then(d => live && setMade({ keys, code: d?.code || keys }));
    return () => { live = false; };
  }, [keys]);
  const ready = made.keys === keys;
  return { link: `${site()}/h/${ready ? made.code : keys}`, ready };
}
