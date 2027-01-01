// propedia.ca/finds: every curated list on one page, with how many homes each has right now.
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import BackButton from '../components/BackButton.jsx';
import CityScene from '../components/CityScene.jsx';
import SchoolNote from '../components/SchoolNote.jsx';
import SiteLegal from '../components/SiteLegal.jsx';
import { isDaylight, sceneFor } from '../utils/cityScenes.js';
import { FINDS_META, PRICE_FINDS, SCHOOL_CITIES, SCHOOL_FINDS } from '../../lib/finds.js';
import { SITE } from '../../lib/seo.js';
import '../styles/listings.css';
import '../styles/finds.css';
import Wordmark from '../components/Wordmark.jsx';

const money = n => `$${n.toLocaleString('en-CA')}`;
const slug = city => city.toLowerCase().replace(/\s+/g, '-');
const schools = city => SCHOOL_FINDS.filter(f => f.city === city);
// The best part of each drawing for a small, tall card
const VIEWS = { mississauga: '64 128 260 326', brampton: '70 128 260 326', caledon: '110 148 260 326', oakville: '66 138 260 326', burlington: '70 148 260 326', milton: '140 148 260 326', 'halton-hills': '66 128 260 326' };

export default function FindsPage() {
  const [counts, setCounts] = useState({});
  const [city, setCity] = useState(() => SCHOOL_CITIES.find(c => `#${slug(c)}` === window.location.hash) || SCHOOL_CITIES[0]);
  const tabs = useRef(null);
  useEffect(() => {
    let live = true;
    document.title = FINDS_META.title;
    if (!window.location.hash) window.scrollTo(0, 0); else document.getElementById('schools')?.scrollIntoView();
    fetch('/api/listings?counts=finds').then(r => (r.ok ? r.json() : {})).then(d => live && setCounts(d.counts || {})).catch(() => {});
    return () => { live = false; document.title = SITE.title; };
  }, []);
  const n = (f, k) => counts[f.slug]?.[k];
  // Coming back from a list, or sharing the page, opens the same city
  const pick = (c, focus) => {
    setCity(c); window.history.replaceState(window.history.state, '', `#${slug(c)}`);
    const tab = tabs.current?.querySelector(`#tab-${slug(c)}`), row = tabs.current;
    if (tab && row) row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.clientWidth) / 2, behavior: 'smooth' });
    if (focus) tab?.focus({ preventScroll: true });
  };
  const keys = e => {
    const i = SCHOOL_CITIES.indexOf(city), all = SCHOOL_CITIES.length, to = { ArrowRight: (i + 1) % all, ArrowLeft: (i + all - 1) % all, Home: 0, End: all - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); pick(SCHOOL_CITIES[to], true); }
  };

  return (
    <div className="finds">
      <div className="finds-hero">
        <CityScene scene="panorama" view="0 0 1200 500"/>
        <header className="cmp-head finds-head"><Wordmark/><BackButton/></header>
        <div className="finds-hero__words">
          <h1>Hot Picks: homes worth hunting for</h1>
          <p>Hand-built searches for Peel and Halton. New homes join as they are listed, sold ones drop out.</p>
        </div>
      </div>

      <main className="finds-main">
        <h2 className="finds-first">Freeholds at prices people don't expect</h2>
        <div className="finds-prices">
          {PRICE_FINDS.map(f => {
            const scene = sceneFor(f.place), count = n(f, 'sale');
            return (
              <Link key={f.slug} to={`/finds/${f.slug}`} className={`poster${isDaylight(scene) ? ' poster--day' : ''}`}>
                <CityScene scene={scene}/>
                <span className="poster__words"><span className="poster__place">{f.place}</span><span className="poster__price"><small>Freeholds under</small>{money(f.price)}</span></span>
                <span className="poster__go">{count === undefined ? 'See the homes' : count === 1 ? 'See the 1 home' : `See all ${count} homes`}</span>
              </Link>
            );
          })}
        </div>

        <section id="schools" className="finds-schools">
          <h2>Live near a highly rated high school</h2>
          <p className="finds-lead">Pick a city. Every price, for sale or for lease, in the neighbourhood around each school.</p>
          <div className="cities" role="tablist" aria-label="City" ref={tabs} onKeyDown={keys}>
            {SCHOOL_CITIES.map(c => {
              const scene = sceneFor(c), many = schools(c).length;
              return (
                <button key={c} type="button" role="tab" id={`tab-${slug(c)}`} aria-controls={`list-${slug(c)}`} aria-selected={c === city} tabIndex={c === city ? 0 : -1} className={`city${isDaylight(scene) ? ' city--day' : ''}`} onClick={() => pick(c)}>
                  <CityScene scene={scene} view={VIEWS[scene]}/>
                  <span><b>{c}</b>{many} school{many === 1 ? '' : 's'}</span>
                </button>
              );
            })}
          </div>
          {SCHOOL_CITIES.map(c => (
            <div key={c} role="tabpanel" id={`list-${slug(c)}`} aria-labelledby={`tab-${slug(c)}`} hidden={c !== city} className="school-list">
              <h3>{c}</h3>
              <ul>
                {schools(c).map(f => (
                  <li key={f.slug}>
                    <p><strong>{f.school}</strong><span>{f.area}</span></p>
                    <div>
                      <Link to={`/finds/${f.slug}`} aria-label={`${n(f, 'sale') ?? ''} homes for sale near ${f.school}`}><b>{n(f, 'sale') ?? '–'}</b>For sale</Link>
                      <Link to={`/finds/${f.slug}?for=lease`} aria-label={`${n(f, 'lease') ?? ''} homes for lease near ${f.school}`}><b>{n(f, 'lease') ?? '–'}</b>For lease</Link>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <SchoolNote city={city}/>
        </section>
        <SiteLegal/>
      </main>
    </div>
  );
}
