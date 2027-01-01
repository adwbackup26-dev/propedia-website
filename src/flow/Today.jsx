import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ago, dayItems, habitsOn, isActive, longDay, needsText, openShowings, shortDay, time12, typeName, whenText } from './logic.js';
import { isDue } from './emails.js';
import { openVisits } from './Visit.jsx';
import { useStore } from './store.jsx';
import { AddButton, AddLink, ContactButtons, Face, Header, Icon, MapLink, TaskRow, useSheet } from './ui.jsx';

export default function Today() {
  const s = useStore(), show = useSheet(), go = useNavigate(), { today } = s;
  // New people, and people he already knows who sent another request from the website
  const since = l => l.asked || l.createdAt || '';
  const fresh = s.leads.filter(l => l.stage === 'new' || (l.asked && isActive(l))).sort((a, b) => since(b).localeCompare(since(a)));
  const due = s.leads.filter(l => isActive(l) && l.stage !== 'new' && !l.asked && l.nextDate && l.nextDate <= today).sort((a, b) => a.nextDate.localeCompare(b.nextDate));
  const noNext = s.leads.filter(l => isActive(l) && l.stage !== 'new' && !l.nextDate).length;
  const { timed, todo } = dayItems(s.events, today, today);
  const ask = openShowings(s.events, today, s.clock);
  const askIds = new Set(ask.map(e => e.id));
  const plan = timed.filter(e => !askIds.has(e.id) && !e.cancelled);
  const todos = todo.filter(e => !askIds.has(e.id) && !e.cancelled);
  const habits = habitsOn(s.streak, s.marks, today, today), left = habits.filter(x => x.c === 'none').length;
  const mails = s.leads.filter(l => isDue(l, today)).length;
  const empty = !s.leads.length && !s.events.length;
  return <>
    <Header title="Today" sub={longDay(today)}>
      <Link to="/settings" className="head__icon phone-only" aria-label="Settings"><Icon n="gear" /></Link>
      <AddButton label="Add a lead" onClick={() => show('lead', { onSaved: id => go(`/leads/${id}`) })} />
    </Header>
    <main className="page today">
      <DayLine items={timed.filter(e => !e.cancelled)} clock={s.clock} />
      {empty && <div className="empty"><h2>Bring your leads in</h2><p>Choose the backup file from your current InstantFlow, or tap + to add a lead.</p><Link className="btn gold" to="/settings">Bring in my backup</Link></div>}
      <div className="today__a">
        {fresh.map(l => <section className="newlead" key={l.id}>
          <div className="row"><span className="tag tag--new">{l.stage === 'new' ? 'New lead' : 'Asked again'}, {ago(since(l))}</span><b>{typeName(l.type)}</b></div>
          <Link to={`/leads/${l.id}`}><h2>{l.name}</h2><p>{l.asked ? [l.askedText, needsText(l)].filter(Boolean).join('. ') : needsText(l) || 'No details yet'}</p></Link>
          {l.homesLink && <a className="textlink" href={l.homesLink} target="_blank" rel="noreferrer">See the homes they picked</a>}
          {openVisits(l).length > 0 && <Link className="btn gold wide" to={`/leads/${l.id}`}>Answer the visit request</Link>}
          <ContactButtons lead={l} />
          {l.asked && l.stage !== 'new' && <button className="textlink" onClick={() => s.saveLead(l.id, { asked: '' })}>I have replied</button>}
        </section>)}
        {mails > 0 && <Link className="mailbar" to="/emails"><Icon n="mail" /><b>{mails === 1 ? '1 email is' : `${mails} emails are`} ready to send</b><span>Read and send</span><Icon n="right" size={18} /></Link>}
        <section>
          <div className="row"><h2>Follow up today</h2>{due.length > 0 && <span className="count">{due.length}</span>}</div>
          {due.length ? <ul className="list">{due.map(l => <li key={l.id} className="lead">
            <Face name={l.name} /><Link to={`/leads/${l.id}`}><strong>{l.name}</strong><span className={l.nextDate < today ? 'late' : ''}>{[l.nextDate < today && whenText(l.nextDate, today), l.nextStep || 'Follow up'].filter(Boolean).join('. ')}</span></Link><ContactButtons lead={l} short />
          </li>)}</ul> : <p className="quiet">No follow-ups due today.</p>}
          {noNext > 0 && <Link className="textlink" to="/leads?show=nonext">{noNext === 1 ? '1 lead has' : `${noNext} leads have`} no follow-up date</Link>}
        </section>
      </div>
      <div className="today__b">
        {ask.length > 0 && <section className="ask"><h2>Did this happen?</h2>{ask.map(e => <div key={e.id} className="ask__i">
          <p><strong>{e.title}</strong><br />{[shortDay(e.date), time12(e.time), e.address].filter(Boolean).join(', ')}</p>
          <div className="three"><button className="btn gold" onClick={() => { s.saveEvent(e.id, { done: true, doneAt: new Date().toISOString() }); const l = s.leads.find(x => x.id === e.leadId); if (l) s.saveLead(l.id, {}, `Showing done${e.address ? `: ${e.address}` : ''}`); s.say('Marked as done.'); }}>Yes</button>
            <button className="btn line" onClick={() => show('event', { event: e })}>Move it</button>
            <button className="btn line" onClick={() => { s.saveEvent(e.id, { cancelled: true }); s.say('Marked as cancelled.', () => s.saveEvent(e.id, { cancelled: false })); }}>Cancelled</button></div>
        </div>)}</section>}
        <section>
          <div className="row"><h2>Schedule and to-do</h2><AddLink onClick={() => show('event', { preset: { date: today } })} /></div>
          {!plan.length && !todos.length && <p className="quiet">Nothing planned for today.</p>}
          {plan.length > 0 && <ul className="list">{plan.map(e => <PlanRow key={e.id} e={e} />)}</ul>}
          {todos.length > 0 && <ul className="list">{todos.map(e => <TaskRow key={e.id} e={e} />)}</ul>}
        </section>
        {habits.length > 0 && <section>
          <div className="row"><h2>Habits</h2><Link className="textlink" to="/habits">{left ? `${left} left` : 'All done'}</Link></div>
          <div className="hchips">{habits.map(({ h, c }) => c === 'rest' ? <span key={h.id} className="hchip is-rest">{h.name}<small>Shoot day</small></span>
            : <button key={h.id} className="hchip" aria-pressed={c === 'done'} onClick={() => s.mark(today, h.id, c === 'done' ? '' : 'done')}>{c === 'done' && <Icon n="check" size={16} />}{h.name}</button>)}</div>
        </section>}
      </div>
    </main>
  </>;
}

/** The booked day on one line: showings in gold, other timed items in pale teal, and where he is now */
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const hour = h => `${h % 12 || 12} ${h % 24 >= 12 ? 'pm' : 'am'}`;
function DayLine({ items, clock }) {
  const show = useSheet();
  const from = Math.min(8, ...items.map(e => Math.floor(mins(e.time) / 60))), to = Math.max(20, ...items.map(e => Math.floor(mins(e.time) / 60) + 1));
  const at = m => 100 * (m - from * 60) / ((to - from) * 60), now = mins(clock);
  const next = items.find(e => !e.done && e.time >= clock), shows = items.filter(e => e.type === 'showing').length, rest = items.length - shows;
  return <section className="day" aria-label="Your day">
    <div className="day__next">{next ? <>
      <button onClick={() => show('event', { event: next })}><small>Next</small><b>{time12(next.time)}</b><span>{next.type === 'showing' ? `Showing: ${next.title}` : next.title}{next.address && <><br />{next.address}</>}</span></button>{next.address && <MapLink address={next.address} />}</>
      : <p>{items.length ? 'Nothing else booked today' : 'No showings or timed items today'}</p>}</div>
    {items.length > 0 && <><div className="day__line" aria-hidden="true">
      {items.map(e => <i key={e.id} className={`${e.type === 'showing' ? 's' : ''}${e.done || e.time < clock ? ' past' : ''}`} style={{ left: `${at(mins(e.time))}%`, width: `calc(${100 / (to - from)}% - 3px)` }} />)}
      {now >= from * 60 && now <= to * 60 && <em style={{ left: `${at(now)}%` }} />}
    </div>
    <div className="day__hours" aria-hidden="true">{[0, 1, 2, 3, 4].map(i => from + Math.round(i * (to - from) / 4)).map(h => <span key={h} style={{ left: `${at(h * 60)}%` }}>{hour(h)}</span>)}</div>
    <p className="day__key">{shows > 0 && <span className="s">{shows === 1 ? '1 showing' : `${shows} showings`}</span>}{rest > 0 && <span>{rest === 1 ? '1 other item' : `${rest} other items`}</span>}</p></>}
  </section>;
}
export function PlanRow({ e }) {
  const s = useStore(), show = useSheet();
  return <li className={`plan${e.type === 'showing' ? ' is-show' : ''}${e.done ? ' is-done' : ''}`}><button onClick={() => show('event', { event: e })}><time>{time12(e.time)}</time><span><strong>{e.type === 'showing' ? `Showing: ${e.title}` : e.title}</strong>{(e.address || e.notes) && <small>{e.address || e.notes}</small>}</span></button>
    {e.address && <MapLink address={e.address} />}
    {e.type !== 'showing' && <label className="tick"><input type="checkbox" checked={!!e.done} onChange={() => s.saveEvent(e.id, { done: !e.done, doneAt: e.done ? '' : new Date().toISOString() })} /><span className="sr">Done: {e.title}</span></label>}</li>;
}
