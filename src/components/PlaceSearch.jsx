// Search box with place suggestions, used on the map.

import React, { useEffect, useRef, useState } from 'react';
import { resolvePlace, suggestPlaces } from '../utils/places.js';

export default function PlaceSearch({ value, onPick }) {
  const [text, setText] = useState(value);
  const [open, setOpen] = useState(false);
  const [idx, setIdx]   = useState(-1);
  const wrap = useRef(null);
  const list = suggestPlaces(text);

  useEffect(() => { setText(value); }, [value]);
  useEffect(() => {
    const h = e => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', h);
    return () => document.removeEventListener('pointerdown', h);
  }, []);

  const pick = p => { setOpen(false); setIdx(-1); setText(p.label); onPick(p); };
  const onKey = e => {
    if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'ArrowDown' && list.length) { e.preventDefault(); setOpen(true); setIdx(i => Math.min(i + 1, list.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx(i => Math.max(i - 1, -1)); }
  };

  return (
    <form ref={wrap} className="ps" role="search" onSubmit={e => { e.preventDefault(); pick(open && list[idx] ? list[idx] : resolvePlace(text)); }}>
      <input type="search" value={text} placeholder="City, neighbourhood or street" aria-label="Search the map" autoComplete="off"
        onChange={e => { setText(e.target.value); setOpen(true); setIdx(-1); }} onKeyDown={onKey}/>
      {open && list.length > 0 && (
        <ul className="ps-list">
          {list.map((p, i) => (
            <li key={`${p.type}-${p.key}`}>
              <button type="button" className={i === idx ? 'on' : ''} onClick={() => pick(p)}>
                <span>{p.label}</span><small>{p.city || p.display}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
