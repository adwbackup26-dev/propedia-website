// Shared pieces: page header, icons, pop-up forms, contact buttons and drag to reorder.
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SOURCES, STAGES, TYPES, addDays, contactLinks, findSame, importance, num, shortDay, stageName, monthStart, weekStart } from './logic.js';
import { useStore } from './store.jsx';

const P = {
  plus: 'M12 5v14M5 12h14', mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6', stop: 'M7 7h10v10H7z', phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2', msg: 'M4 5h16v11H9l-5 4z',
  left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6', x: 'M6 6l12 12M18 6L6 18', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4',
  people: 'M9 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7M2.5 20a6.5 6.5 0 0 1 13 0M16 4.9a3.5 3.5 0 0 1 0 6.2M18 14.2a6.5 6.5 0 0 1 3.5 5.8',
  cal: 'M5 5h14a1.5 1.5 0 0 1 1.5 1.5v12A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5v-12A1.5 1.5 0 0 1 5 5M3.5 10h17M8 2.8v4M16 2.8v4',
  mail: 'M4.5 5h15A1.5 1.5 0 0 1 21 6.5v11a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11A1.5 1.5 0 0 1 4.5 5M3.5 6.5L12 13l8.5-6.5',
  habit: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8 12.2l2.8 2.8L16 9.5', chat: 'M12 3.5a8.5 8.5 0 0 0-7.4 12.7L3.5 20.5l4.3-1.1A8.5 8.5 0 1 0 12 3.500M8.500 10.500h7M8.500 13.500h4.500',
  pin: 'M12 21.500s7-6.300 7-11.500a7 7 0 1 0-14 0c0 5.200 7 11.500 7 11.500M12 7.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5',
  star: 'M12 17.8l-6.2 3.2 1.2-6.9-5-4.8 6.9-1L12 2l3.1 6.3 6.9 1-5 4.8 1.2 6.9z', grip: 'M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01', check: 'M5 12l5 5L20 7',
};
export const Icon = ({ n, size = 20, fill }) => <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={n === 'grip' ? 2.8 : 2} strokeLinecap="round" strokeLinejoin="round"><path d={P[n]} /></svg>;

export function Header({ title, sub, children, back }) {
  return <header className="head"><div className="head__in"><div className="head__t">{back && <Link className="head__back" to={back[0]}><Icon n="left" size={18} />{back[1]}</Link>}<h1>{title}</h1>{sub && <p>{sub}</p>}</div><div className="head__r">{children}</div></div></header>;
}
export const AddButton = ({ label, onClick }) => <button className="add" aria-label={label} title={label} onClick={onClick}><Icon n="plus" size={22} /><span>{label}</span></button>;
export const AddLink = ({ label = 'Add', onClick }) => <button className="mini" onClick={onClick}><Icon n="plus" size={16} />{label}</button>;
export const MapLink = ({ address }) => <a className="round" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noreferrer" aria-label={`Directions to ${address}`} title="Map"><Icon n="pin" /></a>;
/** First letters of the name, so a long list is easier to scan */
export const Face = ({ name }) => <span className="face" aria-hidden="true">{(name || '?').trim().split(/\s+/).filter((_, i, a) => i === 0 || i === a.length - 1).map(w => [...w][0]).join('').toUpperCase()}</span>;
export const Seg = ({ items, value, onChange, label, small }) => <div className={`seg${small ? ' seg--s' : ''}`} role="group" aria-label={label}>{items.map(([k, t]) => <button type="button" key={k} aria-pressed={value === k} onClick={() => onChange(k)}>{t}</button>)}</div>;
export const Tag = ({ stage }) => <span className={`tag${stage === 'new' ? ' tag--new' : stage === 'lost' ? ' tag--off' : ''}`}>{stageName(stage)}</span>;

/* ── Pop-up forms ── */
const SheetCtx = createContext(null);
export const useSheet = () => useContext(SheetCtx);
export function SheetHost({ children, more }) {
  const [open, setOpen] = useState(null);
  const show = (kind, props = {}) => setOpen({ kind, props, key: Math.random() });
  const close = () => setOpen(null);
  const K = open && { consent: ConsentForm, lead: LeadForm, event: EventForm, contact: AfterContact, next: NextForm, close: CloseForm, ...more }[open.kind];
  return <SheetCtx.Provider value={show}>{children}{K && <K key={open.key} {...open.props} close={close} />}</SheetCtx.Provider>;
}
export function Sheet({ title, close, dirty, children, foot, onSubmit }) {
  const box = useRef(null);
  const [ask, setAsk] = useState(false);
  const state = useRef(); state.current = dirty;
  const tryClose = () => (state.current ? setAsk(true) : close());
  useEffect(() => {
    const before = document.activeElement;
    if (!box.current.contains(document.activeElement)) box.current.focus();
    const key = e => {
      if (e.key === 'Escape') tryClose();
      if (e.key !== 'Tab') return;
      const all = [...box.current.querySelectorAll('a[href],button:not(:disabled),input,select,textarea')].filter(x => x.offsetParent);
      const a = document.activeElement;
      if (e.shiftKey && (a === all[0] || a === box.current)) { e.preventDefault(); all.at(-1)?.focus(); } else if (!e.shiftKey && a === all.at(-1)) { e.preventDefault(); all[0]?.focus(); }
    };
    document.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; before?.focus?.(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="over" onMouseDown={e => e.target === e.currentTarget && tryClose()}>
      <form className="sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box} noValidate onSubmit={e => { e.preventDefault(); onSubmit?.(); }}>
        <header><h2>{title}</h2><button type="button" aria-label="Close" onClick={tryClose}><Icon n="x" /></button></header>
        <div className="sheet__body">{children}</div>
        {ask ? <footer className="sheet__ask" role="alert"><p>You have not saved this.</p><div className="two"><button type="button" className="btn gold" autoFocus onClick={() => setAsk(false)}>Keep editing</button><button type="button" className="btn line" onClick={close}>Leave without saving</button></div></footer> : foot && <footer>{foot}</footer>}
      </form>
    </div>
  );
}
export const Field = ({ label, wide, children, hint }) => <label className={`field${wide ? ' field--w' : ''}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
export const useForm = init => { const [v, setV] = useState(init); const [first] = useState(JSON.stringify(init)); return [v, (k, x) => setV(o => ({ ...o, [k]: x })), JSON.stringify(v) !== first, setV]; };
const typing = e => e.target.value;

const BLANK = { name: '', phone: '', email: '', type: '', budgetMin: '', budget: '', beds: '', baths: '', area: '', moveDate: '', needs: '', source: '', notes: '', nextStep: '', nextDate: '' };
/** What he said, on top of a form that was filled in from it */
export function Heard({ text }) {
  const show = useSheet();
  return text ? <div className="heard field--w"><p><span>You said</span>{text}</p><button type="button" className="mini" onClick={() => show('voice')}><Icon n="mic" size={16} />Again</button></div> : null;
}
function LeadForm({ lead, preset, heard, close, onSaved }) {
  const s = useStore(), show = useSheet();
  const [v, set, dirty] = useForm({ ...BLANK, ...Object.fromEntries(Object.keys(BLANK).map(k => [k, (lead || preset)?.[k] ?? ''])) });
  const [err, setErr] = useState('');
  const same = findSame(s.leads, { id: lead?.id, phone: v.phone, email: v.email });
  const rent = v.type === 'lease' || v.type === 'landlord', owner = v.type === 'sell' || v.type === 'landlord';
  function save() {
    if (!v.name.trim()) { setErr('Please enter a name.'); document.getElementById('lead-name').focus(); return; }
    const out = { ...v, name: v.name.trim(), phone: v.phone.trim(), email: v.email.trim(), budget: num(v.budget) || '', budgetMin: num(v.budgetMin) || '' };
    if (lead) s.saveLead(lead.id, out); else { const id = s.addLead(out); onSaved?.(id); }
    s.say(lead ? 'Saved.' : `${out.name} added.`); close();
  }
  const input = (k, label, o = {}) => <Field label={label} wide={o.wide}><input value={v[k]} onChange={e => set(k, typing(e))} {...o.p} /></Field>;
  return (
    <Sheet title={lead ? 'Edit lead' : 'New lead'} close={close} dirty={dirty || !!heard} onSubmit={save} foot={<button className="btn gold wide">{lead ? 'Save' : 'Save lead'}</button>}>
      <Heard text={heard} />
      <Field label="Name" wide><input id="lead-name" value={v.name} onChange={e => { set('name', typing(e)); setErr(''); }} autoFocus={!lead && !heard} autoComplete="off" aria-invalid={!!err} /></Field>
      {err && <small className="err field--w" role="alert">{err}</small>}
      {input('phone', 'Phone', { p: { type: 'tel', inputMode: 'tel', autoComplete: 'off' } })}
      {input('email', 'Email', { p: { type: 'email', inputMode: 'email', autoComplete: 'off', autoCapitalize: 'none' } })}
      {same && <div className="warn field--w"><span>{same.name} already has this {v.phone && same.phone && same.phone.replace(/\D/g, '').slice(-10) === v.phone.replace(/\D/g, '').slice(-10) ? 'phone number' : 'email'}.</span><button type="button" onClick={() => show('lead', { lead: same })}>Open {same.name}</button></div>}
      <div className="field field--w"><span>Type</span><Seg label="Type" items={TYPES} value={v.type} onChange={x => set('type', x === v.type ? '' : x)} /></div>
      {!owner && input('budgetMin', rent ? 'Rent from' : 'Budget from', { p: { inputMode: 'numeric', placeholder: '$' } })}
      {input('budget', owner ? (rent ? 'Asking rent' : 'Asking price') : rent ? 'Rent up to' : 'Budget up to', { p: { inputMode: 'numeric', placeholder: '$' } })}
      {input('beds', 'Beds', { p: { placeholder: owner ? '' : '3 or 3+' } })}
      {input('baths', 'Baths')}
      {input('area', owner ? 'Property address' : 'Areas', { wide: true })}
      {input('moveDate', owner ? 'Ready from' : 'Move-in date', { p: { type: 'date' } })}
      <Field label="Came from"><select value={v.source} onChange={e => set('source', typing(e))}><option value="">Choose</option>{[...new Set([...SOURCES, v.source].filter(Boolean))].map(x => <option key={x}>{x}</option>)}</select></Field>
      <Field label="What they need" wide><textarea rows={2} value={v.needs} onChange={e => set('needs', typing(e))} /></Field>
      <Field label="Notes" wide><textarea rows={3} value={v.notes} onChange={e => set('notes', typing(e))} /></Field>
      <NextFields v={v} set={set} />
    </Sheet>
  );
}
export function NextFields({ v, set }) {
  const { today } = useStore();
  return <>
    <Field label="Next step" wide><input value={v.nextStep} onChange={e => set('nextStep', typing(e))} placeholder="Send listings" /></Field>
    <div className="field field--w"><span>When</span><div className="chips">
      {[['Today', 0], ['Tomorrow', 1], ['3 days', 3], ['1 week', 7], ['1 month', 30]].map(([t, n]) => <button type="button" key={t} aria-pressed={v.nextDate === addDays(today, n)} onClick={() => set('nextDate', addDays(today, n))}>{t}</button>)}
      <input type="date" aria-label="Pick a follow-up date" value={v.nextDate} onChange={e => set('nextDate', typing(e))} />
    </div></div>
  </>;
}
function NextForm({ lead, close }) {
  const s = useStore();
  const [v, set, dirty] = useForm({ nextStep: lead.nextStep || '', nextDate: lead.nextDate || '' });
  return <Sheet title={`Next step: ${lead.name}`} close={close} dirty={dirty} onSubmit={() => { s.saveLead(lead.id, v); s.say('Saved.'); close(); }} foot={<button className="btn gold wide">Save</button>}><NextFields v={v} set={set} /></Sheet>;
}

/** After he taps Call, Text, WhatsApp or Email */
const DONE = { call: 'Called', text: 'Texted', whatsapp: 'Messaged on WhatsApp', email: 'Emailed' };
function AfterContact({ lead, how, close }) {
  const s = useStore();
  const [v, set] = useForm({ note: '', nextStep: lead.nextStep || '', nextDate: '' });
  const [res, setRes] = useState(how === 'call' ? '' : 'sent');
  const [err, setErr] = useState('');
  function save() {
    if (!res) return setErr('Please choose Talked or No answer.');
    const what = how === 'call' ? (res === 'talked' ? 'Talked on the phone' : 'Called, no answer') : DONE[how];
    const patch = { nextStep: v.nextStep, ...(v.nextDate ? { nextDate: v.nextDate } : {}) };
    if (lead.stage === 'new' && res !== 'none') patch.stage = 'contacted';
    if (lead.asked && res !== 'none') patch.asked = '';
    s.saveLead(lead.id, patch, v.note.trim() ? `${what}: ${v.note.trim()}` : what);
    s.say(v.nextDate ? `Saved. Next follow-up ${shortDay(v.nextDate)}.` : 'Saved.'); close();
  }
  return (
    <Sheet title={how === 'call' ? `How did it go with ${lead.name}?` : `${DONE[how]} ${how === 'whatsapp' ? '' : ''}${lead.name}?`.replace(' on WhatsApp ', ' ')} close={close} onSubmit={save}
      foot={<div className="two"><button className="btn gold">Save</button><button type="button" className="btn line" onClick={close}>Skip</button></div>}>
      {how === 'call' && <div className="field field--w"><Seg label="Result" items={[['talked', 'Talked'], ['none', 'No answer']]} value={res} onChange={x => { setRes(x); setErr(''); if (x === 'none' && !v.nextDate) set('nextDate', addDays(s.today, 1)); }} />{err && <small className="err" role="alert">{err}</small>}</div>}
      <Field label="Note" wide><textarea rows={2} value={v.note} onChange={e => set('note', typing(e))} placeholder="What did they say?" /></Field>
      <NextFields v={v} set={set} />
    </Sheet>
  );
}
const ICON = { call: 'phone', text: 'msg', whatsapp: 'chat', email: 'mail' };
/** One-touch buttons. The phone opens its own app; this one then asks how it went. */
export function ContactButtons({ lead, short }) {
  const show = useSheet(), to = contactLinks(lead);
  const items = short ? [['call', 'Call'], ['text', 'Text']] : [['call', 'Call'], ['text', 'Text'], ['whatsapp', 'WhatsApp'], ['email', 'Email']];
  const after = how => setTimeout(() => show('contact', { lead, how }), 300);
  if (short) return <div className="quick">{items.map(([k, t]) => to[k] && <a key={k} href={to[k]} aria-label={`${t} ${lead.name}`} title={t} onClick={() => after(k)}><Icon n={k === 'call' ? 'phone' : 'msg'} /></a>)}</div>;
  return <div className="touch">{items.map(([k, t]) => (to[k] ? <a key={k} href={to[k]} {...(k === 'whatsapp' ? { target: '_blank', rel: 'noreferrer' } : {})} onClick={() => after(k)}><Icon n={ICON[k]} />{t}</a>
    : <button key={k} disabled title={k === 'email' ? 'No email saved' : 'No phone number saved'}><Icon n={ICON[k]} />{t}</button>))}</div>;
}

function CloseForm({ lead, close }) {
  const s = useStore();
  const [v, set, dirty] = useForm({ closedAddress: lead.closedAddress || '', closedAmount: lead.closedAmount || lead.budget || '', closedAt: lead.closedAt || s.today, type: lead.type || '' });
  const [err, setErr] = useState('');
  const rent = v.type === 'lease' || v.type === 'landlord';
  function save() {
    if (!v.type) return setErr('Please choose the type, so the commission is right.');
    if (!num(v.closedAmount)) return setErr(rent ? 'Please enter the monthly rent.' : 'Please enter the sale price.');
    s.saveLead(lead.id, { ...v, closedAmount: num(v.closedAmount), stage: 'closed', nextStep: '', nextDate: '' }, 'Deal closed'); s.say(`${lead.name} closed. Well done!`); close();
  }
  return (
    <Sheet title={`Close deal: ${lead.name}`} close={close} dirty={dirty} onSubmit={save} foot={<>{err && <p className="err" role="alert">{err}</p>}<button className="btn gold wide">Mark as closed</button></>}>
      <div className="field field--w"><span>Type</span><Seg label="Type" items={TYPES} value={v.type} onChange={x => { set('type', x); setErr(''); }} /></div>
      <Field label={rent ? 'Monthly rent' : 'Sale price'}><input inputMode="numeric" value={v.closedAmount} onChange={e => { set('closedAmount', typing(e)); setErr(''); }} /></Field>
      <Field label="Closed on"><input type="date" value={v.closedAt} onChange={e => set('closedAt', typing(e) || s.today)} /></Field>
      <Field label="Address" wide><input value={v.closedAddress} onChange={e => set('closedAddress', typing(e))} /></Field>
    </Sheet>
  );
}

/** How and when someone agreed to emails: his proof under Canada's anti-spam law */
const HOW = ['In person', 'On a call', 'By text or WhatsApp', 'By email', 'On a signed form'];
function ConsentForm({ lead, close }) {
  const s = useStore();
  const [v, set, dirty] = useForm({ how: '', on: s.today, email: lead.email || '', note: '' });
  const [err, setErr] = useState('');
  function save() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) return setErr('Please enter a valid email address.');
    if (!v.how) return setErr('Please choose how they agreed.');
    if (!v.on || v.on > s.today) return setErr('Please choose the day they agreed. It cannot be in the future.');
    const how = `${v.how}${v.note.trim() ? `: ${v.note.trim()}` : ''}`;
    s.saveLead(lead.id, { email: v.email.trim(), emailOk: true, emailOkAt: v.on === s.today ? new Date().toISOString() : `${v.on}T17:00:00.000Z`, emailOkHow: how }, `Agreed to emails. ${how}`);
    s.say('Saved.'); close();
  }
  return <Sheet title={`${lead.name} agreed to emails`} close={close} dirty={dirty} onSubmit={save} foot={<>{err && <p className="err" role="alert">{err}</p>}<button className="btn gold wide">Save</button></>}>
    <p className="field--w">Only save this if they clearly said yes to getting marketing emails from you. This is your proof.</p>
    <Field label="Their email" wide><input type="email" inputMode="email" autoCapitalize="none" autoComplete="off" value={v.email} onChange={e => { set('email', typing(e)); setErr(''); }} /></Field>
    <Field label="How they agreed"><select value={v.how} onChange={e => { set('how', typing(e)); setErr(''); }}><option value="">Choose</option>{HOW.map(h => <option key={h}>{h}</option>)}</select></Field>
    <Field label="Day they agreed"><input type="date" max={s.today} value={v.on} onChange={e => { set('on', typing(e)); setErr(''); }} /></Field>
    <Field label="Note" wide><input value={v.note} onChange={e => set('note', typing(e))} placeholder="At the showing on Main St" /></Field>
  </Sheet>;
}

const WHAT = [['showing', 'Showing'], ['day', 'To-do'], ['week', 'This week'], ['month', 'This month']];
function EventForm({ event, preset = {}, heard, close }) {
  const s = useStore();
  const e0 = event || { type: 'task', scope: 'day', date: s.today, ...preset };
  const [v, set, dirty, setAll] = useForm({ kind: e0.type === 'showing' ? 'showing' : e0.scope || 'day', title: e0.title || '', leadId: e0.leadId || '', address: e0.address || '', date: e0.date, time: e0.time || '', notes: e0.notes || '', importance: importance(e0.importance) });
  const [err, setErr] = useState('');
  const day = v.kind === 'showing' || v.kind === 'day', lead = s.leads.find(l => l.id === v.leadId);
  function save() {
    const title = v.title.trim() || (v.kind === 'showing' && lead?.name) || '';
    if (!title) return setErr(v.kind === 'showing' ? 'Please choose a lead or enter a name.' : 'Please write what needs to be done.');
    if (!v.date) return setErr('Please pick a day.');
    const scope = v.kind === 'week' || v.kind === 'month' ? v.kind : 'day';
    const { kind, ...rest } = v;
    const out = { ...rest, title, type: kind === 'showing' ? 'showing' : 'task', scope, date: scope === 'week' ? weekStart(v.date) : scope === 'month' ? monthStart(v.date) : v.date, time: scope === 'day' ? v.time : '' };
    if (event) s.saveEvent(event.id, { ...out, ...(event.date !== out.date ? { cancelled: false } : {}) }); else s.addEvent(out);
    if (out.type === 'showing' && lead && !event && (lead.stage === 'new' || lead.stage === 'contacted')) s.saveLead(lead.id, { stage: 'showing' }, `Showing booked for ${shortDay(out.date)}`);
    s.say('Saved.'); close();
  }
  return (
    <Sheet title={event ? 'Edit' : 'Add to calendar'} close={close} dirty={dirty || !!heard} onSubmit={save}
      foot={<>{err && <p className="err" role="alert">{err}</p>}<div className={event ? 'two' : ''}><button className="btn gold wide">Save</button>{event && <button type="button" className="btn line red" onClick={() => { s.remove('events', event); close(); }}>Delete</button>}</div></>}>
      <Heard text={heard} />
      <div className="field field--w"><Seg small label="What is it" items={WHAT} value={v.kind} onChange={x => { set('kind', x); setErr(''); }} /></div>
      {v.kind === 'showing' && <Field label="Lead" wide><select value={v.leadId} onChange={e => { const l = s.leads.find(x => x.id === e.target.value); setAll(o => ({ ...o, leadId: e.target.value, title: l ? l.name : o.title })); setErr(''); }}><option value="">Not linked to a lead</option>{[...s.leads].sort((a, b) => a.name.localeCompare(b.name)).map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></Field>}
      <Field label={v.kind === 'showing' ? 'Name' : 'What needs to be done'} wide><input value={v.title} autoFocus={!event && !preset.leadId && !heard} onChange={e => { set('title', typing(e)); setErr(''); }} /></Field>
      {v.kind === 'showing' && <Field label="Address" wide><input value={v.address} onChange={e => set('address', typing(e))} /></Field>}
      {day && <><Field label="Day"><input type="date" value={v.date} onChange={e => set('date', typing(e))} /></Field><Field label="Time"><input type="time" value={v.time} onChange={e => set('time', typing(e))} /></Field>
        <div className="chips field--w">{[['Today', 0], ['Tomorrow', 1], ['1 week', 7]].map(([t, n]) => <button type="button" key={t} aria-pressed={v.date === addDays(s.today, n)} onClick={() => set('date', addDays(s.today, n))}>{t}</button>)}</div></>}
      {v.kind !== 'showing' && <div className="field field--w"><span>Importance</span><Seg label="Importance" items={[['high', 'High'], ['normal', 'Normal'], ['low', 'Low']]} value={v.importance} onChange={x => set('importance', x)} /></div>}
      <Field label="Notes" wide><textarea rows={2} value={v.notes} onChange={e => set('notes', typing(e))} /></Field>
    </Sheet>
  );
}

/* ── Drag by the handle: mouse, finger or pen. Arrow keys work too. ── */
export function useReorder(onDrop) {
  const [drag, setDrag] = useState(null);
  const cb = useRef(); cb.current = onDrop;
  const live = useRef(null);
  const at = (x, y) => {
    const el = document.elementFromPoint(x, y), zone = el?.closest('[data-zone]');
    if (!zone) return null;
    const rows = [...zone.querySelectorAll('[data-row]')].filter(r => r.dataset.row !== live.current?.id);
    const i = rows.findIndex(r => { const b = r.getBoundingClientRect(); return y < b.top + b.height / 2; });
    return { zone: zone.dataset.zone, index: i < 0 ? rows.length : i };
  };
  const handle = (id, zone, index, name) => ({
    type: 'button', className: 'grip', 'aria-label': `Move ${name}. Use the up and down arrow keys.`,
    onPointerDown: e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); live.current = { id, x: e.clientX, y: e.clientY }; setDrag({ id }); },
    onPointerMove: e => {
      if (live.current?.id !== id) return;
      const y = e.clientY; if (y < 90) window.scrollBy(0, -10); else if (y > window.innerHeight - 110) window.scrollBy(0, 10);
      setDrag({ id, dy: y - live.current.y, dx: e.clientX - live.current.x, over: at(e.clientX, y) });
    },
    onPointerUp: e => { if (live.current?.id !== id) return; const to = at(e.clientX, e.clientY), moved = Math.abs(e.clientY - live.current.y) + Math.abs(e.clientX - live.current.x) > 6; live.current = null; setDrag(null); if (to && moved) cb.current(id, to.zone, to.index); },
    onPointerCancel: () => { live.current = null; setDrag(null); },
    onKeyDown: e => { const n = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (n) { e.preventDefault(); if (index + n >= 0) cb.current(id, zone, index + n); } },
  });
  const row = id => ({ 'data-row': id, ...(drag?.id === id ? { 'data-drag': '', style: { transform: `translate(${drag.dx || 0}px, ${drag.dy || 0}px)` } } : {}) });
  return { handle, row, over: drag?.over?.zone };
}

/** A to-do or goal line: tick, name, and tap to edit */
export function TaskRow({ e, grip, rowProps, side }) {
  const s = useStore(), show = useSheet();
  const late = !e.done && (e.scope || 'day') === 'day' && e.date < s.today;
  return (
    <li className={`task${e.done ? ' is-done' : ''}`} {...rowProps}>
      <label className="tick"><input type="checkbox" checked={!!e.done} onChange={() => s.saveEvent(e.id, e.done ? { done: false, doneAt: '' } : { done: true, doneAt: new Date().toISOString(), ...(late ? { date: s.today, time: '' } : {}) })} /><span className="sr">Done: {e.title}</span></label>
      <button className="task__b" onClick={() => show('event', { event: e })}><span>{e.title}</span>{importance(e.importance) === 'high' && !e.done && <em>Important</em>}{late && <small>From {shortDay(e.date)}</small>}{e.notes && !side && <small>{e.notes}</small>}</button>
      {grip && <button {...grip}><Icon n="grip" size={18} /></button>}
    </li>
  );
}
