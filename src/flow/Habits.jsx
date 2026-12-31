import React, { useState } from 'react';
import { DOW, addDays, cell, dayNum, dow, longDay, monthDay, shootIdx, streaks, usualHabits, weekDays, weekScore, weekStart } from './logic.js';
import { useStore } from './store.jsx';
import { Field, Header, Icon, Sheet } from './ui.jsx';

const NEXT = { none: 'done', miss: 'done', done: 'miss' };
const SAY = { done: 'done', miss: 'missed', none: 'not ticked yet', rest: 'shoot day, does not count', off: 'not tracked', future: 'later' };
export default function HabitsPage() {
  const s = useStore(), { today, streak: st, marks } = s;
  const [ws, setWs] = useState(weekStart(today));
  const [edit, setEdit] = useState(false);
  if (!st) return <><Header title="Habits" /><main className="page"><div className="empty"><h2>No habits yet</h2><p>Your Streak history comes in with your backup file in Settings. Or start fresh today.</p><button className="btn gold" onClick={() => s.saveStreak({ habits: usualHabits(today), shootDay: 0, weekShoot: {} })}>Start with my 7 usual habits</button></div></main></>;
  const days = weekDays(ws), score = weekScore(st, marks, ws, today), prev = weekScore(st, marks, addDays(ws, -7), today);
  const rows = st.habits.filter(h => days.some(d => cell(st, marks, h, d, today) !== 'off'));
  const past = Array.from({ length: 6 }, (_, i) => addDays(weekStart(today), -7 * (i + 1))).map(w => [w, weekScore(st, marks, w, today)]).filter(x => x[1].total);
  const tap = (h, d, c) => { const v = NEXT[c]; if (v) s.mark(d, h.id, c === 'done' && d === today ? '' : v); };
  return <>
    <Header title="Habits" sub={`${monthDay(ws)} to ${monthDay(addDays(ws, 6))}`}><button className="head__btn" onClick={() => setEdit(true)}>Edit</button></Header>
    <main className="page">
      <div className="row habbar"><div><p className="score">{score.pct === null ? 'No score yet' : `${score.pct}%`}</p><p className="quiet">{score.total > 0 && `${score.done} of ${score.total} done. `}{prev.total > 0 && `Week before: ${prev.pct}%`}</p>{score.total > 0 && <div className="meter" aria-hidden="true"><i style={{ width: `${score.pct}%` }} /></div>}</div>
        <div className="cal__nav"><button aria-label="Week before" onClick={() => setWs(addDays(ws, -7))}><Icon n="left" /></button><button className="cal__today" disabled={ws === weekStart(today)} onClick={() => setWs(weekStart(today))}>This week</button><button aria-label="Week after" disabled={ws >= weekStart(today)} onClick={() => setWs(addDays(ws, 7))}><Icon n="right" /></button></div></div>
      <div className="hab">
        <div className="hab__days" aria-hidden="true"><span />{days.map(d => <span key={d} className={d === today ? 'is-today' : ''}>{dow(d)}<b>{dayNum(d)}</b></span>)}</div>
        {rows.map(h => { const k = streaks(st, marks, h, today); return <div className="hab__r" key={h.id}><div className="hab__n"><strong>{h.name}</strong><small>{[h.time, k.cur > 0 && `${k.cur} in a row`, k.best > k.cur && `best ${k.best}`].filter(Boolean).join(', ')}</small></div>
          {days.map(d => { const c = cell(st, marks, h, d, today); return <button key={d} className={`c c--${c}`} disabled={!NEXT[c]} aria-label={`${h.name}, ${longDay(d)}: ${SAY[c]}`} onClick={() => tap(h, d, c)}><i>{c === 'done' ? <Icon n="check" size={18} /> : c === 'miss' ? <Icon n="x" size={15} /> : c === 'rest' ? <em>Off</em> : null}</i></button>; })}</div>; })}
      </div>
      <Field label={ws === weekStart(today) ? 'Shoot day this week' : 'Shoot day that week'} hint="Prospecting, Iteration Inc and Showings do not count on this day, unless you change that in Edit."><select value={shootIdx(st, ws)} onChange={e => s.saveStreak({ weekShoot: { [ws]: Number(e.target.value) } })}>{DOW.map((d, i) => <option key={d} value={i}>{longDay(addDays(ws, i))}</option>)}</select></Field>
      {past.length > 0 && <section className="past"><h2>Past weeks</h2><ul className="list">{past.map(([w, x]) => <li key={w}><button onClick={() => { setWs(w); window.scrollTo(0, 0); }}><span>{monthDay(w)} to {monthDay(addDays(w, 6))}</span><span className="meter" aria-hidden="true"><i style={{ width: `${x.pct}%` }} /></span><b>{x.pct}%</b></button></li>)}</ul></section>}
    </main>
    {edit && <EditHabits close={() => setEdit(false)} />}
  </>;
}
function EditHabits({ close }) {
  const s = useStore(), { streak: st, today } = s;
  const start = st.habits.filter(h => !h.archivedOn || h.archivedOn > today);
  const [list, setList] = useState(start), [shoot, setShoot] = useState(st.shootDay || 0);
  const set = (i, k, v) => setList(l => l.map((h, n) => (n === i ? { ...h, [k]: v } : h)));
  const dirty = JSON.stringify(list) !== JSON.stringify(start) || shoot !== (st.shootDay || 0);
  function save() {
    const kept = list.filter(h => h.name.trim()).map(h => ({ ...h, name: h.name.trim(), id: h.id || `h-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` })), ids = new Set(kept.map(h => h.id));
    // A new usual shoot day must not rewrite the scores of past weeks
    const weekShoot = {};
    if (shoot !== (st.shootDay || 0)) for (let w = weekStart(today), i = 0; i < 116; i++) { w = addDays(w, -7); weekShoot[w] = shootIdx(st, w); }
    s.saveStreak({ habits: [...kept, ...st.habits.filter(h => !ids.has(h.id)).map(h => (h.archivedOn && h.archivedOn <= today ? h : { ...h, archivedOn: today }))], shootDay: shoot, weekShoot });
    s.say('Habits saved.'); close();
  }
  return <Sheet title="Edit habits" close={close} dirty={dirty} onSubmit={save} foot={<button className="btn gold wide">Save</button>}>
    <Field label="Usual shoot day" wide><select value={shoot} onChange={e => setShoot(Number(e.target.value))}>{['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d, i) => <option key={d} value={i}>{d}</option>)}</select></Field>
    {list.map((h, i) => <fieldset key={h.id || i} className="hedit field--w"><legend className="sr">Habit {i + 1}</legend><Field label="Habit"><input value={h.name} onChange={e => set(i, 'name', e.target.value)} /></Field><Field label="Time"><input value={h.time} onChange={e => set(i, 'time', e.target.value)} /></Field>
      <label className="check"><input type="checkbox" checked={!!h.skipOnShoot} onChange={e => set(i, 'skipOnShoot', e.target.checked)} /><span>Skip on shoot day</span></label><button type="button" className="textlink red" onClick={() => setList(l => l.filter((_, n) => n !== i))}>Remove</button></fieldset>)}
    <button type="button" className="btn line field--w" onClick={() => setList(l => [...l, { id: '', name: '', time: '', skipOnShoot: false, createdOn: today, archivedOn: '' }])}>Add a habit</button>
    <p className="quiet field--w">Removed habits stop counting from today. Past weeks keep their history.</p>
  </Sheet>;
}
