// Turns a spoken sentence into a change he can check before saving. Simple rules, no paid AI, nothing leaves the phone from here.
// understand() is the only door: to use Claude later, answer with the same shape and the screen stays as it is.
import { PLACES } from '../utils/places.js';
import { addDays, addMonths, isActive, iso, monthStart, toDate, weekStart } from './logic.js';

const GONE = '\u0001';
const NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const COMMON = new Set('a an and the to for of on in at by is are was he she him her his they them it i me my we you with about new lead client buyer seller tenant landlord note call called text texted email send sent talk talked spoke met meet need needs want wants looking follow up back tell said says will can may mark done delete remove add book show showing showings today tomorrow week month next this that rent lease buy sell budget bed beds bath baths basement parking home house condo upper lower unit from under max near around but not also has have had just please up down out number phone area move moving'.split(' '));
const NOT_PLACES = new Set(['king', 'annex', 'essa', 'tay', 'tiny', 'brock', 'all of ontario', 'gta', 'greater toronto area']);
const AREAS = [...new Set(PLACES.filter(p => ['city', 'hood', 'landmark'].includes(p.type)).map(p => p.label.split(',')[0].trim()))]
  .filter(n => n.length > 3 && !NOT_PLACES.has(n.toLowerCase())).sort((a, b) => b.length - a.length);
const AREA_WORDS = new Set(AREAS.flatMap(a => a.toLowerCase().split(/\s+/)));
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const AREA_RE = new RegExp(`\\b(${AREAS.map(esc).join('|')})\\b`, 'gi');

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const nameCase = s => s.split(/\s+/).map(w => (w === w.toLowerCase() ? cap(w) : w)).join(' ');
const tidy = s => s.replace(new RegExp(`${GONE}+`, 'g'), ' ').replace(/\s+/g, ' ').replace(/\s+([,.])/g, '$1').replace(/^[\s,.;:-]+|[\s,;:-]+$/g, '');

/** A sentence from which each found piece is taken out, so nothing is read twice */
function reader(text) {
  let left = text;
  return {
    get left() { return left; },
    take(re) {
      const m = left.match(re);
      if (!m) return null;
      left = left.slice(0, m.index) + GONE.repeat(m[0].length) + left.slice(m.index + m[0].length);
      return m;
    },
  };
}

const FILLER = /^\s*(?:(?:hey|hi|ok|okay|so|um|uh|yeah|alright|please|can you|could you|instant ?flow)\b[\s,]*)+/i;
const clean = raw => ` ${raw} `.replace(FILLER, ' ').replace(/[’‘]/g, "'").replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/\ba\.m\.?/gi, 'am').replace(/\bp\.m\.?/gi, 'pm').replace(/[!?]/g, '.')
  .replace(new RegExp(`\\b(${Object.keys(NUMBERS).join('|')})(?=\\s+(?:or more |plus |and a half )?(?:bed|bath|wash|day|week|month|am|pm|o'clock|million|hundred|thousand|parking|new|home|deal))`, 'gi'), w => NUMBERS[w.toLowerCase()])
  .replace(/\bhalf past (\w+)/gi, (_, h) => `${NUMBERS[h.toLowerCase()] || h}:30`).replace(/\bnoon\b/gi, '12 pm').replace(/\bo'clock\b/gi, '')
  
  // "Tomorrow call Marcus" is the same as "call Marcus tomorrow"
  .replace(new RegExp(`^\\s*((?:on |next )?(?:today|tomorrow|${DAYS.join('|')})),? ((?:call|text|message|email|send|follow up|meet)\\b.*?)\\s*$`, 'i'), '$2 $1')
  .replace(/\bat (one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/gi, (_, h) => `at ${NUMBERS[h.toLowerCase()]}`).replace(/\s+/g, ' ').trim();

export function readDate(r, today) {
  const now = toDate(today), dow = now.getDay();
  let m;
  if (r.take(/\b(?:the )?day after tomorrow\b/i)) return addDays(today, 2);
  if (r.take(/\b(?:by |for |on )?tomorrow\b/i)) return addDays(today, 1);
  if (r.take(/\b(?:by |for )?(?:today|tonight)\b/i)) return today;
  if ((m = r.take(/\b(?:in|after) (\d+|a|an|one|two|three|four|five|six) (day|week|month)s?\b/i))) {
    const n = Number(m[1]) || NUMBERS[m[1].toLowerCase()] || 1;
    if (/month/i.test(m[2])) { const d = toDate(today), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); }
    return addDays(today, n * (/week/i.test(m[2]) ? 7 : 1));
  }
  if ((m = r.take(new RegExp(`\\b(?:by |for |on )?(next |this |coming )?(${DAYS.join('|')})\\b`, 'i')))) {
    const i = DAYS.indexOf(m[2].toLowerCase());
    // "Next Friday" is the Friday of next week. "Friday" is the first one coming up
    if (/next/i.test(m[1] || '')) return addDays(weekStart(today), 7 + ((i + 6) % 7));
    return addDays(today, (i - dow + 7) % 7 || 7);
  }
  const M = MONTHS.map(x => `${x.slice(0, 3)}(?:${x.slice(3)})?`).join('|');
  const make = (mon, d) => { const k = MONTHS.findIndex(x => x.startsWith(mon.toLowerCase().slice(0, 3))); let y = now.getFullYear(); const s = () => `${y}-${String(k + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`; if (s() < today) y += 1; return Number(d) >= 1 && Number(d) <= 31 && iso(toDate(s())) === s() ? s() : ''; };
  if ((m = r.take(new RegExp(`\\b(?:by |for |on |from )?(?:the )?(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${M})\\b`, 'i')))) return make(m[2], m[1]);
  if ((m = r.take(new RegExp(`\\b(?:by |for |on |from )?(${M}) (?:the )?(\\d{1,2})(?:st|nd|rd|th)?\\b(?! ?(?:am|pm|bed|bath))`, 'i')))) return make(m[1], m[2]);
  if ((m = r.take(/\b(?:by |on )?the (\d{1,2})(?:st|nd|rd|th)\b/i))) { const t = `${today.slice(0, 8)}${m[1].padStart(2, '0')}`; const at = t >= today ? t : `${addMonths(today, 1).slice(0, 8)}${m[1].padStart(2, '0')}`; return iso(toDate(at)) === at ? at : ''; }
  if (r.take(/\b(?:sometime )?next week\b/i)) return addDays(weekStart(today), 7);
  if (r.take(/\b(?:sometime )?next month\b/i)) return addMonths(today, 1);
  return '';
}
export function readTime(r) {
  const m = r.take(/\b(?:at |from |by )?(\d{1,2})(?::(\d{2})| (\d{2}))? ?(am|pm)\b/i) || r.take(/\b(?:at |from )?(\d{1,2}):(\d{2})\b/i) || r.take(/\bat (\d{1,2})\b(?! ?(?:bed|bath|[a-z]+ (?:st|street|rd|road|ave|avenue|dr|drive|cres|crescent|blvd|boulevard|court|way|lane)\b)|\d)/i);
  if (!m) return '';
  let h = Number(m[1]); const min = m[2] || m[3] || '00', ap = (m[4] || '').toLowerCase();
  if (h > 23 || Number(min) > 59) return '';
  if (ap === 'pm' && h < 12) h += 12; else if (ap === 'am' && h === 12) h = 0; else if (!ap && h >= 1 && h <= 7) h += 12;   // nobody books a showing at 5 in the morning
  return `${String(h).padStart(2, '0')}:${min}`;
}
const STREET = 'street|st|road|rd|avenue|ave|drive|dr|crescent|cres|court|crt|boulevard|blvd|way|lane|trail|circle|place|gate|parkway|terrace|line|heights|grove';
const readAddress = r => { const m = r.take(new RegExp(`\\b(?:at |on )?((?:(?:unit|suite|apartment) \\d+[a-z]? )?\\d+[a-z]? (?!am\\b|pm\\b)(?:[a-z'.-]+ ){1,3}?(?:${STREET})\\b(?: (?:north|south|east|west|n|s|e|w)\\b)?(?:,? (?:unit|suite|apartment) \\d+[a-z]?)?)`, 'i')); return m ? nameCase(m[1].trim()) : ''; };
const readPhone = r => { const m = r.take(/(?:\b(?:phone|cell|number)(?: number)?(?: is)? )?\(?\b(?:\+?1[\s.-]?)?\(?(\d{3})\)?[\s.-]?(\d{3})[\s.-]?(\d{4})\b/i); return m ? `${m[1]}-${m[2]}-${m[3]}` : ''; };
const readEmail = r => { const m = r.take(/(?:\bemail(?: address)?(?: is)? )?\b([\w.+-]+)(?:@| at )([\w-]+)(?:\.| dot )(com|ca|org|net|co|in)\b/i); return m ? `${m[1]}@${m[2]}.${m[3]}`.toLowerCase() : ''; };
const readBeds = r => { const m = r.take(/\b(\d{1,2}) ?(?:plus|\+) ?(\d)(?: ?-?bed(?:room)?s?| ?br)\b/i); if (m) return `${m[1]}+${m[2]}`; const n = r.take(/\b(\d{1,2}) ?(\+|plus|or more)? ?-?(?:bed(?:room)?s?|br)\b/i); return n ? n[1] + (n[2] ? '+' : '') : ''; };
const readBaths = r => { const m = r.take(/\b(\d(?:\.5)?)( and a half)? ?-?(?:bath(?:room)?s?|washrooms?)\b/i); return m ? (m[2] ? `${m[1]}.5` : m[1]) : ''; };
const readAreas = r => { const out = []; let m; while (out.length < 5 && (m = r.take(new RegExp(`(?:\\b(?:in|near|around|and|or|at) )?${AREA_RE.source}(?: area\\b)?`, 'i')))) out.push(AREAS.find(a => a.toLowerCase() === m[1].toLowerCase())); return [...new Set(out)].join(', '); };
function readType(t) {
  if (/\b(landlord|(?:rent|lease) (?:out|it out)|(?:has|have|wants to lease) (?:a|his|her|their) (?:home|house|condo|unit|basement) (?:to rent|for rent|for lease))\b/i.test(t)) return 'landlord';
  if (/\b(sell|seller|selling|listing (?:his|her|their))\b/i.test(t)) return 'sell';
  if (/\b(buy|buyer|buying|purchase|pre-?approved)\b/i.test(t)) return 'buy';
  return /\b(rent|rental|renting|renter|lease|leasing|tenant)\b/i.test(t) ? 'lease' : '';
}
/** "2700", "2.7k", "950 thousand", "1.2 million", "2500 to 2700". For a buyer, "950" means $950,000. */
function readMoney(r, type) {
  const N = '\\$? ?(\\d+(?:\\.\\d+)?) ?(k|thousand|grand|hundred|million|m)?\\b';
  const CUE = "(?:(?:his |her |their )?(?:budget|rent|price)(?: is| of| around| up to| under)?|up to|under|below|max(?:imum)?(?: of)?|around|about|for|between|from|asking(?: for)?|can (?:do|pay))";
  const value = (n, u) => { let x = Number(n); u = (u || '').toLowerCase(); if (/^(k|thousand|grand)$/.test(u)) x *= 1e3; else if (u === 'hundred') x *= 100; else if (/^m/.test(u)) x *= 1e6; else if ((type === 'buy' || type === 'sell') && x >= 100 && x < 10000) x *= 1e3; return Math.round(x); };
  const END = '(?: ?(?:dollars|bucks))?(?: ?(?:a|per) month| monthly)?';
  let m = r.take(new RegExp(`(?:\\b${CUE} )?(?<![\\d.])${N} ?(?:to|and|-) ?${N}${END}`, 'i'));
  if (m) { const b = value(m[3], m[4]); let a = value(m[1], m[2] || (Number(m[1]) < 1000 && m[4])); if (a >= 300 && b > a) return { budgetMin: a, budget: b }; }
  m = r.take(new RegExp(`\\b${CUE} ${N}(?! ?(?:am|pm|bed|bath|day|week|month|${STREET}))${END}`, 'i')) || r.take(new RegExp(`\\$ ?(\\d+(?:\\.\\d+)?) ?(k|thousand|grand|hundred|million|m)?\\b${END}`, 'i'))
    || r.take(new RegExp(`(?<![\\d.])\\b(\\d+(?:\\.\\d+)?) ?(k|thousand|grand|hundred|million)\\b${END}`, 'i')) || r.take(new RegExp(`(?<![\\d.])\\b(\\d{4,7})()\\b(?! [a-z'.-]+ (?:${STREET})\\b)${END}`, 'i'))
    || ((type === 'buy' || type === 'sell') && r.take(/(?<![\d.])\b(\d{3})()\b/i));
  const v = m ? value(m[1], m[2]) : 0;
  return v >= 300 ? { budget: v } : {};
}

/* ── Who is it about ── */
function far(a, b) {   // how many letters differ
  if (Math.abs(a.length - b.length) > 2) return 9;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); row = next; }
  return row[b.length];
}
const words = s => s.toLowerCase().replace(/'s\b/g, '').replace(/[^\p{L}\s'-]/gu, ' ').split(/\s+/).filter(Boolean);
/** Best matches first. More than one with the same score means he has to choose. */
export function findPeople(leads, text) {
  const said = words(text).filter(w => w.length > 1), list = [];
  for (const l of leads) {
    const parts = words(l.name || '').filter(w => w.length > 1 && !COMMON.has(w) && !(AREA_WORDS.has(w)));
    let score = 0, at = 1e9;
    parts.forEach((p, i) => {
      let best = 0;
      said.forEach((w, k) => {
        const s = w === p ? 1 : COMMON.has(w) || AREA_WORDS.has(w) || p.length < 4 || w.length < 4 ? 0 : far(w, p) <= (p.length > 6 ? 2 : 1) ? 0.6 : 0;
        if (s > best) { best = s; at = Math.min(at, k); }
      });
      score += best * (i === 0 ? 2 : 1.2);
    });
    if (score) list.push({ l, score: score + (isActive(l) ? 0.3 : 0), at });
  }
  list.sort((a, b) => b.score - a.score || a.at - b.at);
  return list.filter(x => x.score > list[0].score - 0.25).slice(0, 5).map(x => x.l);
}
const findItem = (items, text) => {
  const said = new Set(words(text).filter(w => w.length > 2 && !['mark', 'done', 'tick', 'delete', 'remove', 'finished', 'complete', 'completed', 'the', 'from', 'calendar'].includes(w)));
  return items.map(e => { const w = words(e.title || e.name).filter(x => x.length > 2); return { e, score: w.filter(x => said.has(x)).length / Math.max(1, Math.min(w.length, 4)) }; }).filter(x => x.score >= 0.4).sort((a, b) => b.score - a.score).slice(0, 4).map(x => x.e);
};

const ACTION = /^(?:(?:and|then|please|i(?:'ll| will| need to| have to)|we(?:'ll| will)|remind me to|to) )*(call|text|message|whatsapp|email|send|follow up|follow-up|meet|check|show|book|ask|share|try)\b/i;
/** "call him Friday" → next step "Call" */
function stepFrom(clause) {
  const t = tidy(clause).replace(/^(?:(?:and|then|please|i'll|i will|i need to|i have to|we'll|we will|remind me to|to) )+/i, '').replace(/\b(?:with |to )?(?:him|her|them)\b/gi, '').replace(/\s+/g, ' ').replace(/(?: (?:on|by|at|for|with|to))+\s*$/i, '').trim();
  return t ? cap(t).slice(0, 80) : '';
}
const strip = (t, l) => { let out = t; for (const p of words(l.name).filter(w => w.length > 1)) out = out.split(' ').filter(w => { const x = words(w)[0]; return !x || !(x === p || (p.length > 3 && !COMMON.has(x) && far(x, p) <= (p.length > 6 ? 2 : 1))); }).join(' '); return out; };

/**
 * → { act: 'add', lead }             a new lead, opened in the usual form
 *   { act: 'event', event }          a showing, to-do or goal, opened in the usual form
 *   { act: 'lead', people, patch, note, stage }   changes to someone he has
 *   { act: 'close', people }  { act: 'done' | 'delete', items }  { act: 'unsure', people }
 */
export function understand(raw, { leads, events, habits = [], today, about }) {
  const text = clean(raw), t = text.toLowerCase();
  if (!t) return { act: 'unsure', people: [] };

  if (/^(?:please )?(?:add|create|make|save|put)?\s*(?:a |an |in a )?(?:new )?(?:lease |rental |buyer |seller )?(?:lead|client)\b|^(?:please )?(?:add |a )?(?:a )?new (?:buyer|seller|tenant|landlord|renter|person)\b/.test(t) && !/^(?:lead|client) \w+ (?:wants|said|is)\b/.test(t)) return newLead(text, today);

  if (/^(?:please )?(?:delete|remove|cancel)\b/.test(t)) {
    const l = /\blead\b/.test(t) || !/\b(?:showing|to-?do|task|goal)\b/.test(t) ? findPeople(leads, t).map(x => ({ kind: 'leads', x })) : [];
    const e = /\blead\b/.test(t) ? [] : [...findItem(events.filter(x => !x.done), t), ...(/\bshowing\b/.test(t) ? events.filter(x => x.type === 'showing' && !x.done && x.date >= today && findPeople(leads, t).some(p => p.id === x.leadId)) : [])];
    const items = [...new Set(e)].map(x => ({ kind: 'events', x })).concat(l);
    return items.length ? { act: 'delete', items } : { act: 'unsure', people: [] };
  }
  const isNote = /^(?:please )?(?:add |make |write )?(?:a )?note\b/.test(t);
  const named = findPeople(leads, isNote ? t.split(/\s+/).slice(0, 7).join(' ') : t);
  const people = named.length || !about ? named : [about];   // on a lead's own page he can say "call him Friday"
  const move = t.match(/\b(?:move|change|set|mark)\b.*\b(?:to|as) (new|contacted|showing|offer|closed|lost)\b/);
  if (move && people.length) return move[1] === 'closed' ? { act: 'close', people } : { act: 'lead', people, patch: { stage: move[1] }, note: '' };

  if (/^(?:please )?(?:mark|tick(?: off)?|check off|finished|complete[d]?)\b|\b(?:is|are|as)? ?(?:done|finished|completed)$/.test(t) && !/^(?:note|new)\b/.test(t)) {
    const items = [...findItem(events.filter(x => !x.done && !x.cancelled), t).map(x => ({ kind: 'events', x })), ...findItem(habits, t).map(x => ({ kind: 'habit', x }))];
    if (items.length) return { act: 'done', items };
  }

  if (/\bgoal\b/.test(t) && !isNote) {
    const r = reader(text), month = /\bmonth\b/.test(t);
    r.take(/^(?:please )?(?:add |set |new )?(?:a |my )?(?:new )?(?:goal)?(?: for)?(?: this| the)?(?: week(?:ly)?| month(?:ly)?)?(?: goal)?(?: is)?(?: to)?\b/i); r.take(/\b(?:this|for the) (?:week|month)\b/i);
    return { act: 'event', event: { type: 'task', scope: month ? 'month' : 'week', date: month ? monthStart(today) : weekStart(today), title: cap(tidy(r.left)) } };
  }
  if (!isNote && (/^(?:please )?(?:add |book |schedule |set up |put )?(?:a |an )?(?:new )?(?:showing|viewing|tour)\b/.test(t) || /\b(?:book|schedule|set up|add)\b.*\b(?:showing|viewing|tour)\b/.test(t) || /^show(?:ing)? /.test(t))) {
    const r = reader(text), address = readAddress(r), time = readTime(r), date = readDate(r, today) || today;
    const one = people.length === 1 && (named.length || !/\b(?:for|with) (?!him|her|them)[a-z]/.test(t)) ? people[0] : null;
    let title = one?.name || '';
    if (!title) { const m = tidy(r.left).match(/\b(?:for|with)\s+([\p{L}'-]+(?: [\p{L}'-]+)?)/iu); title = m ? nameCase(m[1]) : ''; }
    return { act: 'event', event: { type: 'showing', title, leadId: one?.id || '', address, date, time } };
  }
  const todo = /^(?:please )?(?:remind me\b|to-? ?do\b|(?:add|new|make|create)(?: a| an)?(?: new)? (?:to-? ?do|task|reminder)\b|i (?:need|have) to\b|don't forget\b)/;
  if (!isNote && todo.test(t) && !(people.length && ACTION.test(t.replace(todo, '').trim()))) {
    const r = reader(text);
    r.take(new RegExp(todo.source + '(?: (?:to|that|about)\\b)?', 'i'));
    const high = !!r.take(/\b(?:it's |very )?(?:important|urgent)\b/i), time = readTime(r), date = readDate(r, today) || today;
    return { act: 'event', event: { type: 'task', scope: 'day', title: cap(tidy(r.left).replace(/^(?:to|that|about) /i, '').replace(/ (?:on|by|at|for)$/i, '')), date, time, importance: high ? 'high' : 'normal' } };
  }
  if (people.length) return leadChange(text, people, isNote, today, raw);
  return { act: 'unsure', people: [] };
}

function newLead(text, today) {
  const r = reader(text);
  r.take(/^(?:please )?(?:add|create|make|save|put)?\s*(?:a |an |in a )?(?:new )?(?:lease |rental |buyer |seller )?(?:lead|client|buyer|seller|tenant|landlord|renter|person)?(?:[\s,]+(?:buyer|seller|tenant|landlord|renter))?(?:[\s,]+(?:named|called|(?:his |her |the |their )?name is|is|for))?(?=[\s,.]|$)/i);
  const out = { email: readEmail(r), phone: readPhone(r), type: readType(text) };
  const src = [['Facebook Marketplace', /\b(?:from |on )?(?:facebook(?: marketplace)?|marketplace)\b/i], ['Instagram', /\b(?:from |on )?(?:instagram|insta)\b/i], ['TikTok', /\b(?:from |on )?tik ?tok\b/i], ['YouTube', /\b(?:from |on )?you ?tube\b/i], ['Referral', /\b(?:a )?(?:referral|referred)\b/i], ['Open house', /\b(?:from )?(?:the |an )?open house\b/i]].find(([, re]) => r.take(re));
  if (src) out.source = src[0];
  // The name is what comes first, before any number, place or word that starts the details
  const stop = /[,.\d$\u0001]|\b(?:wants?|wanting|looking|needs?|is|has|for|from|in|near|around|phone|number|cell|budget|email|who|he|she|they|with|call|text|follow|to|up|rent(?:al|ing)?|lease|buy(?:er|ing)?|sell(?:er|ing)?|under|bed|and)\b/i;
  const start = r.left.search(/[\p{L}]/u);
  if (start >= 0) {
    const rest = r.left.slice(start), cut = rest.search(stop), first = (cut < 0 ? rest : rest.slice(0, cut)).trim();
    const at = first.split(/\s+/).findIndex((w, i) => i > 0 && new RegExp(`^${AREA_RE.source}`, 'i').test(first.split(/\s+/).slice(i).join(' ')));
    const name = first.split(/\s+/).slice(0, at > 0 ? Math.min(at, 3) : 3).join(' ');
    if (name) { r.take(new RegExp(esc(name))); out.name = nameCase(name); }
  }
  let step = '';
  const act = r.left.match(/\b(?:and |then )?((?:call|text|message|email|follow up|send|meet)\b[^,.\u0001]*)/i);
  const whole = act ? reader(act[1]) : null;
  if (whole) { const d = readDate(whole, today); if (d) { out.nextDate = d; step = stepFrom(whole.left); r.take(new RegExp(esc(act[0]))); } }
  if (/\b(?:move|moving|move-in|starting)\b/i.test(r.left)) { const k = r.take(/\b(?:move|moving|move-in|starting)(?: in)?(?: date)?(?: is)?\b/i); if (k) { const d = readDate(r, today); if (d) out.moveDate = d; } }
  Object.assign(out, { beds: readBeds(r), baths: readBaths(r) });
  if (!out.nextDate) { const d = readDate(r, today); if (d) { out.nextDate = d; step ||= 'Follow up'; } }
  if (out.type === 'sell' || out.type === 'landlord') out.area = readAddress(r);
  Object.assign(out, readMoney(r, out.type));
  out.area = [out.area, readAreas(r)].filter(Boolean).join(', ');
  if (!out.type && out.budget) out.type = out.budget >= 100000 ? 'buy' : out.budget >= 1000 && out.budget <= 15000 ? 'lease' : '';
  out.nextStep = step;
  out.needs = r.left.split(new RegExp(`[${GONE},.]+`)).map(x => x.replace(/^(?:\s|\b(?:he|she|they|and|is|who|also|wants?|needs?|looking|for|to|a|an|the|with|in|rent|rental|renting|lease|buy|buying|sell|selling|buyer|tenant|landlord|budget|up|home|house|place)\b)+/i, '').replace(/\b(?:and|for|with|in|a|to|the|budget|is)\s*$/i, '').trim()).filter(x => x.length > 2 && !COMMON.has(x.toLowerCase())).map((x, i) => (i ? x : cap(x))).join(', ');
  return { act: 'add', lead: Object.fromEntries(Object.entries(out).filter(([, v]) => v)) };
}

function leadChange(text, people, isNote, today, raw) {
  const l = people[0], r = reader(text), patch = {};
  const talked = /\b(?:talked|spoke|spoken|called|met|texted|messaged|emailed|chatted|he said|she said|they said)\b/i.test(text), missed = /\b(?:no answer|didn't (?:answer|pick up)|did not (?:answer|pick up)|voicemail)\b/i.test(text);
  // "Follow up Marcus Friday" is only a next step. Anything longer is kept as a note too
  const parts = text.split(/[,.]\s*|\s+(?:and|then|so)\s+(?=(?:i(?:'ll| will)|remind|call|text|email|send|follow|meet|message|book|share|ask)\b)|\s+(?=(?:call|text|email|message|send|follow up with|follow up) (?:him|her|them|back)\b|try again\b)/i).filter(Boolean);
  const stepAt = parts.findIndex(p => { if (!ACTION.test(p)) return false; const q = reader(p); return !!readDate(q, today); });
  let only = false;
  if (stepAt >= 0) {
    const q = reader(parts[stepAt]); patch.nextDate = readDate(q, today); readTime(q);
    patch.nextStep = stepFrom(strip(q.left.replace(new RegExp(GONE, 'g'), ' '), l)) || 'Follow up';
    only = parts.length === 1;
    r.take(new RegExp(esc(parts[stepAt])));
  } else if (!isNote && parts.length === 1 && /^(?:call|text|message|whatsapp|email|follow[ -]up)\b/i.test(text)) {
    only = true; patch.nextDate = today; patch.nextStep = stepFrom(strip(text, l)) || 'Follow up';   // no day said, so today. He sees it before saving
  }
  if (!only) {
    patch.phone = readPhone(r); patch.email = readEmail(r); patch.beds = readBeds(r); patch.baths = readBaths(r);
    const type = readType(r.left); if (type && !l.type) patch.type = type;
    if (/\bmov(?:e|ing)\b/i.test(r.left)) { const d = readDate(r, today); if (d) patch.moveDate = d; }
    if (!patch.nextDate && /\bfollow[- ]?up\b/i.test(r.left)) { const d = readDate(r, today); if (d) { patch.nextDate = d; patch.nextStep = 'Follow up'; } }
    readAddress(r); readTime(r); r.take(/\b(?:unit|suite|apartment|number) \d+\b/i);
    // A price in a story ("offer accepted at 3400") is not the budget
    if (/\b(?:budget|up to|max(?:imum)?|under|below|around|between|afford|can (?:do|pay|go)|pre-?approved|wants?|looking|needs?)\b/i.test(r.left) && !/\b(?:accepted|offered|signed|closed at|listed|asking)\b/i.test(r.left)) Object.assign(patch, readMoney(r, type || l.type));
     patch.area = readAreas(r);
    if (l.stage === 'new' && talked && !missed) patch.stage = 'contacted';
  }
  let note = only ? '' : tidy(raw);
  if (isNote) note = tidy(strip(raw.replace(FILLER, '').trim().replace(/^(?:please )?(?:add |make |write )?(?:a )?note\b(?: (?:for|on|to|about|that))?/i, ''), l)).replace(/^(?:that|saying|says|:) /i, '');
  return { act: 'lead', people, patch: Object.fromEntries(Object.entries(patch).filter(([, v]) => v)), note: cap(note), talked: talked && !missed };
}

/** The words for one change on the check screen */
export const FIELD = { phone: 'Phone', email: 'Email', type: 'Type', budgetMin: 'Budget from', budget: 'Budget up to', beds: 'Beds', baths: 'Baths', area: 'Areas', moveDate: 'Move-in date', stage: 'Stage' };
