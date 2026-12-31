import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fullDate, iso, shortDay, whenText } from './logic.js';
import { FROM, PLANS, bodyHtml, canGet, emailOf, fill, isDue, nextStep, planFor, planText, running, startPlan } from './emails.js';
import { sendEmail, useStore } from './store.jsx';
import { Field, Header, Sheet, useSheet } from './ui.jsx';

const Letter = ({ text }) => <div className="letter" dangerouslySetInnerHTML={{ __html: bodyHtml(text) }} />;   // bodyHtml makes every character safe first
const stop = (s, l, why) => { s.saveLead(l.id, { plan: { ...l.plan, ended: why } }, `Email plan stopped: ${why.toLowerCase()}`); s.say(`Emails to ${l.name} are stopped.`); };

export function EmailsPage() {
  const s = useStore(), { today } = s;
  const ready = s.leads.filter(l => isDue(l, today)).sort((a, b) => a.plan.next.localeCompare(b.plan.next));
  const later = s.leads.filter(l => running(l) && canGet(l) && !isDue(l, today)).sort((a, b) => a.plan.next.localeCompare(b.plan.next));
  const free = s.leads.filter(l => canGet(l) && !l.plan?.key && planFor(l.type));
  const [n, setN] = useState(20);
  return <>
    <Header title="Emails" sub={`From ${FROM.email}. Replies come to your Gmail`} />
    <main className="page mails">
      <section><h2>Ready to send</h2>{ready.length ? ready.slice(0, n).map(l => <Ready key={`${l.id}-${l.plan.step}`} l={l} />) : <p className="quiet">No emails are due today.</p>}{ready.length > n && <button className="textlink" onClick={() => setN(n + 20)}>Show more</button>}</section>
      {free.length > 0 && <section><h2>Agreed to emails, not in a plan</h2><ul className="list">{free.map(l => <li key={l.id} className="old"><Link to={`/leads/${l.id}`}><b>{l.name}</b><small>{PLANS[planFor(l.type)].name} plan</small></Link><button className="btn line" onClick={() => { s.saveLead(l.id, { plan: startPlan(planFor(l.type), today) }, `Email plan started: ${PLANS[planFor(l.type)].name}`); s.say(`${l.name} is in the plan. The first email is ready above.`); }}>Start</button></li>)}</ul></section>}
      <section><h2>Your plans</h2><ul className="list plans">{Object.entries(PLANS).map(([k, p]) => { const c = s.leads.filter(l => l.plan?.key === k && running(l) && canGet(l)).length; return <li key={k}><Link to={`/emails/${k}`}><span><b>{p.name}</b><small>{p.emails.length} emails over {Math.round(p.days.at(-1) / 7)} weeks, {c === 1 ? '1 person' : `${c} people`}</small></span><span className={s.mail?.[k]?.approvedAt ? 'quiet' : 'todo'}>{s.mail?.[k]?.approvedAt ? 'Approved' : 'Read and approve'}</span></Link></li>; })}</ul></section>
      {later.length > 0 && <section><h2>Coming up</h2><ul className="list">{later.map(l => <li key={l.id} className="old"><Link to={`/leads/${l.id}`}><b>{l.name}</b><small>{planText(l)}</small></Link><span className="quiet">{whenText(l.plan.next, today)}</span></li>)}</ul></section>}
    </main>
  </>;
}
function Ready({ l }) {
  const s = useStore(), p = PLANS[l.plan.key], base = emailOf(s.mail, l.plan.key, l.plan.step);
  const [mine, setMine] = useState(null), [edit, setEdit] = useState(false), [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const e = mine || { subject: fill(base.subject, l), body: fill(base.body, l) }, ok = s.mail?.[l.plan.key]?.approvedAt;
  async function go() {
    setBusy(true); setMsg('');
    try { await sendEmail({ leadId: l.id, step: l.plan.step, ...(mine || {}) }); s.say(`Email sent to ${l.name}.`); } catch (err) { setMsg(err.message); }
    setBusy(false);
  }
  return <article className="mail">
    <div className="row"><Link to={`/leads/${l.id}`}><b>{l.name}</b></Link><span className="quiet">{p.name}, email {l.plan.step + 1} of {p.emails.length}</span></div>
    <h3>{e.subject}</h3>
    {open ? <Letter text={e.body} /> : null}
    <button className="textlink" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Read it'}</button>
    {ok ? <div className="three"><button className="btn gold" disabled={busy} onClick={go}>{busy ? 'Sending…' : 'Send'}</button><button className="btn line" disabled={busy} onClick={() => setEdit(true)}>Edit</button>
      <button className="btn line" disabled={busy} onClick={() => { const before = l.plan; s.saveLead(l.id, { plan: nextStep(l.plan, s.today) }, `Email ${l.plan.step + 1} skipped`); s.say('Skipped.', () => s.saveLead(l.id, { plan: before })); }}>Skip</button></div>
      : <Link className="btn gold" to={`/emails/${l.plan.key}`}>Read and approve the {p.name} plan first</Link>}
    {msg && <p className="err" role="alert">{msg}</p>}
    <button className="textlink" onClick={() => stop(s, l, 'They replied')}>They replied, stop the plan</button>
    {edit && <Wording title={`Email to ${l.name}`} e={e} close={() => setEdit(false)} save={x => { setMine(x); setOpen(true); }} note="This changes only this one email. To change it for everyone, edit the plan." button="Use this wording" />}
  </article>;
}
function Wording({ title, e, close, save, note, button }) {
  const [v, setV] = useState(e), [err, setErr] = useState('');
  return <Sheet title={title} close={close} dirty={v.subject !== e.subject || v.body !== e.body} foot={<>{err && <p className="err" role="alert">{err}</p>}<button className="btn gold wide">{button}</button></>}
    onSubmit={() => { if (!v.subject.trim() || !v.body.trim()) return setErr('The subject and the email cannot be empty.'); save({ subject: v.subject.trim(), body: v.body.trim() }); close(); }}>
    <Field label="Subject" wide><input value={v.subject} maxLength={150} onChange={x => setV({ ...v, subject: x.target.value })} /></Field>
    <div className="field--w big"><Field label="Email" hint="Start a line with - for a bullet. Links look like [words](https://propedia.ca)."><textarea value={v.body} maxLength={10000} onChange={x => setV({ ...v, body: x.target.value })} /></Field></div>
    <p className="quiet field--w">{note}</p>
  </Sheet>;
}

export function PlanPage() {
  const { key } = useParams(), s = useStore(), p = PLANS[key];
  const [edit, setEdit] = useState(-1), [busy, setBusy] = useState(-1), [msg, setMsg] = useState('');
  if (!p) return <><Header title="Plan not found" back={['/emails', 'Emails']} /><main className="page" /></>;
  const ok = s.mail?.[key]?.approvedAt;
  async function test(i) { setBusy(i); setMsg(''); try { await sendEmail({ test: true, key, step: i }); s.say('Test sent to your Gmail.'); } catch (e) { setMsg(`${i}|${e.message}`); } setBusy(-1); }
  const approve = <section className="next"><div><p>{ok ? `Approved ${fullDate(iso(new Date(ok)))}` : 'Nothing goes out until you approve'}</p><b>{ok ? 'You still tap Send for every email' : 'Happy with all the wording?'}</b></div>{ok ? <button className="btn line" onClick={() => { s.saveMail({ [key]: { approvedAt: '' } }); s.say('Paused. No emails can go out from this plan.'); }}>Pause this plan</button> : <button className="btn gold" onClick={() => { s.saveMail({ [key]: { approvedAt: new Date().toISOString() } }); s.say(`${p.name} plan approved.`); }}>Approve all {p.emails.length}</button>}</section>;
  return <>
    <Header title={`${p.name} emails`} sub={`${p.emails.length} emails over ${Math.round(p.days.at(-1) / 7)} weeks`} back={['/emails', 'Emails']} />
    <main className="page mails">{ok && approve}
      {p.emails.map((_, i) => { const e = emailOf(s.mail, key, i); return <section className="mail" key={i}><div className="row"><span className="tag">{p.days[i] === 0 ? 'First day' : `Day ${p.days[i]}`}</span><span className="quiet">{i + 1} of {p.emails.length}</span></div><h3>{e.subject}</h3><Letter text={e.body} />
        <div className="btns"><button className="btn line" onClick={() => setEdit(i)}>Edit</button><button className="btn line" disabled={busy >= 0} onClick={() => test(i)}>{busy === i ? 'Sending…' : 'Send me a test'}</button></div>{msg.startsWith(`${i}|`) && <p className="err" role="alert">{msg.slice(msg.indexOf('|') + 1)}</p>}</section>; })}
      {!ok && approve}
      <p className="quiet">{'{name}'} becomes their first name. Your name, brokerage, address and an Unsubscribe link are added to every email by themselves.</p>
    </main>
    {edit >= 0 && <Wording title={`${p.name}, email ${edit + 1}`} e={emailOf(s.mail, key, edit)} close={() => setEdit(-1)} button="Save" note="This changes the email for everyone who has not received it yet." save={x => { s.saveMail({ [key]: { edits: { [edit]: x } } }); s.say('Saved.'); }} />}
  </>;
}

/** The email part of a lead's page */
export function MailBox({ lead: l }) {
  const s = useStore(), show = useSheet(), key = planFor(l.type);
  return <section><h2>Emails</h2>
    {l.emailOk ? <><p>Agreed on {fullDate(iso(new Date(l.emailOkAt)))}{l.emailOkHow && `. ${l.emailOkHow}`}</p>{l.plan?.key && <p><b>{planText(l)}</b>{running(l) && canGet(l) && `. Next: ${shortDay(l.plan.next)}`}</p>}
      <div className="btns">{running(l) ? <button className="btn line" onClick={() => stop(s, l, 'Stopped by you')}>Stop the plan</button>
        : canGet(l) && (key ? <button className="btn line" onClick={() => { s.saveLead(l.id, { plan: startPlan(key, s.today) }, `Email plan started: ${PLANS[key].name}`); s.say('Started. The first email is on the Emails page.'); }}>{l.plan?.key ? 'Start again' : `Start the ${PLANS[key].name} plan`}</button> : <p className="quiet">Choose Lease, Buy, Sell or Landlord first, with Edit.</p>)}
        <button className="textlink" onClick={() => { s.saveLead(l.id, { emailOk: false, ...(running(l) ? { plan: { ...l.plan, ended: 'Asked to stop' } } : {}) }, 'Asked to stop emails'); s.say('Saved. They will not get plan emails.'); }}>They asked to stop</button></div></>
      : <><p className="quiet">{l.emailOffAt ? `Unsubscribed on ${fullDate(iso(new Date(l.emailOffAt)))}. No plan emails.` : 'They have not agreed to marketing emails.'}</p><button className="btn line" onClick={() => show('consent', { lead: l })}>They agreed</button></>}
  </section>;
}
