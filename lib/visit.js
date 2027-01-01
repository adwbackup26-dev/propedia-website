// The visit form at propedia.ca/booking/<MLS number>, sent to people who ask "Is this available?" on Marketplace.
//   POST /api/visit (answered by api/tour.js)   saves the request in InstantFlow
//   GET  /booking, /booking/<MLS number> (and /visit, the same)  (answered by api/page.js)   the page, with the home already on it
// Income, credit and rental history go to InstantFlow only, never to the leads sheet or its email.

import { randomBytes } from 'node:crypto';
import { isEmail, saveLead, text } from './leads.js';
import { cleanPhone } from './phone.js';
import { getListing, getPhotos, isKey } from './trreb.js';
import { CREDIT, MAX_DAYS, OTHER, PAID, PEOPLE, PROOF, RENTED, SOURCE, WINDOWS } from './visitOptions.js';
import { PAGE } from './visitPage.js';

const SITE = 'https://propedia.ca';
const money = n => `$${Math.round(n).toLocaleString('en-CA')}`;
const addressOf = l => l.UnparsedAddress || [l.StreetNumber, l.StreetName, l.City].filter(Boolean).join(' ');
const short = a => a.split(',').slice(0, 2).map(t => t.trim()).join(', ');   // no postal code
const toronto = (plus = 0) => new Date(Date.now() + plus * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });
const dayText = d => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).replace(/[.,]/g, '');
const realDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);
const open = l => l && l.TransactionType === 'For Lease' && l.StandardStatus !== 'Closed';

export default async function visit(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  b = b || {};
  const bad = error => res.status(400).json({ error });

  const key = isKey(b.key) ? b.key : '', name = text(b.name, 100), email = text(b.email, 200), rawPhone = text(b.phone, 30), phone = cleanPhone(rawPhone);
  const from = toronto(), to = toronto(31);
  const days = [...new Set((Array.isArray(b.days) ? b.days : []).map(String))].filter(d => realDay(d) && d >= from && d <= to).sort().slice(0, MAX_DAYS);
  const times = WINDOWS.map(w => w[0]).filter(w => Array.isArray(b.times) && b.times.includes(w));
  const pick = (v, list) => (list.includes(v) ? v : '');
  const people = pick(b.people, PEOPLE), rented = pick(b.rented, RENTED), move = realDay(String(b.move || '')) ? String(b.move) : '';
  // One to three lease holders. Landlords look at each of them.
  const amount = v => { const t = String(v ?? '').replace(/[$,\s]/g, ''), n = Math.round(Number(t)); return t !== '' && n >= 0 && n < 1e6 ? n : null; };
  const signers = (Array.isArray(b.signers) ? b.signers : []).slice(0, 3).map(x => { const work = amount(x?.work ?? 0), other = amount(x?.other ?? 0); return { source: pick(x?.source, SOURCE), income: work === null || other === null ? null : work + other, work, other, kinds: other ? OTHER.filter(k => Array.isArray(x?.kinds) && x.kinds.includes(k)) : [], proof: PROOF.filter(p => Array.isArray(x?.proof) && x.proof.includes(p)), credit: pick(x?.credit, CREDIT) }; });
  if (!key && !text(b.home, 200)) return bad('Please write the home you want to see.');
  if (!days.length)     return bad('Please choose at least one day.');
  if (!times.length)    return bad('Please choose at least one time.');
  if (!people)          return bad('Please choose how many people will live in the home.');
  if (!move)            return bad('Please choose your move-in date.');
  if (!PAID.includes(b.paid)) return bad('Please choose how you get paid.');
  if (b.paid === 'Cash') return bad('Sorry, we cannot book a visit. Landlords do not accept cash income.');
  if (!signers.length)  return bad('Please choose who will sign the lease.');
  if (signers.some(x => !x.source)) return bad('Please choose where the income is from.');
  if (signers.some(x => x.income === null) || !signers.some(x => x.income > 0)) return bad('Please write your income for 1 month.');
  if (signers.some(x => x.income > 0 && !x.proof.length)) return bad('Please choose the papers you can show.');
  if (signers.some(x => x.other > 0 && !x.kinds.length)) return bad('Please choose the kind of other income.');
  if (signers.some(x => !x.credit)) return bad('Please choose a credit score for each person.');
  if (!rented)          return bad('Please choose if you rent a home now.');
  if (!name)            return bad('Please write your name.');
  if (!isEmail(email))  return bad('Please write your email, like name@example.com.');
  if (rawPhone && !phone) return bad('Please check the phone number, or leave it empty.');
  if (b.tour_check)     return bad('We could not send this. Please reply in the chat instead.');   // hidden box, only robots fill it

  // The address and rent come from TRREB, never from the visitor's browser
  const l = key ? (await getListing(key)).listing : null, rent = open(l) && l.ListPrice > 0 ? l.ListPrice : '';
  const home = l ? short(addressOf(l)) : key ? `MLS ${key}` : text(b.home, 200), at = new Date().toISOString();
  const when = `${days.map(dayText).join(' or ')}, ${times.join(' or ')}`;
  const inFacebook = /FBA[NV]|FB_IAB|Messenger/i.test(req.headers?.['user-agent'] || '') || b.facebook === true;
  const saved = await saveLead({
    kind: 'visit', name, email, phone: phone || '', type: 'lease', came: inFacebook ? 'Facebook Marketplace' : '',
    address: `${home}${rent ? ` (${money(rent)} a month)` : ''}`, mls: key, link: key ? `${SITE}/listing/${key}` : '', when,
    details: `${home}. ${people === '1' ? '1 person' : `${people} people`}, move-in ${dayText(move)}`, needs: people === '1' ? '1 person' : `${people} people`,
    budget: rent, moveDate: move, note: text(b.note, 300), consent: b.marketing === true, source: 'Visit request',
    visit: { id: randomBytes(4).toString('hex'), at, key, home, rent, days, times, people, move, paid: b.paid, signers, rented, note: text(b.note, 300) },
  }, 'api/visit');
  return saved ? res.status(200).json({ success: true }) : res.status(502).json({ error: 'not saved' });
}

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
/** The form page. state: open (for lease now), gone (leased, for sale or not shown), unknown (TRREB is down), none (no home in the link) */
export async function visitPage(req, res) {
  const key = String(req.query.visit || '');
  let home = { state: key ? 'gone' : 'none' }, image = `${SITE}/images/share.png`, title = 'Book a visit';
  if (isKey(key)) {
    const [{ status, listing: l }, photos] = await Promise.all([getListing(key), getPhotos(key).catch(() => [])]);
    if (open(l)) {
      const baths = l.BathroomsTotalInteger, beds = l.BedroomsAboveGrade > 0 && l.BedroomsBelowGrade > 0 ? `${l.BedroomsAboveGrade}+${l.BedroomsBelowGrade}` : l.BedroomsTotal;
      home = { state: 'open', key, address: short(addressOf(l)), rent: l.ListPrice > 0 ? money(l.ListPrice) : '', photo: photos[0]?.thumb || '', office: l.ListOfficeName || '',
        facts: [beds != null && `${beds} bed`, baths != null && `${baths} bath`, (l.PropertySubType || '').replace('Att/Row/Townhouse', 'Townhouse')].filter(Boolean).join(', ') };
      // For "similar rentals" on the thank-you page. TRREB splits Toronto into parts such as 'Toronto C01'.
      const main = l.BedroomsAboveGrade > 0 ? l.BedroomsAboveGrade : l.BedroomsTotal;
      if (l.City && l.ListPrice > 0) home.more = { city: l.City, place: l.City.startsWith('Toronto ') ? 'this part of Toronto' : l.City, min: Math.floor(l.ListPrice * 0.8 / 50) * 50, max: Math.ceil(l.ListPrice * 1.2 / 50) * 50, beds: main > 0 ? (main >= 4 ? '4+' : String(main)) : '' };
      title = `Book a visit: ${home.address}`; image = home.photo || image;
    } else if (status === 502) home = { state: 'unknown', key };
  }
  const meta = `<title>${esc(title)} | Propedia</title><meta property="og:type" content="website"><meta property="og:site_name" content="Propedia"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(`${home.rent ? `${home.rent} a month. ` : ''}${home.office ? `Listed by ${home.office.replace(/\.$/, '')}. ` : ''}Choose a day and time. It takes 2 minutes. HomeLife Miracle Realty Ltd., Brokerage.`)}"><meta property="og:url" content="${esc(`${SITE}/booking${key ? `/${encodeURIComponent(key)}` : ''}`)}"><meta property="og:image" content="${esc(image)}">`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', home.state === 'open' ? 'public, max-age=0, s-maxage=300' : 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  return res.status(200).send(PAGE.replace('<!--meta-->', () => meta).replace('/*home*/', () => `var HOME=${JSON.stringify(home).replace(/</g, '\\u003c')};`));
}
