import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { WORDMARK } from '../../lib/wordmark.js';
import '../styles/wordmark.css';

/** The first time in a visit it makes its entrance, after the opening has lifted. Later pages only get the small hop. */
function entrance() {
  try { if (sessionStorage.getItem('pw')) return ''; sessionStorage.setItem('pw', '1'); } catch { return ''; }
  return ` is-first" style="--w:${document.getElementById('opening') ? '1.7s' : '.2s'}`;
}
export default function Wordmark() {
  const [html] = useState(() => ({ __html: WORDMARK.replace('class="pw"', `class="pw${entrance()}"`) }));
  return <Link to="/" className="wordmark" dangerouslySetInnerHTML={html}/>;
}
