// Lets Anirudha's own Claude (and Claude Duet) connect to InstantFlow, and nobody else.
// Claude sends him to propedia.ca/instantflow/connect. He signs in with Google and taps Allow. Only then does
// Claude get a pass, which lasts an hour and renews itself. Each connection is a record in the database, so
// "Disconnect" in InstantFlow's Settings stops it at once.

import { createHash, createHmac, createVerify, randomBytes, timingSafeEqual } from 'node:crypto';
import { OWNER } from '../src/flow/logic.js';
import { PROJECT, TEST, getOne, save, secretFor } from './firestore.js';

export const BASE = (TEST && process.env.FLOW_BASE) || 'https://propedia.ca';
export const MCP_URL = `${BASE}/instantflow/mcp`;
const CLIENT = 'claude-for-instantflow';
const BACK = ['https://claude.ai/api/mcp/auth_callback', 'https://claude.com/api/mcp/auth_callback'];   // Claude's own addresses only
const HOUR = 3600, HALF_YEAR = 180 * 24 * HOUR;
const now = () => Math.floor(Date.now() / 1000);

export const resourceInfo = () => ({ resource: MCP_URL, authorization_servers: [BASE], bearer_methods_supported: ['header'], scopes_supported: ['instantflow'], resource_name: 'InstantFlow' });
export const serverInfo = () => ({
  issuer: BASE, authorization_endpoint: `${BASE}/instantflow/connect`, token_endpoint: `${BASE}/instantflow/oauth/token`, registration_endpoint: `${BASE}/instantflow/oauth/register`,
  response_types_supported: ['code'], grant_types_supported: ['authorization_code', 'refresh_token'], code_challenge_methods_supported: ['S256'], token_endpoint_auth_methods_supported: ['none'], scopes_supported: ['instantflow', 'offline_access'],
});

/* Passes are signed text, so a changed or made-up one is refused */
const sign = body => createHmac('sha256', secretFor('claude-connection')).update(body).digest('base64url');
const make = (kind, life, o) => { const body = Buffer.from(JSON.stringify({ ...o, kind, exp: now() + life })).toString('base64url'); return `${body}.${sign(body)}`; };
function open(kind, text) {
  const [body, mark, more] = String(text || '').split('.');
  if (!body || !mark || more !== undefined) return null;
  const a = Buffer.from(mark), b = Buffer.from(sign(body));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const o = JSON.parse(Buffer.from(body, 'base64url'));
  return o.kind === kind && o.exp > now() ? o : null;
}
const fail = (error, error_description, status = 400) => ({ status, body: { error, error_description } });

export function register(b) {
  const uris = Array.isArray(b?.redirect_uris) ? b.redirect_uris : [];
  if (!uris.length || !uris.every(u => BACK.includes(u))) return fail('invalid_redirect_uri', 'Only Claude can connect to InstantFlow.');
  return { status: 201, body: { client_id: CLIENT, client_id_issued_at: now(), client_name: 'Claude', redirect_uris: uris, grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none' } };
}

/* Google's proof of who signed in on our page */
let certs = { until: 0 };
export async function whoSignedIn(idToken) {
  const [h, p, s] = String(idToken || '').split('.');
  const read = x => JSON.parse(Buffer.from(x, 'base64url'));
  let head, me;
  try { head = read(h); me = read(p); } catch { return null; }
  if (!TEST) {
    if (certs.until < now()) {
      const r = await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com', { signal: AbortSignal.timeout(6000) });
      if (!r.ok) throw new Error(`Google certificates ${r.status}`);
      certs = { list: await r.json(), until: now() + HOUR };
    }
    const cert = Object.hasOwn(certs.list, head.kid) && certs.list[head.kid];
    if (head.alg !== 'RS256' || !cert || !createVerify('RSA-SHA256').update(`${h}.${p}`).verify(cert, s || '', 'base64url')) return null;
  }
  return me.aud === PROJECT && me.iss === `https://securetoken.google.com/${PROJECT}` && me.exp > now() && me.email_verified === true ? me.email : null;
}

/** He tapped Allow */
export async function approve(b) {
  if ((await whoSignedIn(b?.idToken)) !== OWNER) return fail('access_denied', 'Please sign in with your own Google account first.', 403);
  if (b.client_id !== CLIENT || !BACK.includes(b.redirect_uri) || b.response_type !== 'code') return fail('invalid_request', 'This connection did not come from Claude.');
  if (b.code_challenge_method !== 'S256' || !/^[\w-]{43}$/.test(b.code_challenge || '')) return fail('invalid_request', 'Claude did not send its security code. Please try again.');
  if (b.resource && b.resource.replace(/\/$/, '') !== MCP_URL) return fail('invalid_target', 'This connection is for another address.');
  const id = randomBytes(12).toString('hex');
  await save('connections', id, { name: 'Claude', createdAt: new Date().toISOString(), turn: 0 }, { when: 'new' });
  const to = new URL(b.redirect_uri);
  to.searchParams.set('code', make('code', 120, { id, check: b.code_challenge, back: b.redirect_uri }));
  if (b.state) to.searchParams.set('state', String(b.state));
  return { status: 200, body: { to: to.href } };
}

const passes = (id, turn) => ({ status: 200, body: { access_token: make('access', HOUR, { id }), token_type: 'Bearer', expires_in: HOUR, refresh_token: make('refresh', HALF_YEAR, { id, turn }), scope: 'instantflow' } });
export async function token(b) {
  const gone = fail('invalid_grant', 'This connection has ended. Please connect again.');
  if (b?.client_id && b.client_id !== CLIENT) return fail('invalid_client', 'Unknown client.', 401);
  const first = b?.grant_type === 'authorization_code';
  if (!first && b?.grant_type !== 'refresh_token') return fail('unsupported_grant_type', 'Not supported.');
  const t = first ? open('code', b.code) : open('refresh', b.refresh_token);
  if (!t) return gone;
  if (first && (b.redirect_uri !== t.back || createHash('sha256').update(String(b.code_verifier || '')).digest('base64url') !== t.check)) return gone;
  const c = await getOne('connections', t.id);
  if (!c) return gone;
  const at = new Date().toISOString();
  if (first ? c.turn === 0 : c.turn === t.turn) {
    try { await save('connections', t.id, { turn: c.turn + 1, turnedAt: at }, { when: c._version }); return passes(t.id, c.turn + 1); }
    catch (e) { if (![400, 409, 412].includes(e.status) || first) throw e; }   // two renewals at the same moment: fall through
    return passes(t.id, c.turn + 1);
  }
  // The answer to the last renewal can get lost on the way. Asking again within a minute is fine.
  if (!first && c.turn === t.turn + 1 && Date.now() - new Date(c.turnedAt) < 60000) return passes(t.id, c.turn);
  return gone;
}

/** The live connection behind a request, or null */
export async function connection(req) {
  const t = open('access', /^Bearer (.+)$/i.exec(req.headers.authorization || '')?.[1]);
  return t && getOne('connections', t.id);
}
