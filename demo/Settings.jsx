import React, { useState } from 'react';
import { daysBetween, iso, money } from '../src/flow/logic.js';
import { useStore } from './store.jsx';
import { Field, Header } from '../src/flow/ui.jsx';

export default function SettingsPage() {
  const s = useStore(), [r, setR] = useState(s.rates);
  const set = k => e => setR({ ...r, [k]: e.target.value.replace(/[^\d.]/g, '') });
  const good = ['rent', 'sale', 'split'].every(k => Number(r[k]) > 0) && Number(r.split) <= 100;
  return <>
    <Header title="Settings" sub="Demo with made-up clients" />
    <main className="page set">
      <section><h2>Your commission</h2><p>InstantFlow shows what you keep after the brokerage’s share. HST is on top.</p>
        <div className="two"><Field label="Your side of a rental, % of one month’s rent"><input inputMode="decimal" value={r.rent} onChange={set('rent')} /></Field><Field label="Your side of a sale, % of the price"><input inputMode="decimal" value={r.sale} onChange={set('sale')} /></Field><Field label="Your split, %"><input inputMode="decimal" value={r.split} onChange={set('split')} /></Field></div>
        {good && <p>On a $3,000 rental you keep {money(3000 * r.rent * r.split / 1e4)}. On a $900,000 sale you keep {money(9e5 * r.sale * r.split / 1e4)}.</p>}
        <button className="btn line" disabled={!good} onClick={() => { s.saveRates({ rent: Number(r.rent), sale: Number(r.sale), split: Number(r.split) }); s.say('Saved.'); }}>Save</button></section>
      <section><h2>Deleted in the last 30 days</h2>{s.deleted.length ? <ul className="list">{s.deleted.map(x => <li key={x.id} className="old"><span>{x.name || x.title}<small>{x.kind === 'leads' ? 'Lead' : 'Calendar'}, {Math.max(0, 30 - daysBetween(iso(new Date(x.deletedAt)), s.today))} days left</small></span><button className="textlink" onClick={() => { s.restore(x.kind, x.id); s.say(`${x.name || x.title} is back.`); }}>Restore</button></li>)}</ul> : <p className="quiet">Nothing deleted.</p>}</section>
      <section><h2>In your own InstantFlow</h2><p>These are part of the real app and are left out of this demo:</p><ul className="demo-list"><li>Private sign-in with your own Google account</li><li>A full copy of your data every day, and downloads for Excel</li><li>Adding and updating leads by talking to Claude</li></ul></section>
      <section><h2>Start the demo again</h2><p>This puts all the sample clients back the way they were.</p><button className="btn line" onClick={s.startOver}>Start over</button></section>
    </main>
  </>;
}
