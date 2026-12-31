// POST /api/links { keys: ['W123', 'N456'] } → { code }     make a short link
// GET  /api/links?code=k7m2xqp                → { keys }     the homes behind it

import { MAX_CODE, cleanKeys, readList, saveList } from '../lib/links.js';

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const keys = await readList(String(req.query.code || '').slice(0, MAX_CODE));
      return keys ? res.status(200).json({ keys }) : res.status(404).json({ error: 'This link was not found' });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
    const keys = cleanKeys(body?.keys);
    if (!keys.length) return res.status(400).json({ error: 'Choose at least one home' });
    return res.status(200).json({ code: await saveList(keys) });
  } catch (e) {
    console.error('[api/links]', e.name, e.message);
    return res.status(502).json({ error: 'Short links are unavailable right now' });
  }
}
