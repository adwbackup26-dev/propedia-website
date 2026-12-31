import React from 'react';

const SHOWN = 5;
/** Up to five dots that show there are more photos to swipe to. A smaller dot at an end means more photos that way. Only a sign, not a button. */
export default function PhotoDots({ index, count }) {
  if (count < 2) return null;
  const n = Math.min(SHOWN, count), first = Math.max(0, Math.min(index - 2, count - n));
  return (
    <span className="photo-dots" aria-hidden="true">
      {Array.from({ length: n }, (_, k) => {
        const i = first + k, more = (k === 0 && first > 0) || (k === n - 1 && first + n < count);
        return <i key={k} className={i === index ? 'is-on' : more ? 'is-end' : ''}/>;
      })}
    </span>
  );
}
