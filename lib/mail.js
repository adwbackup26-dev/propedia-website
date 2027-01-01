// Sends one email from an InstantFlow plan, after Anirudha taps Send, and handles Unsubscribe.
// Needs RESEND_API_KEY (from resend.com, keep only in Vercel). The app decides nothing: every rule is checked again here.

import { createHash, randomBytes } from 'node:crypto';
import { OWNER } from '../src/flow/logic.js';
import { FROM, PLANS, REPLY_TO, canGet, emailOf, fill, nextStep, running, toEmail } from '../src/flow/emails.js';
import { TEST, getAll, getOne, save } from './firestore.js';
import { stopFor } from './alerts.js';
import { BASE, whoSignedIn } from './oauth.js';

const API = (TEST && process.env.RESEND_TEST) || 'https://api.resend.com';
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
const longDate = at => new Date(at).toLocaleDateString('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: 'long', day: 'numeric' });
const low = e => String(e || '').trim().toLowerCase();
const hash = email => createHash('sha256').update(low(email)).digest('hex');
const no = (error, status = 400, more) => ({ status, body: { error, ...more } });

async function post(mail, key) {
  const r = await fetch(`${API}/emails`, { method: 'POST', signal: AbortSignal.timeout(12000), body: JSON.stringify(mail),
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'User-Agent': 'propedia-instantflow/1.0', 'Idempotency-Key': key } });
  const d = await r.json().catch(() => ({}));
  // The same email was already accepted a moment ago (a retry, or his wording changed after a lost answer)
  if (r.status === 409 && d.name === 'invalid_idempotent_request') return { ok: true };
  if (!r.ok) console.error('[mail] Resend', r.status, d.name);
  return { ok: r.ok, status: r.status, name: d.name };
}
const trouble = r => no(r.status === 401 || r.status === 403 ? 'The email service refused. Check that propedia.ca is verified in Resend and the key is right.' : r.status === 429 ? 'Today’s email limit is reached. Try again tomorrow.' : 'The email was not sent. Please try again in a minute.', 502);
const words = (v, max) => (typeof v === 'string' && v.trim() ? v.replace(/\r/g, '').trim().slice(0, max) : '');

export async function send(b) {
  if ((await whoSignedIn(b?.idToken)) !== OWNER) return no('Please sign in again.', 403);
  if (!process.env.RESEND_API_KEY) return no('Email sending is not set up yet. It needs the Resend key first.', 503);
  const saved = await getOne('meta', 'emails'), from = `${FROM.name} <${FROM.email}>`;

  if (b.test) {
    if (!Object.hasOwn(PLANS, b.key) || !PLANS[b.key].emails[b.step]) return no('That email does not exist.');
    const e = emailOf(saved, b.key, b.step), out = toEmail(fill(e.body, { name: 'Anirudha' }), { on: longDate(Date.now()), stop: `${BASE}/unsubscribe/test` });
    const r = await post({ from, to: [OWNER], reply_to: REPLY_TO, subject: `[Test] ${fill(e.subject, { name: 'Anirudha' })}`, ...out }, randomBytes(12).toString('hex'));
    return r.ok ? { status: 200, body: { sent: true } } : trouble(r);
  }

  const l = typeof b.leadId === 'string' && b.leadId && !b.leadId.includes('/') ? await getOne('leads', b.leadId) : null;
  if (!l || !running(l)) return no('This person is not in an email plan anymore.', 409);
  if (l.plan.step !== b.step) return no('This email was already handled.', 409);
  if (!canGet(l)) return no('This person has not agreed to emails, or the deal is closed or lost.', 409);
  if (!saved?.[l.plan.key]?.approvedAt) return no('Please read and approve this plan’s emails first.', 409);
  if (l.plan.next > today()) return no('This email is not due yet.', 409);
  const off = await getOne('unsubscribed', hash(l.email));
  if (off && !(l.emailOkAt > off.at)) {
    await save('leads', l.id, { emailOk: false, plan: { ...l.plan, ended: 'Unsubscribed' } }, { when: 'exists' });
    return no('This email address has unsubscribed. The plan is stopped.', 409);
  }
  const e = emailOf(saved, l.plan.key, l.plan.step), subject = (words(b.subject, 150) || fill(e.subject, l)).replace(/\s+/g, ' '), text = words(b.body, 10000) || fill(e.body, l);
  // One private unsubscribe address per person. It keeps working even if the lead is deleted later.
  const key = l.mailKey || randomBytes(16).toString('hex');
  await save('mailkeys', key, { lead: l.id, email: low(l.email) });
  if (!l.mailKey) await save('leads', l.id, { mailKey: key }, { when: 'exists' });
  const stop = `${BASE}/unsubscribe/${key}`;
  const r = await post({ from, to: [low(l.email)], reply_to: REPLY_TO, subject, ...toEmail(text, { on: longDate(l.emailOkAt), stop }), headers: { 'List-Unsubscribe': `<${stop}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }, `${l.id}-${l.plan.key}-${l.plan.run}-${l.plan.step}`);
  if (!r.ok) return trouble(r);
  const at = new Date().toISOString(), plan = nextStep(l.plan, today());
  await save('leads', l.id, { plan, updatedAt: at }, { add: { log: [{ at, text: `Email ${l.plan.step + 1} of ${PLANS[l.plan.key].emails.length} sent: ${subject}` }] }, when: 'exists' });
  return { status: 200, body: { sent: true } };
}

export async function unsubscribe(key) {
  const k = /^[a-f0-9]{32}$/.test(key || '') ? await getOne('mailkeys', key) : null;
  if (!k) return false;
  const at = new Date().toISOString();
  await save('unsubscribed', hash(k.email), { at });   // first, so nothing more can be sent even if the next part fails
  await stopFor(k.email);
  for (const l of await getAll('leads', ['email', 'emailOk', 'plan'])) {
    if (low(l.email) !== k.email && l.id !== k.lead) continue;
    if (l.emailOk || l.plan) await save('leads', l.id, { emailOk: false, emailOffAt: at, ...(l.plan ? { plan: { ...l.plan, ended: 'Unsubscribed' } } : {}) }, { add: { log: [{ at, text: 'Unsubscribed from emails' }] }, when: 'exists' });
  }
  return true;
}
export function unsubscribePage(state) {
  const [title, text] = { ask: ['Stop these emails?', 'You will not get any more emails like this from Anirudha.'], done: ['You are unsubscribed', 'You will not get any more emails like this. You can still call or text Anirudha at 647-803-5288.'],
    test: ['This is a test', 'In a real email, this page lets the person unsubscribe.'], bad: ['This link does not work', 'Please reply to the email or text 647-803-5288, and we will take you off the list.'] }[state];
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="color-scheme" content="only light"><title>${title} | Propedia</title><link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;600;700&display=swap" rel="stylesheet"><style>body{margin:0;font:17px/1.55 Figtree,Arial,sans-serif;color:#14213D;background:#fff}header{background:#0F4C5C;color:#fff;font:700 26px Georgia,serif;padding:18px 24px}main{max-width:480px;margin:0 auto;padding:40px 24px}h1{font:700 30px/1.2 Georgia,serif;margin:0 0 12px}p{margin:0 0 24px}button{min-height:50px;padding:0 26px;border:0;border-radius:10px;background:#D9B25F;color:#14213D;font:700 16px Arial,sans-serif;cursor:pointer}button:focus-visible{outline:3px solid #0F4C5C;outline-offset:3px}</style></head><body><header>Propedia</header><main><h1>${title}</h1><p>${text}</p>${state === 'ask' ? '<form method="post"><button>Unsubscribe</button></form>' : ''}</main></body></html>`;
}
