// lib/consult.js (address: /api/consult, answered by api/tour.js)
// The free consult form at propedia.ca/consult. Goes to InstantFlow and the leads sheet, like a tour request.
// POST { goal, budget, areas, when, first, approved, name, phone, email, contact, time, note, marketing }

import { isEmail, saveLead, text } from './leads.js';
import { cleanPhone } from './phone.js';

// Only these answers are accepted. Each goal keeps its own list of budgets; the number is the top of the range, for his CRM.
export const GOALS = { buy: 'Buying', sell: 'Selling', both: 'Buying and selling', rent: 'Renting' };
export const BUDGETS = {
  buy:  [['Under $700K', 700000], ['$700K to $1M', 1000000], ['$1M to $1.5M', 1500000], ['Over $1.5M', '']],
  rent: [['Under $2,500', 2500], ['$2,500 to $3,000', 3000], ['$3,000 to $4,000', 4000], ['Over $4,000', '']],
};
export const AREAS = ['Mississauga', 'Brampton', 'Milton', 'Oakville', 'Burlington', 'Caledon', 'Somewhere else'];
export const WHEN = ['0 to 3 months', '3 to 6 months', '6 to 12 months', 'Just exploring'];
export const APPROVED = ['Yes', 'In progress', 'Not yet'];
export const CONTACT = ['Call', 'WhatsApp', 'Text', 'Email'];
export const TIMES = ['Morning', 'Afternoon', 'Evening'];

const pick = (v, list) => (list.includes(v) ? v : '');

export default async function consult(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  b = b || {};
  const bad = error => res.status(400).json({ error });

  const goal = Object.hasOwn(GOALS, b.goal) ? b.goal : '', name = text(b.name, 100), email = text(b.email, 200), phone = cleanPhone(text(b.phone, 30));
  if (!goal)           return bad('Please choose what I can help you with.');
  if (!name)           return bad('Please enter your name.');
  if (!phone)          return bad('Please enter a valid phone number.');
  if (!isEmail(email)) return bad('Please enter a valid email address.');
  if (b.tour_check)    return bad('We could not send this. Please use WhatsApp instead.');   // hidden box, only robots fill it

  const buying = goal === 'buy' || goal === 'both', budget = (BUDGETS[goal === 'rent' ? 'rent' : 'buy']).find(x => goal !== 'sell' && x[0] === b.budget);
  const areas = (Array.isArray(b.areas) ? b.areas : []).filter(a => AREAS.includes(a)).join(', ');
  const when = pick(b.when, WHEN), first = buying ? pick(b.first, ['Yes', 'No']) : '', approved = buying ? pick(b.approved, APPROVED) : '';
  const needs = [
    GOALS[goal], budget && `Budget ${budget[0]}${goal === 'rent' ? ' a month' : ''}`, when && `Moving: ${when}`,
    first && (first === 'Yes' ? 'First-time buyer' : 'Not a first-time buyer'), approved && `Mortgage pre-approval: ${approved}`,
  ].filter(Boolean).join('. ');

  const saved = await saveLead({
    kind: 'consult', name, email, phone, contact: pick(b.contact, CONTACT), when: pick(b.time, TIMES),
    type: { buy: 'buy', both: 'buy', sell: 'sell', rent: 'lease' }[goal],
    details: [needs, areas && `Areas: ${areas}`].filter(Boolean).join('. '),
    address: [needs, areas && `Areas: ${areas}`].filter(Boolean).join('. '),   // the sheet has no column of its own for this
    needs, area: areas, budget: budget?.[1] || '',
    note: text(b.note, 300), consent: b.marketing === true, source: 'Free consult',
  }, 'api/consult');
  return saved ? res.status(200).json({ success: true }) : res.status(502).json({ error: 'not saved' });
}
