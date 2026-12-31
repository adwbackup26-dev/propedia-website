// propedia.ca/h/<code>: the homes someone picked, opened from one link.
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ListingCard, { ListingCardSkeleton } from '../components/ListingCard.jsx';
import ListingNotice from '../components/ListingNotice.jsx';
import TourBar from '../components/TourBar.jsx';
import { forgetSearch, useCompare } from '../hooks/useListings.js';
import { formatAddress } from '../utils/format.js';
import { LISTINGS_AT_ONCE } from '../../lib/limits.js';
import { SITE } from '../../lib/seo.js';
import '../styles/compare.css';
import Wordmark from '../components/Wordmark.jsx';

const plural = n => `${n} home${n === 1 ? '' : 's'}`;

function Gone({ home }) {
  const what = !home ? 'No longer available' : home.StandardStatus !== 'Closed' ? 'No longer available' : home.TransactionType === 'For Lease' ? 'Leased' : 'Sold';
  return <div className="shared-gone"><strong>{what}</strong><p>{home ? formatAddress(home) : 'This home has been taken off the market.'}</p>{home?.ListOfficeName && <p>{home.ListOfficeName}</p>}</div>;
}

export default function SharedPage() {
  const { code } = useParams();
  const { saved, full, toggleSave, isSaved, addAll, clearAll } = useCompare();
  // Homes picked from a shared list stay selected when the visitor goes on to search for more
  useEffect(forgetSearch, []);
  const [list, setList]   = useState({ state: 'loading', keys: [] });
  const [homes, setHomes] = useState({});   // key → home, null = not available, 'error' = could not load
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let live = true;
    setList({ state: 'loading', keys: [] }); setHomes({});
    fetch(`/api/links?code=${encodeURIComponent(code)}`)
      .then(async r => {
        if (r.status === 404) return live && setList({ state: 'missing', keys: [] });
        if (!r.ok) throw new Error('links');
        const { keys } = await r.json();
        if (!live) return undefined;
        setList({ state: 'ready', keys });
        // Homes come in groups, so a long list opens quickly
        for (let i = 0; i < keys.length; i += LISTINGS_AT_ONCE) {
          const group = keys.slice(i, i + LISTINGS_AT_ONCE);
          fetch(`/api/listing?listingKeys=${encodeURIComponent(group.join(','))}`)
            .then(async x => { if (!x.ok) throw new Error('listing'); const d = await x.json(); return Object.fromEntries(group.map(k => [k, d.failed.includes(k) ? 'error' : d.homes[k] ?? null])); })
            .catch(() => Object.fromEntries(group.map(k => [k, 'error'])))
            .then(got => live && setHomes(all => ({ ...all, ...got })));
        }
        return undefined;
      })
      .catch(() => live && setList({ state: 'error', keys: [] }));
    return () => { live = false; };
  }, [code, tries]);
  useEffect(() => {
    if (list.keys.length) document.title = `${plural(list.keys.length)} | Propedia`;
    return () => { document.title = SITE.title; };
  }, [list.keys.length]);

  const active  = h => h && h !== 'error' && h.StandardStatus !== 'Closed';
  const open    = list.keys.map(k => homes[k]).filter(active);
  const loaded  = list.keys.every(k => homes[k] !== undefined);
  const failed  = list.keys.some(k => homes[k] === 'error');
  const allIn   = open.length > 0 && open.every(h => isSaved(h.ListingKey));
  const retry   = () => setTries(t => t + 1);

  return (
    <div className="cmp-page">
      <header className="cmp-head">
        <Wordmark/>
        <Link to="/" className="cmp-back shared-search">Search all homes</Link>
      </header>
      <main className="cmp-main">
        {list.state === 'missing' ? (
          <div className="cmp-empty"><h1>This link doesn't work</h1><p>Please check that the whole link was copied, or ask the sender for a new one.</p><Link to="/" className="cmp-btn">Browse homes</Link></div>
        ) : list.state === 'error' ? (
          <div className="cmp-empty" role="alert"><h1>We can't open this list</h1><p>Please try again in a minute.</p><button className="cmp-btn" onClick={retry}>Try again</button></div>
        ) : (
          <>
            <div className="shared-top">
              <div>
                <h1>{list.state === 'loading' ? 'Opening your homes…' : `${plural(list.keys.length)} to look at`}</h1>
                {list.state === 'ready' && loaded && <p>{open.length === 0 ? 'None of these homes are available now.' : `${open.length === list.keys.length ? 'Tap a home for photos and details.' : `${open.length} of ${list.keys.length} still available.`} Select the ones you like, then book one tour.`}</p>}
              </div>
              {loaded && open.length > 1 && !allIn && <button className="available-btn available-btn--quiet" onClick={() => addAll(open)}>Select all</button>}
            </div>
            {failed && <p className="cmp-note" role="alert">Some homes could not load. <button className="tour-bar__quiet" onClick={retry}>Try again</button></p>}
            <div className="listings-grid" aria-busy={!loaded}>
              {list.state === 'loading' ? [0, 1, 2].map(i => <ListingCardSkeleton key={i}/>)
                : list.keys.map(k => {
                  const h = homes[k];
                  if (h === undefined) return <ListingCardSkeleton key={k}/>;
                  if (h === 'error') return null;
                  return active(h) ? <ListingCard key={k} listing={h} isSaved={isSaved(k)} onSave={toggleSave}/> : <Gone key={k} home={h}/>;
                })}
            </div>
          </>
        )}
        <p className="cmp-legal">
          Listing data provided by TRREB through PropTx. <ListingNotice/> Confirm details before you decide.
          Propedia is operated by Anirudha Warhadpande, Salesperson, HomeLife Miracle Realty Ltd., Brokerage. <a href="/anirudha">About Anirudha</a> · <a href="/terms">Terms</a> · <a href="/privacy">Privacy</a>
        </p>
      </main>
      <TourBar saved={saved} full={full} onRemove={toggleSave} onClear={clearAll}/>
    </div>
  );
}
