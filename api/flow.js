// Claude's private door into InstantFlow. Addresses are in vercel.json:
//   /instantflow/mcp                       what Claude talks to
//   /instantflow/oauth/register|token|approve   connecting, renewing and Anirudha's "Allow"
//   /instantflow/mail                      sends one plan email after he taps Send
//   /unsubscribe/<key>                     the link at the bottom of those emails
//   /.well-known/oauth-...                 tells Claude where to sign in

import { ready } from '../lib/firestore.js';
import { answer } from '../lib/mcp.js';
import { send as sendMail, unsubscribe, unsubscribePage } from '../lib/mail.js';
import { BASE, approve, connection, register, resourceInfo, serverInfo, token } from '../lib/oauth.js';
import { save } from '../lib/firestore.js';

export default async function handler(req, res) {
  const part = [].concat(req.query?.part || '').at(-1);
  res.setHeader('Cache-Control', 'no-store');
  const send = ({ status, body }) => res.status(status).json(body);
  try {
    if (part === 'resource') return send({ status: 200, body: resourceInfo() });
    if (part === 'server') return send({ status: 200, body: serverInfo() });
    let body;
    try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { return send({ status: 400, body: { error: 'invalid_request' } }); }
    if (!ready()) return send({ status: 503, body: { error: 'temporarily_unavailable' } });

    if (part === 'unsubscribe') {
      const key = String([].concat(req.query.key || '').at(-1));
      const state = key === 'test' ? 'test' : req.method === 'POST' ? ((await unsubscribe(key)) ? 'done' : 'bad') : /^[a-f0-9]{32}$/.test(key) ? 'ask' : 'bad';
      res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('X-Frame-Options', 'DENY'); res.setHeader('X-Robots-Tag', 'noindex'); res.setHeader('Referrer-Policy', 'no-referrer');
      return res.status(state === 'bad' ? 404 : 200).end(unsubscribePage(state));
    }
    if (part === 'mcp') {
      const c = await connection(req);
      if (!c) {
        res.setHeader('WWW-Authenticate', `Bearer resource_metadata="${BASE}/.well-known/oauth-protected-resource/instantflow/mcp", scope="instantflow offline_access"${req.headers.authorization ? ', error="invalid_token"' : ''}`);
        return send({ status: 401, body: { error: 'Please connect InstantFlow in Claude first.' } });
      }
      if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send({ status: 405, body: { error: 'Method not allowed' } }); }
      const day = new Date().toISOString();
      const [reply] = await Promise.all([answer(body), (c.lastUsed || '').slice(0, 13) !== day.slice(0, 13) && save('connections', c.id, { lastUsed: day }, { when: 'exists' }).catch(() => {})]);
      return reply ? send({ status: 200, body: reply }) : res.status(202).end();
    }
    if (req.method !== 'POST') return send({ status: 405, body: { error: 'invalid_request' } });
    if (part === 'register') return send(register(body));
    if (part === 'token')    return send(await token(body));
    if (part === 'approve')  return send(await approve(body));
    if (part === 'mail')     return send(await sendMail(body));
    return send({ status: 404, body: { error: 'not_found' } });
  } catch (e) {
    console.error(`[flow] ${part}:`, e.message);
    return send({ status: 503, body: { error: 'temporarily_unavailable' } });
  }
}
