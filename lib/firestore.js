// The website's own access to InstantFlow's database (Google Firestore), without any extra package.
// Needs FIREBASE_SERVICE_KEY: the whole JSON key file from Firebase, Project settings, Service accounts.
// It is a password for the database. Keep it only in Vercel, never in the code or in a chat.

import { createSign, hkdfSync } from 'node:crypto';

export const PROJECT = 'instantflow-3f8fe';
export const TEST = process.env.FIRESTORE_EMULATOR_HOST;   // only set on a developer's own computer
const ROOT = `projects/${PROJECT}/databases/(default)/documents`;
const API  = `${TEST ? `http://${TEST}` : 'https://firestore.googleapis.com'}/v1/`;
const path = (col, id) => `${ROOT}/crm/main/${col}/${id}`;
export const ready = () => !!(TEST || process.env.FIREBASE_SERVICE_KEY);

const b64 = v => Buffer.from(JSON.stringify(v)).toString('base64url');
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
/** A private signing key made from the database key, so there is no second password to look after */
export const secretFor = use => Buffer.from(hkdfSync('sha256', TEST ? 'test-only' : JSON.parse(process.env.FIREBASE_SERVICE_KEY).private_key, 'instantflow', use, 32));

async function call(url, body) {
  const r = await fetch(API + url, { method: body ? 'POST' : 'GET', headers: { Authorization: `Bearer ${token()}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(8000) });
  if (r.status === 404 && !body) return null;
  if (!r.ok) throw Object.assign(new Error(`Firestore ${r.status}`), { status: r.status });
  return r.json();
}

export const enc = v => Array.isArray(v) ? { arrayValue: { values: v.map(enc) } } : v && typeof v === 'object' ? { mapValue: { fields: fields(v) } }
  : typeof v === 'boolean' ? { booleanValue: v } : typeof v === 'number' ? { doubleValue: v } : { stringValue: String(v ?? '') };
export const fields = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const dec = v => 'arrayValue' in v ? (v.arrayValue.values || []).map(dec) : 'mapValue' in v ? plain(v.mapValue.fields) : 'integerValue' in v ? Number(v.integerValue) : 'nullValue' in v ? null : Object.values(v)[0];
const plain = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, dec(v)]));
const row = d => ({ ...plain(d.fields), id: d.name.split('/').pop() });

export async function getOne(col, id) {
  const d = await call(path(col, encodeURIComponent(id)));
  return d && { ...row(d), _version: d.updateTime };
}
export async function getAll(col, only) {
  const all = [];
  let page = '';
  do {
    const r = await call(`${ROOT}/crm/main/${col}?pageSize=300${(only || []).map(f => `&mask.fieldPaths=${f}`).join('')}${page && `&pageToken=${encodeURIComponent(page)}`}`);
    all.push(...(r.documents || []).map(row));
    page = r.nextPageToken || '';
  } while (page);
  return all;
}
/** Changes only the fields given. add: { log: [...] } puts items at the end of a list. when: 'new', 'exists' or a version. */
export async function save(col, id, doc, { add = {}, when } = {}) {
  // Names such as h-wake or 2026-12-30 need quotes in a field path
  const q = k => (/^[A-Za-z_]\w*$/.test(k) ? k : `\`${k.replace(/[`\\]/g, '\\$&')}\``);
  const lists = Object.entries(add).filter(([, v]) => v.length).map(([k, v]) => ({ fieldPath: q(k), appendMissingElements: { values: v.map(enc) } }));
  const guard = when === 'new' ? { exists: false } : when === 'exists' ? { exists: true } : when ? { updateTime: when } : null;
  await call(`${ROOT}:commit`, { writes: [{ update: { name: path(col, id), fields: fields(doc) }, updateMask: { fieldPaths: Object.keys(doc).map(q) },
    ...(lists.length ? { updateTransforms: lists } : {}), ...(guard ? { currentDocument: guard } : {}) }] });
}
export async function drop(col, id) { await call(`${ROOT}:commit`, { writes: [{ delete: path(col, id) }] }); }
