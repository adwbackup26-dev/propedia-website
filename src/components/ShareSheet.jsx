// Send the selected homes to anyone as one link: WhatsApp, text, email or copy.
import React, { useState } from 'react';
import Sheet from './Sheet.jsx';
import { useShareLink } from '../hooks/useShareLink.js';

export default function ShareSheet({ homes, onClose }) {
  const { link, ready } = useShareLink(homes);
  const [copied, setCopied] = useState('');
  const n    = homes.length;
  const text = n === 1 ? `Here is a home to look at: ${link}` : `Here are ${n} homes to look at: ${link}`;
  const enc  = encodeURIComponent;
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied('Link copied'); }
    catch { setCopied('Press and hold the link above to copy it'); }
  };
  return (
    <Sheet title={`Share ${n} home${n === 1 ? '' : 's'}`} onClose={onClose}>
      <div className="tour-body share-body">
        <p>Anyone with this link sees these homes with photos, prices and details, always up to date.</p>
        <p className="share-link" aria-live="polite">{ready ? link : 'Making your link…'}</p>
        <button className="available-btn" onClick={copy} disabled={!ready}>{copied === 'Link copied' ? copied : 'Copy link'}</button>
        {copied && copied !== 'Link copied' && <p role="status">{copied}</p>}
        <div className="share-ways" aria-busy={!ready}>
          <a className="available-btn available-btn--quiet" href={`https://wa.me/?text=${enc(text)}`} target="_blank" rel="noopener noreferrer"><i className="ti ti-brand-whatsapp" aria-hidden="true"/>WhatsApp</a>
          <a className="available-btn available-btn--quiet" href={`sms:?&body=${enc(text)}`}>Text</a>
          <a className="available-btn available-btn--quiet" href={`mailto:?subject=${enc(n === 1 ? 'A home to look at' : `${n} homes to look at`)}&body=${enc(text)}`}><i className="ti ti-mail" aria-hidden="true"/>Email</a>
        </div>
      </div>
    </Sheet>
  );
}
