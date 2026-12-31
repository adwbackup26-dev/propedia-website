// The microphone: listen, show what was understood, and save only after he taps Save.
// Chrome turns the voice into words. voice.js turns the words into a change.
import React, { useEffect, useRef, useState } from 'react';
import { fullDate, money, shortDay, stageName, time12, typeName } from './logic.js';
import { useStore } from './store.jsx';
import { Field, Heard, Icon, NextFields, Sheet, useSheet } from './ui.jsx';
import { FIELD, findPeople, understand } from './voice.js';

const Speech = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
const TROUBLE = {
  'not-allowed': 'The microphone is turned off for this site. Tap the icon beside the web address, choose Permissions, and allow the microphone.',
  'service-not-allowed': 'The microphone is turned off for this site. Tap the icon beside the web address, choose Permissions, and allow the microphone.',
  'audio-capture': 'No microphone was found on this device.', network: 'Turning voice into words needs the internet. Check your connection and try again.',
  'no-speech': 'I did not hear anything. Tap the microphone and try again.',
};

export function VoiceSheet({ about, close }) {
  const s = useStore(), show = useSheet();
  const [on, setOn] = useState(false);
  const [text, setText] = useState('');
  const [err, setErr] = useState(Speech ? '' : 'This browser cannot listen. Type it here, or use the microphone on your keyboard.');
  const [plan, setPlan] = useState(null);
  const rec = useRef(null), live = useRef(true);
  const ctx = { leads: s.leads, events: s.events, habits: (s.streak?.habits || []).filter(h => !h.archivedOn), today: s.today, about: s.leads.find(l => l.id === about) };

  function read(said) {
    const t = said.trim();
    if (!t) return;
    const p = understand(t, ctx);
    if (p.act === 'add') return show('lead', { preset: p.lead, heard: t });
    if (p.act === 'event') return show('event', { preset: p.event, heard: t });
    if (p.act === 'close' && p.people.length === 1) return show('close', { lead: p.people[0] });
    setText(t); setPlan(p);
  }
  function start() {
    if (!Speech) return;
    rec.current?.abort();
    const r = new Speech(); rec.current = r;
    r.lang = 'en-CA'; r.interimResults = true; r.maxAlternatives = 5;
    let best = '', failed = false;
    r.onresult = e => {
      const all = [...e.results];
      if (rec.current === r) setText(all.map(x => x[0].transcript).join(' ').trim());
      if (!all.every(x => x.isFinal)) return;
      const lines = Array.from({ length: Math.max(...all.map(x => x.length)) }, (_, i) => all.map(x => (x[i] || x[0]).transcript).join(' ').trim());
      // Chrome offers a few versions. If the first has no name he knows and another one does, use that one
      best = findPeople(s.leads, lines[0]).length || /\b(?:new|add)\b/i.test(lines[0]) ? lines[0] : lines.find(x => findPeople(s.leads, x).length) || lines[0];
    };
    r.onerror = e => { failed = true; if (rec.current === r && e.error !== 'aborted') setErr(TROUBLE[e.error] || 'That did not work. Please try again, or type it below.'); };
    r.onend = () => { if (rec.current !== r || !live.current) return; setOn(false); if (best) read(best); else if (!failed) setErr(TROUBLE['no-speech']); };
    setErr(''); setText(''); setPlan(null); setOn(true);
    try { r.start(); } catch { setOn(false); setErr('That did not work. Please try again.'); }
  }
  useEffect(() => { live.current = true; start(); return () => { live.current = false; rec.current?.abort(); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (plan) return <Check key={text} plan={plan} said={text} close={close} />;
  const name = ctx.about?.name || s.leads.find(l => l.stage !== 'closed' && l.stage !== 'lost')?.name || 'Marcus', short = name.trim().split(/\s+/)[0];
  return (
    <Sheet title="Speak" close={close} dirty={!on && !!text} onSubmit={() => read(text)} foot={!on && <button className="btn gold wide" disabled={!text.trim()}>Continue</button>}>
      <div className="listen">
        {Speech && <button type="button" className={`listen__b${on ? ' is-on' : ''}`} aria-label={on ? 'Stop listening' : 'Start listening'} onClick={() => (on ? rec.current?.stop() : start())}><Icon n={on ? 'stop' : 'mic'} size={36} fill={on} /></button>}
        <div aria-live="polite">{on ? <p className="listen__t">{text || 'Listening…'}</p> : err && <p className="err" role="alert">{err}</p>}{on && <p className="quiet">Tap the square when you are done</p>}</div>
      </div>
      {!on && <Field label="Or type it" wide><textarea rows={2} value={text} onChange={e => setText(e.target.value)} /></Field>}
      {!text && <ul className="say" aria-label="Things you can say">
        <li>New lead, Sam, 2 bed, Milton, 2,700</li><li>Note for {short}, wants parking</li><li>Follow up {short} on Friday</li><li>Showing with {short} tomorrow at 3 pm</li>
      </ul>}
      <p className="quiet field--w">Chrome uses Google to turn your voice into words. InstantFlow keeps only what you save.</p>
    </Sheet>
  );
}

const say = (k, v) => (!v ? '' : k === 'budget' || k === 'budgetMin' ? money(v) : k === 'type' ? typeName(v) : k === 'stage' ? stageName(v) : k === 'moveDate' ? fullDate(v) : String(v));

function Check({ plan, said, close }) {
  if (plan.act === 'done') return <CheckItems del={false} {...{ plan, said, close }} />;
  if (plan.act === 'delete') return <CheckItems del {...{ plan, said, close }} />;
  return <CheckLead {...{ plan, said, close }} />;
}

function CheckLead({ plan, said, close }) {
  const s = useStore(), show = useSheet();
  const unsure = plan.act === 'unsure';
  const [id, setId] = useState(plan.people.length === 1 ? plan.people[0].id : '');
  const [patch, setPatch] = useState(plan.patch || {});
  const [note, setNote] = useState(unsure ? said : plan.note || '');
  const [err, setErr] = useState('');
  const lead = s.leads.find(l => l.id === id), { nextStep = '', nextDate = '', ...rest } = patch;
  const rows = Object.entries(rest).filter(([k, v]) => v && String(lead?.[k] ?? '') !== String(v) && !(k === 'stage' && v === 'contacted' && lead && lead.stage !== 'new'));
  const drop = k => setPatch(({ [k]: _, ...o }) => o);
  function save() {
    if (!lead) return setErr('Please choose the lead first.');
    if (plan.act === 'close') return show('close', { lead });
    const out = Object.fromEntries(rows);
    if (out.budget && !out.budgetMin && lead.budgetMin) out.budgetMin = '';   // one new number replaces an old range
    if (nextDate || nextStep) Object.assign(out, { nextStep: nextStep || lead.nextStep || '', ...(nextDate ? { nextDate } : {}) });
    if (lead.asked && plan.talked) out.asked = '';
    const log = [out.stage && out.stage !== lead.stage && `Moved to ${stageName(out.stage)}`, note.trim()].filter(Boolean).join('. ');
    if (!Object.keys(out).length && !log) return setErr('There is nothing to save yet.');
    s.saveLead(lead.id, out, log || undefined);
    s.say(nextDate ? `Saved for ${lead.name}. Next follow-up ${shortDay(nextDate)}.` : `Saved for ${lead.name}.`); close();
  }
  const options = [...s.leads].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  const several = plan.people.length > 1;
  return (
    <Sheet title={unsure ? 'What should I do with this?' : lead ? `Update ${lead.name}?` : 'Who is this about?'} close={close} dirty onSubmit={save}
      foot={<>{err && <p className="err" role="alert">{err}</p>}<button className="btn gold wide">{plan.act === 'close' ? 'Continue' : unsure ? 'Save as a note' : 'Save'}</button></>}>
      <Heard text={said} />
      {unsure && <div className="two field--w"><button type="button" className="btn line" onClick={() => show('lead', { preset: { notes: said }, heard: said })}>New lead</button><button type="button" className="btn line" onClick={() => show('event', { preset: { title: said, date: s.today }, heard: said })}>New to-do</button></div>}
      {several && <div className="pick" role="group" aria-label="Who is this about">{plan.people.map(p => <button type="button" key={p.id} aria-pressed={id === p.id} onClick={() => { setId(p.id); setErr(''); }}>{p.name}<small>{[typeName(p.type), stageName(p.stage), p.area].filter(Boolean).join(', ')}</small></button>)}</div>}
      <Field label={several ? 'Or someone else' : unsure ? 'Or save it as a note for' : 'Lead'} wide><select value={id} onChange={e => { setId(e.target.value); setErr(''); }}><option value="">Choose a lead</option>{options.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></Field>
      {rows.length > 0 && <ul className="change" aria-label="Changes">{rows.map(([k, v]) => <li key={k}><div><span>{FIELD[k]}</span>{lead && say(k, lead[k]) && <s>{say(k, lead[k])}</s>}<b>{say(k, v)}</b></div><button type="button" aria-label={`Do not change ${FIELD[k]}`} onClick={() => drop(k)}><Icon n="x" size={18} /></button></li>)}</ul>}
      {plan.act !== 'close' && <>
        <Field label="Note for the history" wide><textarea rows={2} value={note} onChange={e => { setNote(e.target.value); setErr(''); }} /></Field>
        {(!unsure && (nextDate || nextStep)) && <NextFields v={{ nextStep, nextDate }} set={(k, v) => setPatch(o => ({ ...o, [k]: v }))} />}
      </>}
    </Sheet>
  );
}

function CheckItems({ plan, said, del, close }) {
  const s = useStore();
  const [i, setI] = useState(plan.items.length === 1 ? 0 : -1);
  const it = plan.items[i], title = x => (x.x.name || x.x.title);
  const more = ({ kind, x }) => (kind === 'leads' ? `Lead, ${stageName(x.stage)}` : kind === 'habit' ? 'Habit, today' : [x.type === 'showing' ? 'Showing' : x.scope === 'week' ? 'Goal for the week' : x.scope === 'month' ? 'Goal for the month' : 'To-do', shortDay(x.date), time12(x.time)].filter(Boolean).join(', '));
  function save() {
    if (!it) return;
    if (del) { s.remove(it.kind, it.x); return close(); }
    if (it.kind === 'habit') s.mark(s.today, it.x.id, 'done');
    else {
      const late = it.x.type !== 'showing' && (it.x.scope || 'day') === 'day' && it.x.date < s.today;
      s.saveEvent(it.x.id, { done: true, doneAt: new Date().toISOString(), ...(late ? { date: s.today, time: '' } : {}) });
      if (it.x.type === 'showing' && it.x.leadId) s.saveLead(it.x.leadId, {}, `Showing done${it.x.address ? `: ${it.x.address}` : ''}`);
    }
    s.say(`${title(it)} is done.`); close();
  }
  return (
    <Sheet title={del ? (it ? `Delete ${title(it)}?` : 'Delete which one?') : it ? 'Mark as done?' : 'Which one is done?'} close={close} onSubmit={save}
      foot={<button className={`btn wide ${del ? 'danger' : 'gold'}`} disabled={!it}>{del ? 'Delete' : 'Mark as done'}</button>}>
      <Heard text={said} />
      <div className="pick" role="group" aria-label="Choose one">{plan.items.map((x, k) => <button type="button" key={x.x.id} aria-pressed={i === k} onClick={() => setI(k)}>{title(x)}<small>{more(x)}</small></button>)}</div>
      {del && <p className="err field--w">This removes it from InstantFlow. You can restore it in Settings for 30 days.</p>}
    </Sheet>
  );
}
