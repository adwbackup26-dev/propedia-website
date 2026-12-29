// api/register.js
// Early-access list for the future "Sold prices and analysis" feature.
// Saves the person to Airtable and says so honestly if the save fails.
// It does NOT unlock any sold (VOW) data.
//
// POST /api/register  { name, email, consent, listingKey?, listingAddress? }
// Required env vars: AIRTABLE_API_KEY, AIRTABLE_BASE_ID

const AIRTABLE_API = 'https://api.airtable.com/v0';
const TABLE_NAME   = 'Leads';
const text = (v, max) => String(v ?? '').trim().slice(0, max);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};

  const email = text(body.email, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (body.consent !== true) {
    return res.status(400).json({ error: 'Please tick the box so we can email you.' });
  }

  const key  = process.env.AIRTABLE_API_KEY;
  const base = process.env.AIRTABLE_BASE_ID;
  const failed = { error: "Sorry, we couldn't save your details. Please message Anirudha on WhatsApp at 647-803-5288." };
  if (!key || !base) {
    console.error('[api/register] Airtable is not configured');
    return res.status(502).json(failed);
  }

  try {
    const r = await fetch(`${AIRTABLE_API}/${base}/${encodeURIComponent(TABLE_NAME)}`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        records: [{
          fields: {
            Email:          email,
            Name:           text(body.name, 100) || '(not provided)',
            ListingAddress: text(body.listingAddress, 200),
            ListingKey:     text(body.listingKey, 40),
            Timestamp:      new Date().toISOString(),
            VOWEnabled:     false,
            Source:         'Early access: sold prices and analysis (email consent given)',
          },
        }],
      }),
    });
    if (!r.ok) {
      console.error('[api/register] Airtable write failed:', r.status, (await r.text()).slice(0, 300));
      return res.status(502).json(failed);
    }
  } catch (err) {
    console.error('[api/register] Airtable network error:', err.message);
    return res.status(502).json(failed);
  }

  return res.status(200).json({ success: true });
}
