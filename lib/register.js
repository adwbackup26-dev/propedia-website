// lib/register.js (address: /api/register, answered by api/tour.js)
// Early-access list for the future "Sold prices and analysis" feature.
// Saves the person to Anirudha's Google Sheet (which also emails him) and says so
// honestly if the save fails.
// It does NOT unlock any sold (VOW) data.
//
// POST /api/register  { name, email, consent, listingKey?, listingAddress? }
// Required env var: LEADS_SHEET_URL (the Google Apps Script web app address, keep private)

import { isEmail, saveLead, text } from './leads.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  body = body || {};

  const email = text(body.email, 200);
  if (!isEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (body.consent !== true) {
    return res.status(400).json({ error: 'Please tick the box so we can email you.' });
  }

  const saved = await saveLead({
    name:    text(body.name, 100),
    email,
    address: text(body.listingAddress, 200),
    mls:     text(body.listingKey, 40),
    consent: true,
    source:  'Early access: sold prices and analysis',
  }, 'api/register');
  if (!saved) return res.status(502).json({ error: "Sorry, we couldn't save your details. Please message Anirudha on WhatsApp at 647-803-5288." });
  return res.status(200).json({ success: true });
}
