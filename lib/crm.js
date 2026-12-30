// Puts a website lead straight into InstantFlow, Anirudha's private CRM (Google Firestore).
// Needs FIREBASE_SERVICE_KEY: the whole JSON key file from Firebase, Project settings, Service accounts.
// It is a password for the database. Keep it only in Vercel, never in the code or in a chat.

import { createSign, randomBytes } from 'node:crypto';

const PROJECT = 'instantflow-3f8fe';
const TEST = process.env.FIRESTORE_EMULATOR_HOST;   // only set on a developer's own computer
const ROOT = `projects/${PROJECT}/databases/(default)/documents`;
const API  = `${TEST ? `http://${TEST}` : 'https://firestore.googleapis.com'}/v1/`;
const LEADS = `${ROOT}/crm/main/leads`;
export const crmReady = () => !!(TEST || process.env.FIREBASE_SERVICE_KEY);

const b64 = v => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
let pass = { until: 0 };
function token() {
  if (TEST) return 'owner';
  const now = Math.floor(Date.now() / 1000);
  if (pass.until > now + 60) return pass.text;
  const key = JSON.parse(process.env.FIREBASE_SERVICE_KEY);
  const body = `${b64({ alg: 'RS256', typ: 'JWT', kid: key.private_key_id })}.${b64({ iss: key.client_email, sub: key.client_email, aud: 'https://firestore.googleapis.com/', iat: now, exp: now + 3600 })}`;
  pass = { until: now + 3600, text: `${body}.${createSign('RSA-SHA256').update(body).sign(key.private_key, 'base64url')}` };
  return pass.text;
}
async function call(path, body) {
  const r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`Firestore ${r.status}`);
  return r.json();
}

const enc = v => Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : v && typeof v === 'object' ? { mapValue: { fields: fields(v) } }
  : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { doubleValue: v } : { stringValue: String(v ?? '') };
const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const digits = v => String(v || '').replace(/\D/g, '').slice(-10);

/** The lead he already has with this phone or email. An open one wins over a closed or lost one. */
async function findSame({ phone, email }) {
  const all = [];
  let page = '';
  do {
    const r = await call(`${LEADS}?pageSize=300${['name', 'phone', 'email', 'type', 'stage', 'deletedAt'].map(f => `&mask.fieldPaths=${f}`).join('')}${page && `&pageToken=${encodeURIComponent(page)}`}`);
    for (const d of r.documents || []) all.push({ id: d.name.split('/').pop(), ...Object.fromEntries(Object.entries(d.fields || {}).map(([k, v]) => [k, v.stringValue ?? ''])) });
    page = r.nextPageToken || '';
  } while (page);
  const p = digits(phone), e = String(email || '').toLowerCase(), rank = l => (l.stage === 'closed' ? 2 : l.stage === 'lost' ? 1 : 0);
  return all.filter(l => !l.deletedAt && ((p.length === 10 && digits(l.phone) === p) || (e && l.email.trim().toLowerCase() === e))).sort((a, b) => rank(a) - rank(b))[0];
}

/** "12 King St ($2,450 a month); 9 Bay St ($899,000)" and the MLS numbers, as a list */
export function homesFrom(lead) {
  const names = String(lead.address || '').split('; ').filter(Boolean);
  return String(lead.mls || '').split(', ').filter(Boolean).map((key, i) => ({ key, text: names[i] || key }));
}
/** Rent or buy, read from the prices. Mixed lists stay open for him to choose. */
export function typeFrom(homes) {
  const kinds = new Set(homes.map(h => Number(h.text.match(/\$([\d,]+)/)?.[1].replace(/,/g, ''))).filter(Boolean).map(n => (n < 25000 ? 'lease' : 'buy')));
  return kinds.size === 1 ? [...kinds][0] : '';
}

export async function saveToCrm(lead) {
  const at = new Date().toISOString(), homes = homesFrom(lead), type = typeFrom(homes);
  const said = [lead.source || 'Propedia', lead.contact && `Reply by ${lead.contact}`, lead.when && `Best times: ${lead.when}`, lead.note && `“${lead.note}”`].filter(Boolean).join('. ');
  const ask = { asked: at, askedText: said, replyBy: lead.contact || '', ...(lead.link ? { homesLink: lead.link } : {}), updatedAt: at };
  // Proof of consent for marketing emails: when and where. A later form without the tick never removes it.
  if (lead.consent === true) Object.assign(ask, { emailOk: true, emailOkAt: at, emailOkHow: `propedia.ca: ${lead.source || 'form'}` });
  let same;
  try { same = await findSame(lead); } catch (e) { console.error('[crm] duplicate check failed:', e.message); }

  const old = same && same.stage !== 'closed' ? same : null;
  const id = old ? old.id : `${Date.now()}-${randomBytes(4).toString('hex')}`;
  const doc = old
    ? { ...ask, ...(old.stage === 'lost' ? { stage: 'new' } : {}), ...(!old.phone && lead.phone ? { phone: lead.phone } : {}), ...(!old.email ? { email: lead.email } : {}), ...(!old.type && type ? { type } : {}) }
    : { name: lead.name || lead.email, phone: lead.phone || '', email: lead.email, type, stage: 'new', source: 'Propedia', createdAt: at, ...ask };
  const add = (fieldPath, values) => ({ fieldPath, appendMissingElements: { values: values.map(enc) } });
  await call(`${ROOT}:commit`, { writes: [{
    update: { name: `${LEADS}/${id}`, fields: fields(doc) }, updateMask: { fieldPaths: Object.keys(doc) },
    updateTransforms: [add('log', [{ at, text: said }, ...(same && !old ? [{ at, text: `Past client: ${same.name} has a closed deal with you` }] : [])]), ...(homes.length ? [add('homes', homes)] : [])],
  }] });
  return true;
}
