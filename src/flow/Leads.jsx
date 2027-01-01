import React, { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { STAGES, TYPES, budgetText, commission, fullDate, iso, isActive, isRental, money, needsText, num, search, shortDay, sortLeads, stageName, time12, typeName, whenText } from './logic.js';
import { MailBox } from './Emails.jsx';
import { VisitBox } from './Visit.jsx';
import { useStore } from './store.jsx';
import { AddButton, AddLink, ContactButtons, Face, Header, Icon, Tag, useSheet } from './ui.jsx';

export function LeadsPage() {
  const s = useStore(), show = useSheet(), go = useNavigate();
  const [p, setP] = useSearchParams();
  const [q, setQ] = useState('');
  const type = p.get('type') || 'all', view = p.get('show') || 'active';
  const put = (k, v, d) => setP(o => { const n = new URLSearchParams(o); if (v === d) n.delete(k); else n.set(k, v); return n; }, { replace: true });
  const inView = l => (view === 'closed' ? l.stage === 'closed' : view === 'lost' ? l.stage === 'lost' : view === 'nonext' ? isActive(l) && !l.nextDate && l.stage !== 'new' : isActive(l));
  const pool = q.trim() ? search(s.leads, q) : s.leads.filter(inView);
  const none = pool.filter(l => !l.type).length;
  const list = sortLeads(pool.filter(l => type === 'all' || l.type === type), s.today);
  if (view === 'closed') list.sort((a, b) => (b.closedAt || '').localeCompare(a.closedAt || ''));
  // Active leads are split by when they need him, so the late ones are never buried
  const group = l => (l.stage === 'new' ? 'New' : !l.nextDate ? 'No follow-up date' : l.nextDate < s.today ? 'Late' : l.nextDate === s.today ? 'Today' : 'Coming up');
  const groups = view === 'active' && !q.trim() ? ['New', 'Late', 'Today', 'Coming up', 'No follow-up date'].map(g => [g, list.filter(l => group(l) === g)]).filter(g => g[1].length) : [['', list]];
  const count = k => pool.filter(l => k === 'all' || l.type === k).length;
  return <>
    <Header title="Leads" sub={`${s.leads.filter(isActive).length} active`}><AddButton label="Add a lead" onClick={() => show('lead', { onSaved: id => go(`/leads/${id}`) })} /></Header>
    <main className="page">
      <div className="tools">
        <label className="field"><span>Search</span><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Name, phone, area" /></label>
        <label className="field"><span>Show</span><select value={view} disabled={!!q.trim()} onChange={e => put('show', e.target.value, 'active')}><option value="active">Active</option><option value="nonext">No follow-up date</option><option value="closed">Closed</option><option value="lost">Lost</option></select></label>
      </div>
      <button className="btn line wide" onClick={() => show('visitlink')}><Icon n="chat" />&nbsp;Visit link for a rental</button>
      <div className="types" role="group" aria-label="Type">{[['all', 'All'], ...TYPES].map(([k, t]) => <button key={k} aria-pressed={type === k} onClick={() => put('type', k, 'all')}><span>{t}</span><b>{count(k)}</b></button>)}</div>
      {view === 'closed' && !q.trim() && <Earned list={list} />}
      {type === 'all' && none > 0 && view !== 'lost' && <p className="quiet">{none === 1 ? '1 lead here has' : `${none} leads here have`} no type yet. Open it and tap Edit to choose one.</p>}
      {list.length ? groups.map(([g, rows]) => <section key={g} className="leads">{g && <div className="row"><h2 className={g === 'Late' ? 'late' : ''}>{g}</h2><span className="count">{rows.length}</span></div>}<ul className="list">{rows.map(l => <LeadRow key={l.id} l={l} />)}</ul></section>)
        : <div className="empty"><p>{q.trim() ? `No lead matches “${q.trim()}”.` : view === 'closed' ? 'No closed deals here yet.' : view === 'lost' ? 'No lost leads here.' : view === 'nonext' ? 'Every lead has a follow-up date.' : 'No active leads here yet. Tap + to add one.'}</p></div>}
    </main>
  </>;
}
function LeadRow({ l }) {
  const s = useStore();
  const late = l.nextDate && l.nextDate < s.today && isActive(l);
  return <li className="lead">
    <Face name={l.name} />
    <Link to={`/leads/${l.id}`}><span className="lead__n"><strong>{l.name}</strong>{l.starred && <i className="starred"><Icon n="star" size={15} fill /><span className="sr">Starred</span></i>}{l.stage !== 'contacted' && l.stage !== 'closed' && <Tag stage={l.stage} />}</span>
      <span className="lead__d">{l.stage === 'closed' ? [l.closedAddress, num(l.closedAmount) && money(l.closedAmount)].filter(Boolean).join(', ') || needsText(l) : needsText(l).replace(' a month', '')}</span>
      {l.stage === 'closed' ? <span>{[l.closedAt && fullDate(l.closedAt), commission(l, s.rates) && `You earned ${money(commission(l, s.rates))}`].filter(Boolean).join('. ')}</span>
        : isActive(l) && (l.nextDate || l.nextStep) && <span className={late ? 'late' : 'lead__s'}>{l.nextDate ? `${whenText(l.nextDate, s.today)}: ${l.nextStep || 'follow up'}` : l.nextStep}</span>}</Link>
    <ContactButtons lead={l} short />
  </li>;
}
function Earned({ list }) {
  const { today, rates } = useStore();
  const sum = pre => list.filter(l => (l.closedAt || '').startsWith(pre)).reduce((t, l) => t + commission(l, rates), 0);
  const odd = list.filter(l => !commission(l, rates) || !l.closedAt).length;
  return <section className="earned"><dl><div><dt>This month</dt><dd>{money(sum(today.slice(0, 7)))}</dd></div><div><dt>This year</dt><dd>{money(sum(today.slice(0, 4)))}</dd></div></dl>
    <p>Your {rates.split}% after the brokerage’s share, plus HST.{odd > 0 && ` ${odd === 1 ? '1 deal is' : `${odd} deals are`} missing a type, amount or closing date.`}</p></section>;
}

export function LeadPage() {
  const { id } = useParams(), s = useStore(), show = useSheet(), go = useNavigate();
  const [note, setNote] = useState('');
  const l = s.leads.find(x => x.id === id);
  if (!l) return <><Header title="Lead not found" back={['/leads', 'All leads']} /><main className="page"><p>This lead was deleted. You can restore it in Settings for 30 days.</p></main></>;
  const at = STAGES.findIndex(x => x[0] === l.stage);
  const visits = s.events.filter(e => e.leadId === id).sort((a, b) => b.date.localeCompare(a.date));
  const log = [...(l.log || [])].sort((a, b) => b.at.localeCompare(a.at));
  const earn = commission(l, s.rates);
  function stage(k) {
    if (k === l.stage) return;
    if (k === 'closed') return show('close', { lead: l });
    s.saveLead(id, { stage: k, ...(l.asked && k !== 'new' ? { asked: '' } : {}) }, `Moved to ${stageName(k)}`);
  }
  const need = [[l.type === 'sell' ? 'Asking price' : isRental(l) ? 'Monthly rent' : 'Budget', budgetText(l).replace(' a month', '')], ['Beds', l.beds], ['Baths', l.baths], [l.type === 'sell' || l.type === 'landlord' ? 'Property' : 'Areas', l.area], [l.type === 'sell' || l.type === 'landlord' ? 'Ready from' : 'Move-in', fullDate(l.moveDate)], ['Came from', l.source], ['Phone', l.phone], ['Email', l.email], ['Wants a reply by', l.replyBy]].filter(x => x[1]);
  return <>
    <Header title={l.name} sub={`${typeName(l.type)}, added ${fullDate(iso(new Date(l.createdAt || Date.now())))}`} back={['/leads', 'All leads']}>
      <button className="head__icon" aria-pressed={!!l.starred} aria-label="Star this lead" onClick={() => s.saveLead(id, { starred: !l.starred })}><Icon n="star" fill={l.starred} /></button><button className="head__btn" onClick={() => show('lead', { lead: l })}>Edit</button></Header>
    <main className="page one">
      <div className="one__a">
        <ContactButtons lead={l} />
        <VisitBox lead={l} />
        <div className="stages" role="group" aria-label="Stage">{STAGES.map(([k, t], i) => <button key={k} aria-pressed={l.stage === k} className={at >= i ? 'on' : ''} onClick={() => stage(k)}>{t}</button>)}</div>
        {l.stage === 'lost' ? <section className="next"><div><p>This lead is marked as lost.</p></div><button className="btn gold" onClick={() => stage('contacted')}>Bring back</button></section>
          : l.stage === 'closed' ? <section className="next"><div><p>Closed {fullDate(l.closedAt)}</p><b>{[l.closedAddress, num(l.closedAmount) && money(l.closedAmount)].filter(Boolean).join(', ')}</b></div><button className="btn line" onClick={() => show('close', { lead: l })}>Edit</button></section>
          : <section className="next"><div><p>Next step</p><b className={l.nextDate && l.nextDate < s.today ? 'late' : ''}>{l.nextDate || l.nextStep ? [l.nextStep || 'Follow up', l.nextDate && whenText(l.nextDate, s.today)].filter(Boolean).join(', ') : 'Nothing set yet'}</b></div>
            <div className="next__b">{(l.nextDate || l.nextStep) && <button className="btn gold" onClick={() => { s.saveLead(id, { nextStep: '', nextDate: '' }, `Done: ${l.nextStep || 'follow up'}`); show('next', { lead: { ...l, nextStep: '', nextDate: '' } }); }}>Done</button>}<button className="btn line" onClick={() => show('next', { lead: l })}>{l.nextDate || l.nextStep ? 'Change' : 'Set'}</button></div></section>}
        <section><h2>Details</h2>{need.length ? <dl className="facts">{need.map(([a, b]) => <div key={a} className={String(b).length > 19 ? 'w' : ''}><dt>{a}</dt><dd>{b}</dd></div>)}</dl> : <p className="quiet">Nothing saved yet. Tap Edit to add details.</p>}
          {l.needs && <p className="para">{l.needs}</p>}{l.notes && <p className="para">{l.notes}</p>}</section>
        {l.homes?.length > 0 && <section><div className="row"><h2>Homes picked on Propedia</h2>{l.homesLink && <a className="textlink" href={l.homesLink} target="_blank" rel="noreferrer">Open latest list</a>}</div>
          <ul className="list">{l.homes.map(h => <li key={h.key}><a className="home" href={`https://propedia.ca/listing/${h.key}`} target="_blank" rel="noreferrer">{h.text}</a></li>)}</ul></section>}
        {earn > 0 && <section className="earnbox"><div><h2>{l.stage === 'closed' ? 'You earned' : 'If this closes'}</h2><p className="quiet">Your {s.rates.split}% after the brokerage’s share, plus HST.</p></div><p className="earn">{money(earn)}</p></section>}
      </div>
      <div className="one__b">
        <section><div className="row"><h2>Showings and tasks</h2><AddLink label="Add showing" onClick={() => show('event', { preset: { type: 'showing', leadId: id, title: l.name, date: s.today } })} /></div>
          {visits.length ? <ul className="list">{visits.map(e => <li key={e.id} className="visit"><button onClick={() => show('event', { event: e })}><strong>{[shortDay(e.date), time12(e.time)].filter(Boolean).join(', ')}</strong><span>{e.type === 'showing' ? e.address || 'Address not set' : e.title}</span></button><span className="quiet">{e.cancelled ? 'Cancelled' : e.done ? 'Done' : ''}</span></li>)}</ul> : <p className="quiet">None yet.</p>}</section>
        <MailBox lead={l} />
        <section><h2>History</h2>
          <form className="note" onSubmit={e => { e.preventDefault(); if (!note.trim()) return; s.saveLead(id, {}, note.trim()); setNote(''); }}><label className="field"><span>Add a note</span><input value={note} onChange={e => setNote(e.target.value)} /></label><button className="btn line">Add</button></form>
          {log.length > 0 && <ul className="log">{log.map((x, i) => <li key={i}><time>{shortDay(iso(new Date(x.at)))}</time><span>{x.text}</span></li>)}</ul>}</section>
        <div className="ends">{isActive(l) && <button className="textlink" onClick={() => stage('lost')}>Mark as lost</button>}<button className="textlink red" onClick={() => { s.remove('leads', l); go('/leads'); }}>Delete lead</button></div>
      </div>
    </main>
  </>;
}
