// The pop-up panel used by "Book a tour" and "Share". Escape or a tap outside closes it.
import React, { useEffect, useRef } from 'react';

export default function Sheet({ title, onClose, children }) {
  const box = useRef(null);
  useEffect(() => {
    const before = document.activeElement;
    box.current?.focus();
    const key = e => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; before?.focus?.(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="tour-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="tour-sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabIndex={-1} ref={box}>
        <header>
          <h2 id="sheet-title">{title}</h2>
          <button onClick={onClose} aria-label="Close">×</button>
        </header>
        {children}
      </div>
    </div>
  );
}
