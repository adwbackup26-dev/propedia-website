import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { addDays, addMonths, dayItems, dayNum, dow, goals, isDay, longDay, monthDay, monthName, monthStart, orderAt, time12, weekDays, weekStart } from './logic.js';
import { useStore } from './store.jsx';
import { AddButton, Header, Icon, Seg, TaskRow, useReorder, useSheet } from './ui.jsx';
import { PlanRow } from './Today.jsx';

export default function CalendarPage() {
  const s = useStore(), show = useSheet(), { today } = s;
  const [p, setP] = useSearchParams();
  const wide = typeof window !== 'undefined' && window.innerWidth >= 1000;
  const view = p.get('view') || (wide ? 'week' : 'day'), day = isDay(p.get('day')) ? p.get('day') : today;
  const go = (d, v = view) => setP({ view: v, ...(d === today ? {} : { day: d }) }, { replace: true });
  const step = n => go(view === 'day' ? addDays(day, n) : view === 'week' ? addDays(day, 7 * n) : addMonths(day, n));
  const ws = weekStart(day), ms = monthStart(day);
  const title = view === 'day' ? longDay(day) : view === 'week' ? `${monthDay(ws)} to ${monthDay(addDays(ws, 6))}` : monthName(day);
  const events = s.events.filter(e => !e.cancelled);

  const sort = useReorder((id, zone, index) => {
    const e = s.events.find(x => x.id === id), [scope, date] = zone.split('|');
    const list = (scope === 'day' ? dayItems(events, date, today).todo : goals(events, scope, date, today)).filter(x => x.id !== id);
    const patch = { order: orderAt(list, Math.min(index, list.length)) };
    // Dropping on another day moves it there. Staying on the same day only changes the order.
    if (scope === 'day' && date !== (dayItems(events, date, today).todo.some(x => x.id === id) ? date : '')) Object.assign(patch, { date, time: '' });
    if (e) s.saveEvent(id, patch);
  });
  const Tasks = ({ list, zone, side }) => <ul className={`list drop${sort.over === zone ? ' is-over' : ''}`} data-zone={zone}>{list.map((e, i) => <TaskRow key={e.id} e={e} side={side} rowProps={sort.row(e.id)} grip={sort.handle(e.id, zone, i, e.title)} />)}</ul>;
  const goal = (scope, start, name) => {
    const list = goals(events, scope, start, today), done = list.filter(e => e.done).length;
    return <section><div className="row"><h2>{name}</h2><span className="quiet">{list.length > 0 && `${done} of ${list.length} done`}</span><button className="textlink" onClick={() => show('event', { preset: { scope, date: start } })}>Add</button></div>
      {list.length ? Tasks({ list, zone: `${scope}|${start}`, side: true }) : <p className="quiet">Nothing here yet.</p>}</section>;
  };
  const DayView = d => {
    const { timed, todo } = dayItems(events, d, today);
    return <>
      <section><h2 className="sr">Schedule</h2>{timed.length ? <ul className="sched">{timed.map(e => <Block key={e.id} e={e} />)}</ul> : <p className="quiet">No showings or timed items.</p>}</section>
      <section><div className="row"><h2>{d === today ? 'To do today' : 'To do'}</h2><span className="quiet">{todo.length > 0 && `${todo.filter(e => e.done).length} of ${todo.length} done`}</span><button className="textlink" onClick={() => show('event', { preset: { date: d } })}>Add</button></div>
        {todo.length ? Tasks({ list: todo, zone: `day|${d}` }) : <p className="quiet">Nothing to do yet.</p>}</section>
    </>;
  };
  return <>
    <Header title="Calendar" sub={title}><AddButton label="Add to calendar" onClick={() => show('event', { preset: { date: view === 'month' ? today : day } })} /></Header>
    <main className="page cal">
      <div className="cal__main">
        <div className="cal__bar"><Seg label="View" items={[['day', 'Day'], ['week', 'Week'], ['month', 'Month']]} value={view} onChange={v => go(day, v)} />
          <div className="cal__nav"><button aria-label="Earlier" onClick={() => step(-1)}><Icon n="left" /></button><button className="cal__today" onClick={() => go(today)} disabled={day === today}>Today</button><button aria-label="Later" onClick={() => step(1)}><Icon n="right" /></button></div></div>
        {view === 'day' && <><div className="strip">{weekDays(ws).map(d => { const n = dayItems(events, d, today); return <button key={d} aria-label={longDay(d)} aria-pressed={d === day} className={d === today ? 'is-today' : ''} onClick={() => go(d)}><span>{dow(d)}</span><b>{dayNum(d)}</b><i className={n.timed.length + n.todo.length ? 'dot' : ''} /></button>; })}</div>{DayView(day)}</>}
        {view === 'week' && <div className="week">{weekDays(ws).map(d => { const { timed, todo } = dayItems(events, d, today), zone = `day|${d}`; return <section key={d} className={`${d === today ? 'is-today' : ''}${sort.over === zone ? ' is-over' : ''}`} data-zone={zone}>
          <button className="week__h" onClick={() => go(d, 'day')} aria-label={`Open ${longDay(d)}`}>{dow(d)} {dayNum(d)}</button>
          {timed.length > 0 && <ul className="sched">{timed.map(e => <Block key={e.id} e={e} small />)}</ul>}
          {todo.length > 0 && <ul className="list">{todo.map((e, i) => <TaskRow key={e.id} e={e} side rowProps={sort.row(e.id)} grip={sort.handle(e.id, zone, i, e.title)} />)}</ul>}
          <button className="week__add" aria-label={`Add on ${longDay(d)}`} onClick={() => show('event', { preset: { date: d } })}>Add</button></section>; })}</div>}
        {view === 'month' && <><div className="month"><div className="month__h">{weekDays(ws).map(d => <span key={d}>{dow(d)}</span>)}</div>{Array.from({ length: 42 }, (_, i) => addDays(weekStart(ms), i)).filter((d, i) => i < 35 || monthStart(weekStart(d)) === ms).map(d => { const { timed, todo } = dayItems(events, d, today), all = [...timed, ...todo]; return <button key={d} className={`${d.slice(0, 7) !== ms.slice(0, 7) ? 'is-out' : ''}${d === today ? ' is-today' : ''}`} aria-label={`${longDay(d)}, ${all.length} ${all.length === 1 ? 'item' : 'items'}`} onClick={() => go(d, 'day')}><b>{dayNum(d)}</b>{all.slice(0, 3).map(e => <span key={e.id} className={`${e.type === 'showing' ? 's' : ''}${e.done ? ' is-done' : ''}`}>{e.title}</span>)}{all.length > 0 && <em>{all.length}</em>}{all.length > 3 && <small>{all.length - 3} more</small>}</button>; })}</div></>}
      </div>
      <aside className="cal__side">{view !== 'day' && wide && goalToday()}{goal('week', ws, ws === weekStart(today) ? 'This week' : `Week of ${monthDay(ws)}`)}{goal('month', ms, ms === monthStart(today) ? 'This month' : monthName(ms))}</aside>
    </main>
  </>;
  function goalToday() {
    const { todo } = dayItems(events, today, today);
    return <section><div className="row"><h2>Today</h2><button className="textlink" onClick={() => show('event', { preset: { date: today } })}>Add</button></div>{todo.length ? <ul className="list">{todo.map(e => <TaskRow key={e.id} e={e} side />)}</ul> : <p className="quiet">Nothing to do.</p>}</section>;
  }
}
function Block({ e, small }) {
  const show = useSheet();
  if (small) return <li className={`block block--s${e.type === 'showing' ? ' is-show' : ''}${e.done ? ' is-done' : ''}`}><button onClick={() => show('event', { event: e })}><time>{time12(e.time)}</time><strong>{e.type === 'showing' ? `Showing: ${e.title}` : e.title}</strong></button></li>;
  return <PlanRow e={e} />;
}
