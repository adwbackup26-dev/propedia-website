// Email alerts for the curated lists at propedia.ca/finds.
//   1. A visitor asks for a list (ask). Nothing is saved to the alerts until they tap Yes in the email we send (confirm).
//   2. Every morning api/alerts.js runs sendAlerts: it finds the homes that joined each list and emails them.
//   3. Every email has a link to stop one list or all of them (stop).
// Kept in InstantFlow's private database: alertasks (waiting for a Yes), alerts (one per person),
// alertlists (the homes each list had last time) and alertruns (the new homes found on each day).

import { createHash, randomBytes } from 'node:crypto';
import { TEST, drop, getAll, getOne, save } from './firestore.js';
import { findBySlug, searchFor } from './finds.js';
import { filterFor } from './filter.js';
import { isEmail, saveLead, text } from './leads.js';
import { getPhotos, odata } from './trreb.js';
import { OWNER } from '../src/flow/logic.js';
import { FROM, LEGAL, REPLY_TO, WHO, esc, firstName } from '../src/flow/emails.js';

const API = (TEST && process.env.RESEND_TEST) || 'https://api.resend.com';
const SITE = 'https://propedia.ca';
const A_DAY = 80;        // alert emails in one day. The free email plan allows 100 a day, and other emails need some of those.
const ASKS_A_DAY = 40;   // confirmation emails in one day, so nobody can use the form to flood people
const IN_ONE = 10;       // homes from one list in one email. The rest are one tap away.
const KEEP = 7;          // days that a missed email can still catch up
const day = (at = Date.now()) => new Date(at).toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
const longDate = at => new Date(at).toLocaleDateString('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: 'long', day: 'numeric' });
const low = e => String(e || '').trim().toLowerCase();
export const idFor = email => createHash('sha256').update(low(email)).digest('hex');
const newKey = () => randomBytes(16).toString('hex');
export const isAlertKey = k => /^[a-f0-9]{32}$/.test(k || '');
const money = n => `$${Math.round(n).toLocaleString('en-CA')}`;

/** 'john-fraser.lease' ↔ the list and whether it is for lease */
export function listFor(id) {
  const [slug, kind, extra] = String(id || '').split('.'), find = findBySlug(slug);
  if (!find || extra !== undefined || !(kind === 'sale' || (kind === 'lease' && find.school))) return null;
  const lease = kind === 'lease';
  return { id: `${slug}.${kind}`, find, lease, name: find.school ? `${find.title}, for ${kind}` : find.title, link: `${SITE}/finds/${slug}${lease ? '?for=lease' : ''}`, search: searchFor(find, lease ? 'For Lease' : 'For Sale') };
}

async function post(mail, key) {
  const r = await fetch(`${API}/emails`, { method: 'POST', signal: AbortSignal.timeout(12000), body: JSON.stringify({ from: `${FROM.name} <${FROM.email}>`, reply_to: REPLY_TO, ...mail }),
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'User-Agent': 'propedia-alerts/1.0', 'Idempotency-Key': key } });
  const d = await r.json().catch(() => ({}));
  if (r.status === 409 && d.name === 'invalid_idempotent_request') return { ok: true };   // the same email was accepted a moment ago
  if (!r.ok) console.error('[alerts] Resend', r.status, d.name);
  return { ok: r.ok, status: r.status };
}

/* ── The emails ── */
const P = 'margin:0 0 16px', LINK = 'color:#0F4C5C;font-weight:600';
const button = (href, words) => `<a href="${esc(href)}" style="display:inline-block;background:#D9B25F;color:#14213D;font-weight:700;text-decoration:none;padding:13px 22px;border-radius:10px">${esc(words)}</a>`;
const page = (body, foot) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#fff"><div style="background:#0F4C5C;padding:16px 20px"><div style="max-width:580px;margin:0 auto;font:700 24px Georgia,serif;color:#fff">Propedia</div></div><div style="max-width:580px;margin:0 auto;padding:24px 20px;font:16px/1.55 Arial,Helvetica,sans-serif;color:#14213D">${body}<div style="border-top:2px solid #D9B25F;margin-top:28px;padding-top:14px;font-size:13px;line-height:1.55;color:#4A5368"><p style="margin:0 0 12px">${WHO.map(esc).join('<br>')}</p><p style="margin:0">${foot}</p></div></div></body></html>`;

export function confirmEmail({ name, list, key }) {
  const link = `${SITE}/alerts/confirm/${key}`, hi = `Hi ${firstName(name)},`;
  return { subject: 'Tap to start your home alerts',
    html: page(`<p style="${P}">${esc(hi)}</p><p style="${P}">You asked for an email when new homes join this list:</p><p style="margin:0 0 20px;font:700 22px/1.25 Georgia,serif">${esc(list.name)}</p><p style="margin:0 0 20px">${button(link, 'Yes, email me new homes')}</p><p style="margin:0">If this was not you, ignore this email and nothing will be sent. The button works for 7 days.</p>`, LEGAL),
    text: `${hi}\n\nYou asked for an email when new homes join this list:\n${list.name}\n\nTap to say yes: ${link}\n\nIf this was not you, ignore this email and nothing will be sent. The link works for 7 days.\n\n--\n${WHO.join('\n')}\n${LEGAL}` };
}

const facts = h => [h.beds && `${h.beds} bed`, h.baths && `${h.baths} bath`, h.type, h.size && `${h.size} sq ft`].filter(Boolean).join(', ');
const price = h => `${money(h.price)}${h.lease ? ' a month' : ''}`;
/** parts: [{ list, homes, total }] */
export function alertEmail({ parts, key, since }) {
  const total = parts.reduce((n, p) => n + p.total, 0), stop = `${SITE}/alerts/stop/${key}`;
  const homes = n => `${n} new home${n === 1 ? '' : 's'}`;
  const card = h => `<tr><td style="padding:0 0 22px"><a href="${SITE}/listing/${esc(h.key)}" style="color:#14213D;text-decoration:none">${h.photo ? `<img src="${esc(h.photo)}" alt="${esc(h.address)}" width="540" style="display:block;width:100%;height:auto;border-radius:10px;margin:0 0 10px">` : ''}<span style="display:block;font:700 24px/1.2 Georgia,serif">${esc(price(h))}</span><span style="display:block;font-size:15px;line-height:1.5">${esc(h.address)}<br>${esc(facts(h))}${facts(h) && '<br>'}${esc(h.office)}</span></a></td></tr>`;
  const note = 'Listing data from TRREB through PropTx. Deemed reliable but not guaranteed accurate by PropTx. For consumers with a bona fide interest in the purchase, sale or lease of real estate only.';
  return { stop,
    subject: parts.length === 1 ? `${homes(total)}: ${parts[0].list.name}` : `${homes(total)} on your lists`,
    html: page(parts.map(p => `<h1 style="font:700 24px/1.25 Georgia,serif;margin:0 0 4px">${esc(p.list.name)}</h1><p style="margin:0 0 18px;color:#4A5368">${homes(p.total)} since your last email</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${p.homes.map(card).join('')}</table><p style="margin:0 0 34px">${button(p.list.link, 'See the whole list')}</p>`).join('')
      + `<p style="margin:0">Want to see one? Just reply to this email, or call or text me at 647-803-5288.</p>`,
      `You are getting this because you asked for these alerts on ${esc(longDate(since))}. <a href="${esc(stop)}" style="${LINK}">Stop or change alerts</a><br>${esc(note)}<br>${LEGAL}`),
    text: `${parts.map(p => `${p.list.name}\n${homes(p.total)} since your last email\n\n${p.homes.map(h => `${price(h)}\n${h.address}\n${facts(h)}\n${h.office}\n${SITE}/listing/${h.key}`).join('\n\n')}\n\nSee the whole list: ${p.list.link}`).join('\n\n----\n\n')}\n\nWant to see one? Just reply to this email, or call or text me at 647-803-5288.\n\n--\n${WHO.join('\n')}\n\nYou asked for these alerts on ${longDate(since)}.\nStop or change alerts: ${stop}\n${note}\n${LEGAL}` };
}

/* ── Asking, saying yes, stopping ── */
export async function ask(body) {
  const no = (error, status = 400) => ({ status, body: { error } });
  const b = body || {}, email = low(text(b.email, 200)), list = listFor(b.list);
  if (b.check) return no('We could not send this. Please text Anirudha at 647-803-5288.');   // hidden box, only robots fill it
  if (!list) return no('Please open the list again and try once more.');
  if (!isEmail(email)) return no('Please enter a valid email address.');
  if (!process.env.RESEND_API_KEY) return no('Alerts are not available right now. Please try again later.', 503);
  const asks = await getAll('alertasks', ['email', 'list', 'at']), hour = Date.now() - 36e5, today = day();
  const mine = asks.filter(a => a.email === email);
  // The same answer as a new request, so the form never tells a stranger who is on a list
  if (mine.some(a => a.list === list.id && Date.parse(a.at) > hour)) return { status: 200, body: { sent: true } };
  if (mine.filter(a => day(a.at) === today).length >= 5 || asks.filter(a => day(a.at) === today).length >= ASKS_A_DAY) return no('We cannot take more requests today. Please try again tomorrow, or text Anirudha at 647-803-5288.', 429);
  const key = newKey(), name = text(b.name, 60).replace(/[\r\n<>]/g, ' ');
  await save('alertasks', key, { email, name, list: list.id, at: new Date().toISOString(), used: false });
  const r = await post({ to: [email], ...confirmEmail({ name, list, key }) }, `ask-${key}`);
  if (r.ok) return { status: 200, body: { sent: true } };
  await save('alertasks', key, { at: '2000-01-01T00:00:00.000Z' }, { when: 'exists' });   // it did not go out, so they can try again
  return no('We could not send the email. Please check the address and try again.', 502);
}

/** What the page behind the button in the email shows. GET only looks: mail scanners open links by themselves. */
export async function readAsk(key) {
  const a = isAlertKey(key) ? await getOne('alertasks', key) : null, list = a && listFor(a.list);
  return list && (a.used || Date.now() - Date.parse(a.at) < 7 * 864e5) ? { ...a, listInfo: list } : null;
}
export async function confirm(key) {
  const a = await readAsk(key);
  if (!a) return null;
  if (a.used) return a;
  const id = idFor(a.email), at = new Date().toISOString(), old = await getOne('alerts', id);
  const lists = [...new Set([...(old?.off ? [] : old?.lists || []), a.list])];
  // through: the last morning they were emailed. New people start with tomorrow's homes.
  await save('alerts', id, { email: a.email, name: a.name || old?.name || '', lists, off: false, key: old?.key || newKey(), since: old && !old.off ? old.since : at, through: old && !old.off ? old.through : day() });
  await save('alertasks', key, { used: true }, { when: 'exists' });
  await remember(a.listInfo).catch(e => console.error('[alerts] could not note the list:', e.message));
  await saveLead({ name: a.name, email: a.email, type: a.listInfo.lease ? 'lease' : 'buy', source: `Email alert: ${a.listInfo.name}`, address: '', mls: '', consent: false }, 'alerts').catch(e => console.error('[alerts] lead not saved:', e.message));
  return a;
}
export async function readAlerts(key) {
  if (!isAlertKey(key)) return null;
  const a = (await getAll('alerts', ['key', 'lists', 'off'])).find(x => x.key === key);
  return a && { ...a, infos: (a.lists || []).map(listFor).filter(Boolean) };
}
/** list: one list's name, or empty for all of them */
export async function stop(key, list) {
  const a = await readAlerts(key);
  if (!a) return null;
  const lists = list ? (a.lists || []).filter(l => l !== list) : [];
  await save('alerts', a.id, { lists, off: !lists.length }, { when: 'exists' });
  return { ...a, lists, infos: lists.map(listFor).filter(Boolean) };
}
/** Someone who unsubscribes from Anirudha's other emails gets no alerts either */
export async function stopFor(email) { await save('alerts', idFor(email), { lists: [], off: true }, { when: 'exists' }).catch(() => {}); }

/* ── Every morning ── */
async function keysNow(list) {
  const keys = [];
  for (let from = 0; from < 2000; from += 500) {
    const d = await odata('Property', [['$filter', filterFor(list.search)], ['$orderby', 'ListingKey'], ['$top', 500], ['$skip', from], ['$select', 'ListingKey']]);
    keys.push(...(d.value || []).map(l => l.ListingKey));
    if ((d.value || []).length < 500) break;
  }
  return keys;
}
/** The homes on a list before its first email, so old homes are never sent as new. Skipped while the list is already followed every day. */
async function remember(list) {
  const before = await getOne('alertlists', list.id);
  if (before && before.day >= day(Date.now() - 2 * 864e5)) return;
  await save('alertlists', list.id, { day: day(Date.now() - 864e5), seen: await keysNow(list) });
}
const FIELDS = 'ListingKey,StandardStatus,TransactionType,ListPrice,UnparsedAddress,BedroomsTotal,BedroomsAboveGrade,BedroomsBelowGrade,BathroomsTotalInteger,PropertySubType,LivingAreaRange,ListOfficeName,InternetEntireListingDisplayYN,OriginalEntryTimestamp';
async function details(keys) {
  const out = {};
  for (let i = 0; i < keys.length; i += 25) {
    const d = await odata('Property', [['$filter', `(${keys.slice(i, i + 25).map(k => `ListingKey eq '${k}'`).join(' or ')}) and StandardStatus eq 'Active' and InternetEntireListingDisplayYN eq true`], ['$top', 25], ['$select', FIELDS]]);
    for (const l of d.value || []) out[l.ListingKey] = {
      key: l.ListingKey, price: l.ListPrice, lease: l.TransactionType === 'For Lease', address: l.UnparsedAddress || '', baths: l.BathroomsTotalInteger, size: l.LivingAreaRange,
      beds: l.BedroomsAboveGrade > 0 && l.BedroomsBelowGrade > 0 ? `${l.BedroomsAboveGrade}+${l.BedroomsBelowGrade}` : l.BedroomsTotal, type: (l.PropertySubType || '').trim().replace('Att/Row/Townhouse', 'Townhouse'), office: l.ListOfficeName || '', at: l.OriginalEntryTimestamp || '',
    };
  }
  return out;
}

/** Safe to run twice: each person is marked with the day they were emailed, and the email service refuses repeats. */
export async function sendAlerts(now = Date.now()) {
  if (!process.env.RESEND_API_KEY) throw new Error('RESEND_API_KEY is not set');
  const today = day(now), people = (await getAll('alerts')).filter(p => !p.off && p.lists?.length);
  const report = { today, people: people.length, sent: 0, quiet: 0, failed: 0, left: 0, lists: 0 };
  const wanted = [...new Set(people.flatMap(p => p.lists))].map(listFor).filter(Boolean);

  // 1. Which homes are new on each list? The first time we see a list, we only remember what is on it.
  for (const list of wanted) {
    try {
      const before = await getOne('alertlists', list.id);
      if (before?.day === today) continue;
      const followed = before && before.day >= day(now - KEEP * 864e5);   // nobody followed it for a while: start again
      const seen = new Set(before?.seen || []), keys = await keysNow(list);
      if (!keys.length && seen.size > 5) { console.error('[alerts] empty answer for', list.id); continue; }   // more likely a fault than every home gone
      const fresh = followed ? keys.filter(k => !seen.has(k)) : [];
      await save('alertruns', `${today}.${list.id}`, { day: today, list: list.id, keys: fresh });   // first, so a stop here only repeats, never loses
      await save('alertlists', list.id, { day: today, seen: [...new Set([...keys, ...seen])].slice(0, 3000) });
      report.lists += 1;
    } catch (e) { console.error('[alerts] list failed', list.id, e.message); }
  }

  // 2. One email per person, with everything new since their last one
  const oldest = day(now - KEEP * 864e5), runs = (await getAll('alertruns')).filter(r => r.day >= oldest && r.keys?.length);
  const home = await details([...new Set(runs.flatMap(r => r.keys))]), photos = {};
  const photo = async k => { photos[k] ??= await getPhotos(k).then(p => p[0]?.thumb || '').catch(() => ''); return photos[k]; };
  for (const p of people.filter(x => x.through < today).sort((a, b) => a.through.localeCompare(b.through))) {
    const parts = [], told = new Set();
    for (const list of p.lists.map(listFor).filter(Boolean)) {
      const keys = [...new Set(runs.filter(r => r.list === list.id && r.day > p.through).flatMap(r => r.keys))].filter(k => home[k] && !told.has(k));   // a home on two lists is shown once
      keys.forEach(k => told.add(k));
      if (keys.length) parts.push({ list, total: keys.length, homes: keys.map(k => home[k]).sort((a, b) => b.at.localeCompare(a.at)).slice(0, IN_ONE) });
    }
    if (!parts.length) { await save('alerts', p.id, { through: today }, { when: 'exists' }); report.quiet += 1; continue; }
    if (report.sent >= A_DAY) { report.left += 1; continue; }   // first in line tomorrow
    for (const h of parts.flatMap(x => x.homes)) h.photo = await photo(h.key);
    const { stop: link, ...mail } = alertEmail({ parts, key: p.key, since: p.since });
    const r = await post({ to: [p.email], ...mail, headers: { 'List-Unsubscribe': `<${link}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }, `alert-${today}-${p.id.slice(0, 40)}`);
    if (r.ok) { await save('alerts', p.id, { through: today, last: new Date(now).toISOString() }, { when: 'exists' }); report.sent += 1; }
    else { report.failed += 1; if (r.status === 429 || r.status === 401 || r.status === 403) break; }   // the limit is reached or the key is wrong: more tries cannot help
    await new Promise(ok => setTimeout(ok, TEST ? 0 : 600));   // the email service allows 2 a second
  }
  // 3. Old notes are cleared away
  const old = at => !(Date.parse(at) > now - (KEEP + 1) * 864e5);
  for (const a of await getAll('alertasks', ['at'])) if (old(a.at)) await drop('alertasks', a.id).catch(() => {});
  for (const r of await getAll('alertruns', ['day'])) if (r.day < oldest) await drop('alertruns', r.id).catch(() => {});
  // The owner hears about it only when something needs him
  if (report.failed || report.left) await post({ to: [OWNER], subject: 'Propedia alerts: some emails did not go out', text: `Today ${report.sent} alert emails were sent, ${report.failed} failed and ${report.left} are waiting for tomorrow. If this keeps happening, the free email plan (100 a day) may be too small.` }, `alerts-owner-${today}`).catch(() => {});
  return report;
}

/* ── The small pages behind the links in the emails ── */
export function alertPage(state, { list, infos = [], done } = {}) {
  const T = { ask: ['Start these alerts?', 'We email you in the morning, only on days when new homes join this list.'], yes: ['Your alerts are on', 'The first email comes the next morning that new homes join this list. Check your spam folder if you do not see it.'],
    old: ['This link has expired', 'Please open the list again and ask for a new email.'], change: ['Your home alerts', infos.length ? 'Tap a list to stop it.' : 'You have no alerts on now.'], off: ['Your alerts are off', 'You will not get any more home alerts from us.'], bad: ['This link does not work', 'Please reply to the email or text 647-803-5288, and we will stop the emails for you.'] }[state];
  const form = (words, name, value, quiet) => `<form method="post">${name ? `<input type="hidden" name="${name}" value="${esc(value)}">` : ''}<button${quiet ? ' class="q"' : ''}>${esc(words)}</button></form>`;
  const body = state === 'ask' ? `<h2>${esc(list.name)}</h2>${form('Yes, email me new homes', 'yes', '1')}` : state === 'yes' ? `<h2>${esc(list.name)}</h2><a class="b" href="${esc(list.link)}">See the list now</a>`
    : state === 'change' ? `${done ? '<p role="status"><b>That list is stopped.</b></p>' : ''}${infos.map(l => form(`Stop: ${l.name}`, 'list', l.id, true)).join('')}${infos.length ? form(infos.length > 1 ? 'Stop all alerts' : 'Stop my alerts', 'list', 'all') : ''}` : state === 'bad' ? '' : `<a class="b" href="${SITE}/finds">See all finds</a>`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="color-scheme" content="only light"><title>${T[0]} | Propedia</title><link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;700&display=swap" rel="stylesheet"><style>body{margin:0;font:17px/1.55 Figtree,Arial,sans-serif;color:#14213D;background:#fff}header{background:#0F4C5C;color:#fff;font:700 26px Georgia,serif;padding:18px 24px}main{max-width:520px;margin:0 auto;padding:40px 24px}h1{font:700 32px/1.15 Georgia,serif;margin:0 0 12px}h2{font:700 22px/1.3 Georgia,serif;margin:0 0 22px;padding:16px 18px;background:#F7F1E6;border-radius:12px}p{margin:0 0 22px}form{margin:0 0 12px}button,.b{display:inline-flex;align-items:center;min-height:50px;padding:8px 24px;border:0;border-radius:10px;background:#D9B25F;color:#14213D;font:700 16px/1.35 Arial,sans-serif;text-align:left;text-decoration:none;cursor:pointer;box-sizing:border-box}.q{width:100%;background:#fff;border:1.5px solid #0F4C5C;color:#0F4C5C}button:focus-visible,.b:focus-visible{outline:3px solid #0F4C5C;outline-offset:3px}</style></head><body><header>Propedia</header><main><h1>${T[0]}</h1><p>${T[1]}</p>${body}</main></body></html>`;
}
