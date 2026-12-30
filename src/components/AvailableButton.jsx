// "Is it available?" on a single home's page. Opens the same form as Book a tour, so the person's
// details are saved to the leads sheet before WhatsApp or text opens.

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { TourSheet } from './TourBar.jsx';
import { formatAddress } from '../utils/format.js';

export default function AvailableButton({ listing }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="available-btn" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`Ask if ${formatAddress(listing)} is available`}>
        Is it available?
      </button>
      {/* Drawn at the end of the page: the button can sit inside a bar that would trap the panel */}
      {open && createPortal(<TourSheet ask="available" homes={[listing]} onClose={() => setOpen(false)}/>, document.body)}
    </>
  );
}
