// Visit requests from propedia.ca/booking/...: his answer (confirm, another time, not a fit) and the link he sends out.
// Every answer opens in his own email app, written and ready. Nothing goes out until he presses send there.
import React, { useEffect, useState } from 'react';
import { COMMON_LINK, WINDOWS, visitLink, visitMessage } from '../../lib/visitOptions.js';
import { fullDate, longDay, money, shortDay, time12 } from './logic.js';
import { useStore } from './store.jsx';
import { Field, Icon, Sheet, useSheet } from './ui.jsx';

export const openVisits = l => (l.visits || []).filter(v => !v.status);
const first = l => l.name.trim().split(/\s+/)[0];
const people = v => (v.people === '1' ? '1 person' : `${v.people} people`);

const Facts = ({ rows }) => <dl className="facts">{rows.filter(x => x[1]).map(([a, b, bad]) => <div key={a} className={`${b.length > 22 ? 'w' : ''}${bad ? ' vreq__no' : ''}`}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>;

export function VisitBox({ lead }) {
  const show = useSheet();
  return openVisits(lead).map(v => <section key={v.id} className="vreq">
    <div className="row"><h2>Wants to visit</h2><span className="quiet">{shortDay(new Date(v.at).toLocaleDateString('en-CA'))}</span></div>
    <p className="vreq__h">{v.key ? <a href={`https://propedia.ca/listing/${v.key}`} target="_blank" rel="noreferrer">{v.home}</a> : <b>{v.home || 'Home not given. Check your chat with them.'}</b>}{v.rent ? <span>{money(v.rent)} a month</span> : null}</p>
    <p className="vreq__w"><b>{v.days.map(shortDay).join(' or ')}</b><span>{v.times.join(' or ')}</span></p>
    <Facts rows={[['Living there', people(v)], ['Move-in', fullDate(v.move)], ['Renting now?', v.rented], ['Gets paid by', v.paid, v.paid === 'Both'], ['Total income', `${money((v.signers || []).reduce((t, x) => t + x.income, 0))} a month`]]} />
    {(v.signers || []).map((x, i, all) => <div key={i} className="vreq__s">{all.length > 1 && <h3>Person {i + 1}, signs the lease</h3>}
      <Facts rows={[['Income from', x.source], ['Income', x.income ? `${money(x.income)} a month` : 'No income'], ['Credit score', x.credit, x.credit === 'Below 600'], ['From work', x.other && x.work ? money(x.work) : ''], [x.kinds?.join(', ') || 'Other income', x.other ? money(x.other) : ''], ['Papers', x.proof.join(', ')]]} /></div>)}
    {v.note && <p className="vreq__n">“{v.note}”</p>}
    <button className="btn gold wide" onClick={() => show('visit', { lead, v, how: 'yes' })}>Confirm a time</button>
    <div className="two"><button className="btn line" onClick={() => show('visit', { lead, v, how: 'other' })}>Suggest another</button><button className="btn line" onClick={() => show('visit', { lead, v, how: 'no' })}>Not a fit</button></div>
  </section>);
}

const MAIL = {
  yes: (l, v, d, t) => [`Your visit is confirmed: ${v.home}`, `Hi ${first(l)},

Thank you for your patience. Your visit is confirmed:

${v.home}
${longDay(d)} at ${time12(t)}

I will meet you there. If anything changes, please reply to this email.

Looking forward to meeting you!

Anirudha`],
  other: (l, v, d, t) => [`Another time for your visit: ${v.home}`, `Hi ${first(l)},

Thank you for your patience. I am sorry, the times you picked are not available for ${v.home}.

Would ${longDay(d)} at ${time12(t)} work for you? Please reply with a yes, or with a time that suits you better, and I will arrange it.

Thank you!

Anirudha`],
  no: (l, v) => [`Your visit request: ${v.home}`, `Hi ${first(l)},

Thank you so much for your interest in ${v.home}, and for taking the time to answer the questions.

I am sorry, I am not able to arrange a visit for this home. I would be happy to help you find another one. Please reply with the areas you like and your budget, and I will look for you.

Thank you!

Anirudha`],
};
const WORD = { yes: 'Confirmed', other: 'Another time suggested', no: 'Not a fit' };
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

export function VisitForm({ lead, v, how, close }) {
  const s = useStore();
  const [date, setDate] = useState(v.days.find(d => d >= s.today) || s.today), [time, setTime] = useState(WINDOWS.find(w => w[0] === v.times[0])?.[1] || '12:00');
  const [home, setHome] = useState(v.home || ''), name = home.trim() || 'the home you asked about';
  const [own, setOwn] = useState(null), [err, setErr] = useState('');
  const [subject, draft] = date && time ? MAIL[how](lead, { ...v, home: name }, date, time) : ['', ''], body = own ?? draft;
  const near = how === 'no' || !time ? [] : s.events.filter(e => e.date === date && e.time && !e.cancelled && !e.done && Math.abs(mins(e.time) - mins(time)) < 75);
  const href = `mailto:${encodeURIComponent(lead.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`;
  function done(e) {
    if (how === 'yes' && !home.trim()) { e.preventDefault(); return setErr('Please write the address of the home.'); }
    if (!date || !time) { e.preventDefault(); return setErr('Please choose a day and a time.'); }
    if (how !== 'no' && date < s.today) { e.preventDefault(); return setErr('That day has passed. Please choose another.'); }
    const at = how === 'no' ? '' : `${shortDay(date)}, ${time12(time)}`;
    if (how === 'yes') s.addEvent({ type: 'showing', leadId: lead.id, title: lead.name, address: home.trim(), date, time, notes: '' });
    s.saveLead(lead.id, {
      visits: lead.visits.map(x => (x.id === v.id ? { ...x, home: home.trim(), status: [WORD[how], at].filter(Boolean).join(': ') } : x)), asked: '',
      ...(how === 'yes' && (lead.stage === 'new' || lead.stage === 'contacted') ? { stage: 'showing' } : lead.stage === 'new' ? { stage: 'contacted' } : {}),
    }, `Visit to ${name}. ${[WORD[how], at].filter(Boolean).join(': ')}`);
    s.say(how === 'yes' ? 'Added to your calendar. Now press send in your email.' : 'Saved. Now press send in your email.');
    setTimeout(close, 50);
  }
  return <Sheet title={{ yes: 'Confirm the visit', other: 'Suggest another time', no: 'Not a fit' }[how]} close={close} dirty={own !== null}
    foot={<>{err && <p className="err" role="alert">{err}</p>}<a className="btn gold wide" href={href} onClick={done}><Icon n="mail" />&nbsp;{how === 'yes' ? 'Save and open email' : 'Open email'}</a></>}>
    <p className="field--w">{{ yes: 'Call the landlord first. Once they say yes, choose the time here.', other: `${first(lead)} asked for ${v.days.map(shortDay).join(' or ')}, ${v.times.join(' or ')}.`, no: 'Please look at income, credit and rental history together before you decide.' }[how]}</p>
    {!v.home && <Field label={how === 'yes' ? 'Address of the home' : 'Address of the home, if you know it'} wide><input value={home} autoComplete="off" onChange={e => { setHome(e.target.value); setErr(''); }} /></Field>}
    {how !== 'no' && <><Field label="Day"><input type="date" min={s.today} value={date} onChange={e => { setDate(e.target.value); setErr(''); }} /></Field><Field label="Time"><input type="time" step="900" value={time} onChange={e => { setTime(e.target.value); setErr(''); }} /></Field></>}
    {how === 'yes' && v.days.length > 1 && <div className="chips field--w">{v.days.filter(d => d >= s.today).map(d => <button type="button" key={d} aria-pressed={date === d} onClick={() => setDate(d)}>{shortDay(d)}</button>)}</div>}
    {near.length > 0 && <div className="warn field--w"><span>Close to something else: {near.map(e => `${e.title}, ${time12(e.time)}`).join('; ')}.</span></div>}
    <Field label={`Email to ${lead.email}`} wide><textarea rows={11} value={body} onChange={e => setOwn(e.target.value)} /></Field>
    {own !== null && <button type="button" className="textlink field--w" onClick={() => setOwn(null)}>Put back the usual words</button>}
  </Sheet>;
}

/** The first message and its link: one common link for every rental, or a link for one home from its MLS number. */
export function VisitLinkForm({ close }) {
  const s = useStore();
  const [v, setV] = useState(''), [home, setHome] = useState(null), [msg, setMsg] = useState('');
  const key = (v.trim().match(/(?:listing|booking|visit)\/([A-Za-z0-9-]{3,40})/) || v.trim().match(/^([A-Za-z]\d{5,12})$/))?.[1]?.toUpperCase();
  useEffect(() => {
    setHome(null); setMsg('');
    if (!key) return undefined;
    let on = true;
    const t = setTimeout(async () => {
      const r = await fetch(`/api/listing?listingKey=${key}`).catch(() => null), d = await r?.json().catch(() => null);
      if (!on) return;
      const l = d?.listing;
      if (!r || r.status >= 500) setMsg('Could not check this home. Please try again in a minute.');
      else if (!l) setMsg('No home found with this number. Please check it.');
      else if (l.TransactionType !== 'For Lease') setMsg('This home is for sale. Visit links are for rentals.');
      else if (l.StandardStatus === 'Closed') setMsg('This home is already leased.');
      else setHome(l);
    }, 400);
    return () => { on = false; clearTimeout(t); };
  }, [key]);
  const link = key && visitLink(key);
  const copy = async (text, said) => { try { await navigator.clipboard.writeText(text); s.say(said); } catch { setMsg('Your phone did not allow copying. Press and hold the text to copy it.'); } };
  return <Sheet title="Booking link" close={close} foot={!key ? <div className="two"><button type="button" className="btn gold" onClick={() => copy(visitMessage(COMMON_LINK), 'Message copied. Paste it in the chat.')}>Copy message</button><button type="button" className="btn line" onClick={() => copy(COMMON_LINK, 'Link copied.')}>Copy link only</button></div> : home && <div className="two"><button type="button" className="btn gold" onClick={() => copy(visitMessage(link), 'Message copied. Paste it in the chat.')}>Copy message</button><button type="button" className="btn line" onClick={() => copy(link, 'Link copied.')}>Copy link only</button></div>}>
    {!key && <p className="vmsg field--w">{visitMessage(COMMON_LINK)}</p>}
    <Field label="Link for one home only? MLS number (optional)" wide><input value={v} autoCapitalize="characters" autoComplete="off" placeholder="W1234567" onChange={e => setV(e.target.value)} /></Field>
    {key && !home && !msg && <p className="quiet field--w">Checking…</p>}{msg && <p className="err field--w" role="alert">{msg}</p>}
    {home && <><p className="field--w"><b>{home.UnparsedAddress}</b>{home.ListPrice ? <><br />{money(home.ListPrice)} a month</> : null}</p><p className="vmsg field--w">{visitMessage(link)}</p></>}
  </Sheet>;
}
