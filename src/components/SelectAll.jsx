// Selects every home in the current search, on all its pages, up to the limit.
import React, { useState } from 'react';
import { MAX_PICKS } from '../hooks/useListings.js';

const count = n => n.toLocaleString('en-CA');

export default function SelectAll({ total, fetchAll, isSaved, addAll, removeAll }) {
  const [keys, setKeys] = useState([]);   // what this button selected, so it can undo exactly that
  const [state, setState] = useState('');
  const on = keys.length > 0 && keys.some(isSaved);

  const press = async () => {
    if (on) { removeAll(keys); setKeys([]); return; }
    setState('busy');
    try {
      const homes = await fetchAll(MAX_PICKS);
      // Homes picked one by one before this stay selected when he taps Unselect
      const all = homes.map(h => h.ListingKey), fresh = all.filter(k => !isSaved(k));
      setKeys(fresh.length ? fresh : all);
      addAll(homes); setState('');
    } catch { setState('error'); }
  };
  return <>
    <button type="button" className="select-all" aria-pressed={on} aria-label={on ? 'Unselect these homes' : total > MAX_PICKS ? `Select the first ${MAX_PICKS} of ${count(total)} homes` : `Select all ${count(total)} homes`} disabled={state === 'busy'} onClick={press}>
      <i className={`ti ti-${on ? 'x' : 'check'}`} aria-hidden="true"/>
      {state === 'busy' ? 'Selecting…' : on ? 'Unselect' : total > MAX_PICKS ? <span>Select<span className="wide-only"> first</span> {MAX_PICKS}</span> : `Select all ${count(total)}`}
    </button>
    {state === 'error' && <p className="select-all__err" role="alert">We could not select the homes. Please try again.</p>}
  </>;
}
