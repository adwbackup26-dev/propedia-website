// Puts a website lead straight into InstantFlow, Anirudha's private CRM.

import { randomBytes } from 'node:crypto';
import { getAll, ready, save } from './firestore.js';

export const crmReady = ready;
const digits = v => String(v || '').replace(/\D/g, '').slice(-10);

/** The lead he already has with this phone or email. An open one wins over a closed or lost one. */
async function findSame({ phone, email }) {
  const all = await getAll('leads', ['name', 'phone', 'email', 'type', 'stage', 'deletedAt']);
  const p = digits(phone), e = String(email || '').toLowerCase(), rank = l => (l.stage === 'closed' ? 2 : l.stage === 'lost' ? 1 : 0);
  return all.filter(l => !l.deletedAt && ((p.length === 10 && digits(l.phone) === p) || (e && (l.email || '').trim().toLowerCase() === e))).sort((a, b) => rank(a) - rank(b))[0];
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
  const at = new Date().toISOString(), homes = homesFrom(lead), type = lead.type || typeFrom(homes);
  const said = [lead.source || 'Propedia', lead.details, lead.contact && `Reply by ${lead.contact}`, lead.when && `Best times: ${lead.when}`, lead.note && `“${lead.note}”`].filter(Boolean).join('. ');
  const ask = { asked: at, askedText: said, replyBy: lead.contact || '', ...(lead.link ? { homesLink: lead.link } : {}), updatedAt: at };
  // Proof of consent for marketing emails: when and where. A later form without the tick never removes it.
  if (lead.consent === true) Object.assign(ask, { emailOk: true, emailOkAt: at, emailOkHow: `propedia.ca: ${lead.source || 'form'}` });
  let same;
  try { same = await findSame(lead); } catch (e) { console.error('[crm] duplicate check failed:', e.message); }

  const old = same && same.stage !== 'closed' ? same : null;
  const id = old ? old.id : `${Date.now()}-${randomBytes(4).toString('hex')}`;
  const doc = old
    ? { ...ask, ...(old.stage === 'lost' ? { stage: 'new' } : {}), ...(!old.phone && lead.phone ? { phone: lead.phone } : {}), ...(!old.email ? { email: lead.email } : {}), ...(!old.type && type ? { type } : {}) }
    : { name: lead.name || lead.email, phone: lead.phone || '', email: lead.email, type, stage: 'new', source: lead.came || 'Propedia', createdAt: at, ...Object.fromEntries(['needs', 'area', 'budget', 'moveDate'].filter(k => lead[k]).map(k => [k, lead[k]])), ...ask };
  await save('leads', id, doc, { add: { log: [{ at, text: said }, ...(same && !old ? [{ at, text: `Past client: ${same.name} has a closed deal with you` }] : [])], homes, visits: lead.visit ? [lead.visit] : [] } });
  return true;
}
