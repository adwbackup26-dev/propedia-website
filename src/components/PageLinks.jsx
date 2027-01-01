// The other pages of the site. Shown under the search bar, and again at the end of the page, above the legal text.
import React from 'react';
import { Link } from 'react-router-dom';

export default function PageLinks({ end }) {
  return (
    <nav className={end ? 'pages pages--end' : 'pages'} aria-label={end ? 'More on Propedia' : 'Pages'}>
      <Link to="/finds" className="pages__hot">Hot Picks</Link>
      <a href="/qna">Questions</a>
      <a href="/consult">Free consult</a>
      <a href="/anirudha">About</a>
    </nav>
  );
}
