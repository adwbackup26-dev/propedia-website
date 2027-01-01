// POST /api/tour: a tour request. Saved to the leads sheet before WhatsApp or text opens,
// so the lead is kept even if the visitor never presses send there.
// { name, phone, email, contact, keys, homes, days, times, note, marketing }

import { cleanKeys, saveList } from '../lib/links.js';
import { isEmail, saveLead, text } from '../lib/leads.js';
import { cleanPhone } from '../lib/phone.js';
import register from '../lib/register.js';
import consult from '../lib/consult.js';
import visit from '../lib/visit.js';

const ASK = { available: 'Is it available?', compare: 'Question from Compare', similar: 'Wants similar homes' };
const CONTACT = { whatsapp: 'WhatsApp', text: 'Text', email: 'Email' };

export default async function handler(req, res) {
  if (req.query.form === 'register') return register(req, res);   // the free plan allows 12 server files, so four forms share this one
  if (req.query.form === 'consult') return consult(req, res);
  if (req.query.form === 'visit') return visit(req, res);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};

  const name = text(body.name, 100), email = text(body.email, 200), phone = cleanPhone(text(body.phone, 30));
  const keys = cleanKeys(body.keys), contact = CONTACT[body.contact];
  const bad  = error => res.status(400).json({ error });
  if (!keys.length)      return bad('Please choose at least one home.');
  if (!name)             return bad('Please enter your name.');
  if (!phone)            return bad('Please enter a valid phone number.');
  if (!isEmail(email))   return bad('Please enter a valid email address.');
  if (!contact)          return bad('Please choose WhatsApp, text or email.');
  if (body.tour_check)   return bad('We could not send this. Please use WhatsApp instead.');   // hidden box, only robots fill it

  const code  = await saveList(keys).catch(() => keys.join('.'));   // the longer link needs no storage
  const lines = v => (Array.isArray(v) ? v : []).map(t => text(t, 20)).slice(0, 4).join(', ');
  const saved = await saveLead({
    kind: 'tour', name, email, phone, contact,
    address: text(body.homes, 12000),
    mls:     keys.join(', '),
    link:    keys.length === 1 ? `https://propedia.ca/listing/${keys[0]}` : `https://propedia.ca/h/${code}`,
    when:    [lines(body.days), lines(body.times)].filter(Boolean).join(' / '),
    note:    text(body.note, 300),
    consent: body.marketing === true,
    source:  `${ASK[body.ask === true ? 'available' : String(body.ask)] || 'Tour request'} (${keys.length} home${keys.length === 1 ? '' : 's'})`,
  }, 'api/tour');
  return saved ? res.status(200).json({ success: true }) : res.status(502).json({ error: 'not saved' });
}
