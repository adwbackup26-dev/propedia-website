import React from 'react';
import '../styles/tour.css';

export default function SelectButton({ on, onToggle, address }) {
  return (
    <button type="button" className="select-btn" aria-pressed={on} aria-label={`Select ${address} for a tour`}
      onClick={e => { e.preventDefault(); e.stopPropagation(); onToggle(); }} onKeyDown={e => e.stopPropagation()}>
      <i aria-hidden="true"><svg width="11" height="9" viewBox="0 0 11 9" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 4.5l3 3L10 1"/></svg></i>
      {on ? 'Selected' : 'Select'}
    </button>
  );
}
