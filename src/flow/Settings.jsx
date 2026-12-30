import React, { useEffect, useRef, useState } from 'react';
import { daysBetween, fullDate, iso, money, readBackup, toCsv } from './logic.js';
import { disconnect, leave, listConnections, listCopies, useStore } from './store.jsx';
import { Field, Header } from './ui.jsx';

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
const n = (x, one, many) => `${x} ${x === 1 ? one : many}`;
export default function SettingsPage() {
  const s = useStore(), file = useRef();
  const [found, setFound] = useState(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [copies, setCopies] = useState(null);
  const [rates, setRates] = useState(s.rates);
  async function pick(e) {
    const f = e.target.files[0]; e.target.value = ''; setMsg(''); setFound(null);
    if (!f) return;
    try { setFound(readBackup(await f.text())); } catch (err) { setMsg(err.message); }
  }
  async function bring() {
    setBusy(true);
    try { const r = await s.importBackup(found); setMsg(r.leads + r.events + r.ticks ? `Added ${n(r.leads, 'lead', 'leads')}, ${n(r.events, 'calendar item', 'calendar items')} and ${n(r.ticks, 'habit mark', 'habit marks')}.` : 'Everything in that file is already here.'); setFound(null); } catch { setMsg('The import stopped before it finished. Check your internet and try the same file again. Nothing will be doubled.'); }
    setBusy(false);
  }
  const good = Number(rates.rent) > 0 && Number(rates.sale) > 0 && Number(rates.split) > 0 && Number(rates.split) <= 100;
  return <>
    <Header title="Settings" sub="Saved to your private database" />
    <main className="page set">
      <section><h2>Bring in a backup</h2><p>Use the .json file from the Backup button in your current InstantFlow. It only adds what is missing and never replaces anything here.</p>
        <input ref={file} type="file" accept=".json,application/json" onChange={pick} className="sr" tabIndex={-1} aria-label="Backup file" />
        {found ? <div className="next"><div><p>This file has</p><b>{n(found.leads.length, 'lead', 'leads')}, {n(found.events.length, 'calendar item', 'calendar items')}, {n(Object.keys(found.marks).length, 'day', 'days')} of habits</b></div><div className="next__b"><button className="btn gold" disabled={busy || !s.live} onClick={bring}>{busy ? 'Adding…' : 'Add them'}</button><button className="btn line" onClick={() => setFound(null)}>Cancel</button></div></div> : <button className="btn gold" onClick={() => file.current.click()}>Choose the file</button>}
        {msg && <p role="status" className="para"><b>{msg}</b></p>}</section>
      <section><h2>Your commission</h2><p>InstantFlow shows what you keep after the brokerage’s share. HST is on top.</p>
        <div className="two"><Field label="Your side of a rental, % of one month’s rent"><input inputMode="decimal" value={rates.rent} onChange={e => setRates({ ...rates, rent: e.target.value.replace(/[^\d.]/g, '') })} /></Field><Field label="Your side of a sale, % of the price"><input inputMode="decimal" value={rates.sale} onChange={e => setRates({ ...rates, sale: e.target.value.replace(/[^\d.]/g, '') })} /></Field><Field label="Your split, %"><input inputMode="decimal" value={rates.split} onChange={e => setRates({ ...rates, split: e.target.value.replace(/[^\d.]/g, '') })} /></Field></div>
        {good && <p>On a $3,000 rental you keep {money(3000 * rates.rent * rates.split / 1e4)}. On a $900,000 sale you keep {money(9e5 * rates.sale * rates.split / 1e4)}.</p>}
        <button className="btn line" disabled={!good} onClick={() => { s.saveRates({ rent: Number(rates.rent), sale: Number(rates.sale), split: Number(rates.split) }); s.say('Saved.'); }}>Save</button></section>
      <section><h2>Copies of your data</h2><p>A full copy is kept every day you open InstantFlow, for 30 days.</p>
        <div className="btns"><button className="btn line" onClick={() => download(`instantflow-backup-${s.today}.json`, JSON.stringify(s.snapshot(), null, 1), 'application/json')}>Download everything</button><button className="btn line" onClick={() => download(`leads-${s.today}.csv`, toCsv(s.leads), 'text/csv')}>Leads for Excel</button>
          {!copies && <button className="btn line" onClick={() => listCopies().then(setCopies, () => setMsg('Could not load the daily copies.'))}>Show daily copies</button>}</div>
        {copies && (copies.length ? <ul className="list">{copies.map(c => <li key={c.day} className="old"><span>{fullDate(c.day)}<small>{n(c.leads, 'lead', 'leads')}, {n(c.events, 'calendar item', 'calendar items')}</small></span><button className="textlink" onClick={() => download(`instantflow-backup-${c.day}.json`, c.text, 'application/json')}>Download</button></li>)}</ul> : <p className="quiet">No daily copies yet.</p>)}</section>
      <section><h2>Deleted in the last 30 days</h2>{s.deleted.length ? <ul className="list">{s.deleted.map(x => <li key={x.id} className="old"><span>{x.name || x.title}<small>{x.kind === 'leads' ? 'Lead' : 'Calendar'}, {Math.max(0, 30 - daysBetween(iso(new Date(x.deletedAt)), s.today))} days left</small></span><button className="textlink" onClick={() => { s.restore(x.kind, x.id); s.say(`${x.name || x.title} is back.`); }}>Restore</button></li>)}</ul> : <p className="quiet">Nothing deleted.</p>}</section>
      <Claude />
      <section><button className="btn line" onClick={leave}>Sign out</button></section>
    </main>
  </>;
}

const ADDRESS = 'https://propedia.ca/instantflow/mcp';
function Claude() {
  const s = useStore(), [list, setList] = useState(null), [sure, setSure] = useState('');
  const load = () => listConnections().then(setList, () => setList([]));
  useEffect(() => { load(); }, []);
  const copy = () => navigator.clipboard.writeText(ADDRESS).then(() => s.say('Address copied.'), () => s.say('Could not copy. Press and hold the address instead.'));
  async function stop(id) { try { await disconnect(id); s.say('Claude is disconnected.'); } catch { s.say('Could not disconnect. Check your internet and try again.'); } setSure(''); load(); }
  return <section><h2>Claude and Claude Duet</h2><p>Tell Claude what to add or change here. In Claude, open the connectors page, add a custom connector, and paste this address:</p>
    <p className="addr">{ADDRESS}</p><div className="btns"><button className="btn line" onClick={copy}>Copy address</button><a className="btn line" href="https://claude.ai/customize/connectors" target="_blank" rel="noreferrer">Open Claude connectors</a></div>
    {list?.length > 0 && <ul className="list">{list.map(c => <li key={c.id} className="old"><span>Connected<small>Since {fullDate(iso(new Date(c.createdAt)))}{c.lastUsed && `, last used ${fullDate(iso(new Date(c.lastUsed)))}`}</small></span>{sure === c.id ? <button className="btn line red" onClick={() => stop(c.id)}>Yes, disconnect</button> : <button className="textlink red" onClick={() => setSure(c.id)}>Disconnect</button>}</li>)}</ul>}</section>;
}
