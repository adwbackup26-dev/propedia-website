// propedia.ca/finds/<name>: one curated list, always read fresh from TRREB.
import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import BackButton from '../components/BackButton.jsx';
import ListingCard, { ListingCardSkeleton } from '../components/ListingCard.jsx';
import Pagination from '../components/Pagination.jsx';
import SchoolNote from '../components/SchoolNote.jsx';
import SelectAll from '../components/SelectAll.jsx';
import SiteLegal from '../components/SiteLegal.jsx';
import TourBar from '../components/TourBar.jsx';
import { DEFAULT_FILTERS, useClearOnNewSearch, useCompare, useListings } from '../hooks/useListings.js';
import CityScene from '../components/CityScene.jsx';
import { sceneFor } from '../utils/cityScenes.js';
import AlertSheet from '../components/AlertSheet.jsx';
import { findBySlug, searchFor } from '../../lib/finds.js';
import { SITE } from '../../lib/seo.js';
import '../styles/listings.css';
import '../styles/finds.css';
import Wordmark from '../components/Wordmark.jsx';

export default function FindPage() {
  const { slug } = useParams();
  const [sp] = useSearchParams();
  const find = findBySlug(slug), lease = !!find?.school && sp.get('for') === 'lease';
  if (!find) return (
    <div className="finds"><Head/><main className="finds-main"><h1>This list doesn't exist</h1><p className="finds-lead">It may have been renamed. All the current lists are on one page.</p><Link className="available-btn finds-one" to="/finds">See all finds</Link></main></div>
  );
  return <List key={`${slug}${lease}`} find={find} lease={lease}/>;
}

const Head = () => <header className="cmp-head finds-head"><Wordmark/><BackButton to="/finds"/></header>;

function List({ find, lease }) {
  const { listings, total, pages, page, loading, error, applied, applyWith, fetchAll, goToPage } = useListings({ ...DEFAULT_FILTERS, ...searchFor(find, lease ? 'For Lease' : 'For Sale') });
  const { saved, full, toggleSave, isSaved, addAll, removeAll, clearAll } = useCompare();
  const last = useClearOnNewSearch(applied, { saved, addAll, clearAll });
  const [told, setTold] = useState(''), [alerts, setAlerts] = useState(false);
  useEffect(() => { document.title = `${find.title} | Propedia`; window.scrollTo(0, 0); return () => { document.title = SITE.title; }; }, [find]);

  const share = async () => {
    const url = `${/(^|\.)propedia\.ca$/.test(window.location.hostname) ? 'https://propedia.ca' : window.location.origin}/finds/${find.slug}${lease ? '?for=lease' : ''}`;
    if (navigator.share) { try { await navigator.share({ title: find.title, url }); } catch { /* closed without sharing */ } return; }
    try { await navigator.clipboard.writeText(url); setTold('Link copied'); } catch { setTold(url); }
  };
  const what = lease ? 'for lease' : 'for sale';

  return (
    <div className="finds">
      <Head/>
      <div className="find-top">
        <CityScene scene={sceneFor(find.place || find.city)} light="dusk" view="0 150 400 310"/>
        <div>
          <h1>{find.title}</h1>
          <p>{find.why}</p>
          <div className="find-tools">
            {find.school && <nav className="find-tabs" aria-label="For sale or for lease">
              <Link to={`/finds/${find.slug}`} replace aria-current={lease ? undefined : 'page'}>For sale</Link>
              <Link to={`/finds/${find.slug}?for=lease`} replace aria-current={lease ? 'page' : undefined}>For lease</Link>
            </nav>}
            <button className="available-btn find-alert" onClick={() => setAlerts(true)}>Email me new homes</button>
            <button className="find-share" onClick={share}>Share this list</button>
          </div>
          {told && <p role="status">{told}</p>}
        </div>
      </div>
      <main className="listings-main">
        <div className="listings-toolbar">
          <h2 className="listings-count">{loading ? 'Finding homes…' : error ? 'Homes could not load' : `${total.toLocaleString('en-CA')} home${total === 1 ? '' : 's'} ${what}, newest first`}</h2>
          {!loading && !error && total > 1 && <SelectAll total={total} fetchAll={fetchAll} isSaved={isSaved} addAll={addAll} removeAll={removeAll}/>}
        </div>
        {error && !loading ? (
          <div className="listings-empty" role="alert"><h2>We can't reach the listings</h2><p>Please try again in a minute.</p><button className="reset-btn" onClick={() => applyWith({})}>Try again</button></div>
        ) : (
          <div className="listings-grid" aria-busy={loading}>
            {loading ? Array.from({ length: 6 }, (_, i) => <ListingCardSkeleton key={i}/>)
              : !listings.length ? <div className="listings-empty"><h2>Nothing here today</h2><p>New homes show up here as soon as they are listed.</p><Link className="reset-btn finds-one" to="/finds">See the other Hot Picks</Link></div>
              : listings.map(l => <ListingCard key={l.ListingKey} listing={l} isSaved={isSaved(l.ListingKey)} onSave={toggleSave}/>)}
          </div>
        )}
        {!loading && !error && <Pagination page={page} pages={pages} onPageChange={goToPage}/>}
        {find.school && <SchoolNote city={find.city}/>}
        <SiteLegal/>
      </main>
      {alerts && <AlertSheet find={find} lease={lease} onClose={() => setAlerts(false)}/>}
      <TourBar saved={saved} full={full} onRemove={toggleSave} onClear={clearAll} last={last}/>
    </div>
  );
}
