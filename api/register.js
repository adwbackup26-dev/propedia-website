// api/register.js
// Early-access list for the future "Sold prices and analysis" feature.
// Saves the person to Anirudha's Google Sheet (which also emails him) and says so
// honestly if the save fails.
// It does NOT unlock any sold (VOW) data.
//
// POST /api/register  { name, email, consent, listingKey?, listingAddress? }
// Required env var: LEADS_SHEET_URL (the Google Apps Script web app address, keep private)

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

  const url = process.env.LEADS_SHEET_URL;
  const failed = { error: "Sorry, we couldn't save your details. Please message Anirudha on WhatsApp at 647-803-5288." };
  if (!url) {
    console.error('[api/register] LEADS_SHEET_URL is not set');
    return res.status(502).json(failed);
  }

  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name:    text(body.name, 100),
        email,
        address: text(body.listingAddress, 200),
        mls:     text(body.listingKey, 40),
        source:  'Early access: sold prices and analysis',
      }),
      signal: AbortSignal.timeout(9000),
    });
    // Google answers 200 even for its own error pages, so only trust our script's reply
    const reply = await r.json().catch(() => null);
    if (!r.ok || !reply || reply.saved !== true) {
      console.error('[api/register] Google Sheet did not confirm the save. Status:', r.status);
      return res.status(502).json(failed);
    }
  } catch (err) {
    console.error('[api/register] Google Sheet error:', err.name);
    return res.status(502).json(failed);
  }

  return res.status(200).json({ success: true });
}
