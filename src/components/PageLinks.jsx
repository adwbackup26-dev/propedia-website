// The other pages of the site, at the end of the page, above the legal text.
import React from 'react';
import { Link } from 'react-router-dom';

export default function PageLinks() {
  return (
    <nav className="pages" aria-label="More on Propedia">
      <Link to="/finds" className="pages__hot">Hot Picks</Link>
      <a href="/qna">Questions</a>
      <a href="/consult">Free consult</a>
      <a href="/anirudha">About</a>
    </nav>
  );
}
