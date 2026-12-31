// propedia.ca/finds: every curated list on one page, with how many homes each has right now.
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SchoolNote from '../components/SchoolNote.jsx';
import SiteLegal from '../components/SiteLegal.jsx';
import { FINDS_META, PRICE_FINDS, SCHOOL_CITIES, SCHOOL_FINDS } from '../../lib/finds.js';
import { SITE } from '../../lib/seo.js';
import '../styles/listings.css';
import '../styles/finds.css';

const money = n => `$${n.toLocaleString('en-CA')}`;
const id = city => `schools-${city.toLowerCase().replace(/\s+/g, '-')}`;

export default function FindsPage() {
  const [counts, setCounts] = useState({});
  useEffect(() => {
    let live = true;
    document.title = FINDS_META.title;
    window.scrollTo(0, 0);
    fetch('/api/listings?counts=finds').then(r => (r.ok ? r.json() : {})).then(d => live && setCounts(d.counts || {})).catch(() => {});
    return () => { live = false; document.title = SITE.title; };
  }, []);
  const n = (f, k) => counts[f.slug]?.[k];

  return (
    <div className="finds">
      <header className="cmp-head finds-head"><Link to="/" className="wordmark">Propedia</Link><Link to="/" className="finds-back">Search all homes</Link></header>
      <main className="finds-main">
        <h1>The homes worth hunting for</h1>
        <p className="finds-lead">Hand-built searches for Peel and Halton. New homes join as they are listed, and sold or leased homes drop out.</p>

        <div className="finds-prices">
          {PRICE_FINDS.map(f => (
            <Link key={f.slug} to={`/finds/${f.slug}`} className="find-price">
              <span className="find-price__top">{f.short}</span>
              <span className="find-price__big"><small>under</small>{money(f.price)}</span>
              <span className="find-price__why">{f.why}</span>
              <span className="find-price__go">{n(f, 'sale') === undefined ? 'See the homes' : n(f, 'sale') === 1 ? 'See the 1 home' : `See all ${n(f, 'sale')} homes`}</span>
            </Link>
          ))}
        </div>

        <h2>Near highly rated high schools</h2>
        <p className="finds-lead">Homes in the neighbourhood around each school, at any price, for sale or for lease.</p>
        <nav className="finds-cities" aria-label="Choose a city">{SCHOOL_CITIES.map(c => <a key={c} href={`#${id(c)}`}>{c}</a>)}</nav>
        <div className="finds-schools">
          {SCHOOL_CITIES.map(c => (
            <section key={c} id={id(c)}>
              <h3>{c}</h3>
              <ul>
                {SCHOOL_FINDS.filter(f => f.city === c).map(f => (
                  <li key={f.slug}>
                    <p><strong>{f.school}</strong><span>{f.area}</span></p>
                    <div>
                      <Link to={`/finds/${f.slug}`} aria-label={`Homes for sale near ${f.school}`}><b>{n(f, 'sale') ?? ''}</b> For sale</Link>
                      <Link to={`/finds/${f.slug}?for=lease`} aria-label={`Homes for lease near ${f.school}`}><b>{n(f, 'lease') ?? ''}</b> For lease</Link>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <SchoolNote/>
        <SiteLegal/>
      </main>
    </div>
  );
}
