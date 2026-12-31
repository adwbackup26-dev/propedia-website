import { minSizeFilter, pageBySize } from '../lib/sizes.js';
import { realPrice } from '../lib/price.js';
import { odata } from '../lib/trreb.js';
import { PRICE_FINDS, SCHOOL_FINDS, searchFor } from '../lib/finds.js';

const RESO_BASE = 'https://query.ampre.ca/odata/Property';

const NOT_HOMES = ['Vacant Land', 'Farm', 'Modular Home', 'MobileTrailer', 'Parking Space', 'Locker', 'Room', 'Shared Room'];

/** The visitor's choices as one TRREB filter */
function filterFor(query) {
  const {
    transactionType = 'For Sale',
    propertyType    = '',
    minPrice        = '',
    maxPrice        = '',
    beds            = '',   // one or more choices: '2,3,4+' is 2, 3, or 4 and up
    baths           = '',   // '2,3+'
    parking         = '',   // '1,2'
    entire          = '',   // '1' with For Lease: the whole home, not one floor or the basement
    minSize         = '',   // square feet, counted from the lower number of the range
    structures      = '',
    propertySubType = '',
    city            = '',   // several can be given: 'Ajax|Whitby'
    community       = '',   // exact TRREB CityRegion values: 'Rouge E10|Rouge E11'
    near            = '',   // free text: street name or community
    postalCode      = '',
    search          = '',   // exact street name, without Street/Road/Avenue
    cross           = '',   // both streets of an intersection: 'Yonge|Bloor'
    homes           = '',   // '1' leaves out land, farms, trailers, parking spaces and single rooms
  } = Object.fromEntries(Object.entries(query).map(([k, v]) => [k, String(Array.isArray(v) ? v[0] : v).slice(0, 700)]));

  // Text inside a TRREB filter: a single quote is written as two
  const q     = v => `'${v.replace(/'/g, "''")}'`;
  const num   = v => { const n = parseInt(v, 10); return Number.isFinite(n) && n >= 0 ? n : null; };
  const parts = v => v.split('|').map(t => t.trim()).filter(Boolean).slice(0, 30);
  // TRREB finds nothing when a value contains an apostrophe, even an escaped one, so
  // "Fletcher's Meadow" is matched by its pieces: contains 'Fletcher' and contains 's Meadow'
  const has   = (field, v) => {
    const bits = v.split(/['\u2018\u2019]/).map(b => b.trim()).filter(b => b.length > 1);
    return bits.length ? `(${bits.map(b => `contains(${field},${q(b)})`).join(' and ')})` : "StandardStatus eq 'None'";
  };
  const is    = (field, v) => (/['\u2018\u2019]/.test(v) ? has(field, v) : `${field} eq ${q(v)}`);
  const anyOf = clauses => (clauses.length > 1 ? `(${clauses.join(' or ')})` : clauses[0]);

  const filters = [
    'InternetEntireListingDisplayYN eq true',
    "StandardStatus eq 'Active'",
    transactionType === 'For Lease'
      ? "TransactionType eq 'For Lease'"
      : "TransactionType eq 'For Sale'",
  ];

  // TRREB PropertyType values: 'Residential Freehold', 'Residential Condo & Other', 'Commercial'
  if (propertyType === 'Residential') {
    filters.push("(PropertyType eq 'Residential Freehold' or PropertyType eq 'Residential Condo & Other')");
  } else if (propertyType === 'Commercial') {
    filters.push("PropertyType eq 'Commercial'");
  }

  filters.push(realPrice(transactionType === 'For Lease' ? 'For Lease' : 'For Sale', propertyType));
  if (homes === '1') filters.push(...NOT_HOMES.map(t => `PropertySubType ne '${t}'`));
  if (num(minPrice) !== null)   filters.push(`ListPrice ge ${num(minPrice)}`);
  if (num(maxPrice) !== null)   filters.push(`ListPrice le ${num(maxPrice)}`);
  const picks = (v, test) => {
    const list = v.split(',').map(t => t.trim()).filter(t => /^\d\+?$/.test(t)).slice(0, 8);
    if (list.length) filters.push(anyOf(list.map(t => test(t[0], t.endsWith('+') ? 'ge' : 'eq'))));
  };
  // TRREB's total counts a "3+1" home as 4. People call it a 3 bedroom, so the main bedrooms are
  // matched first. The total is used only when all the bedrooms are below ground (basement units).
  picks(beds,    (n, op) => `(BedroomsAboveGrade ${op} ${n} or ((BedroomsAboveGrade eq null or BedroomsAboveGrade eq 0) and BedroomsTotal ${op} ${n}))`);
  picks(baths,   (n, op) => `BathroomsTotalInteger ${op} ${n}`);
  picks(parking, (n, op) => `ParkingTotal ${op} ${n}`);   // garage and driveway together
  // The same answer REALM uses. No space after "p:", or TRREB says the address is malformed.
  // The public feed can search this field but does not send its value back.
  if (entire === '1' && transactionType === 'For Lease' && propertyType !== 'Commercial') {
    filters.push("PortionPropertyLease/any(p:p eq 'Entire Property')");
  }
  if (num(minSize) && propertyType !== 'Commercial') { const big = minSizeFilter(num(minSize)); if (big) filters.push(big); }
  // Prefix match is needed for Toronto district codes and places like 'London North'.
  // These names are also the start of a different municipality, so they must match exactly.
  const EXACT = ['king', 'brock', 'hamilton', 'guelph', 'tay', 'tiny', 'midland', 'essa'];
  const cities = parts(city);
  if (cities.length) filters.push(anyOf(cities.map(c => (EXACT.includes(c.toLowerCase()) ? `City eq ${q(c)}` : `startswith(City,${q(c)})`))));
  const communities = parts(community);
  if (communities.length) filters.push(anyOf(communities.map(c => is('CityRegion', c))));
  if (near)       filters.push(`(${has('StreetName', near)} or ${has('CityRegion', near)})`);
  if (postalCode) filters.push(`startswith(PostalCode,${q(postalCode.replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 3))})`);
  if (search)     filters.push(`(${is('StreetName', search)} or startswith(StreetName,${q(search + ' ')}))`);
  for (const st of parts(cross).slice(0, 2)) filters.push(has('CrossStreet', st));

  // Home types. These are the exact values TRREB returned on December 29, 2026.
  // 'Semi-Detached ' has a trailing space in TRREB, so it is matched by its start.
  if (structures) {
    const TYPES = {
      'Detached':      "PropertySubType eq 'Detached'",
      'Semi-Detached': "startswith(PropertySubType,'Semi-Detached')",
      'Townhouse':     "(PropertySubType eq 'Att/Row/Townhouse' or PropertySubType eq 'Condo Townhouse')",
      'Condo':         "(PropertySubType eq 'Condo Apartment' or PropertySubType eq 'Co-op Apartment' or PropertySubType eq 'Co-Ownership Apartment' or PropertySubType eq 'Leasehold Condo')",
    };
    const list     = structures.split(',').map(t => t.trim());
    const freehold = list.includes('Freehold');
    const houses   = ['Detached', 'Semi-Detached', 'Townhouse'].filter(t => list.includes(t)).map(t => TYPES[t]);
    const clauses  = [];
    // 'Freehold' with 'Townhouse' means freehold townhouses, not every freehold home
    if (freehold)           clauses.push(houses.length ? `(PropertyType eq 'Residential Freehold' and ${anyOf(houses)})` : "PropertyType eq 'Residential Freehold'");
    else                    clauses.push(...houses);
    if (list.includes('Condo')) clauses.push(TYPES.Condo);
    if (clauses.length) filters.push(anyOf(clauses));
  } else if (propertySubType) {
    filters.push(`startswith(PropertySubType,${q(propertySubType)})`);
  }
  return filters.join(' and ');
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const token = process.env.TRREB_IDX_TOKEN || process.env.TRREB_TOKEN;
  if (!token) return res.status(500).json({ error: 'No token' });

  if (req.query.counts === 'finds') return findCounts(res);

  const { page = '1', limit = '20', sortBy = 'ModificationTimestamp', sortDir = 'desc', propertyType = '' } = req.query;
  const top  = Math.min(parseInt(limit) || 20, 50);
  const skip = (Math.max(parseInt(page) || 1, 1) - 1) * top;

  const select = [
    'ListingKey', 'ListingId', 'StandardStatus', 'TransactionType',
    'ListPrice', 'OriginalListPrice',
    'UnparsedAddress', 'StreetNumber', 'StreetName', 'UnitNumber',
    'City', 'StateOrProvince', 'PostalCode',
    'BedroomsTotal', 'BedroomsAboveGrade', 'BedroomsBelowGrade', 'BathroomsTotalInteger',
    'PropertyType', 'PropertySubType',
    'LivingAreaRange', 'OriginalEntryTimestamp', 'CityRegion',
    'InternetEntireListingDisplayYN',
    'ListAgentFullName', 'ListOfficeName',
    'ModificationTimestamp',
    'Latitude', 'Longitude',
    'ParkingTotal',
  ].join(',');

  const SORTS   = ['ModificationTimestamp', 'OriginalEntryTimestamp', 'ListPrice'];
  const orderBy = `${SORTS.includes(sortBy) ? sortBy : SORTS[0]} ${sortDir === 'asc' ? 'asc' : 'desc'}`;

  const ask = async (filter, n, from, order) => {
    const qs = [
      `$filter=${encodeURIComponent(filter)}`,
      `$top=${n}`,
      `$skip=${from}`,
      `$orderby=${encodeURIComponent(order)}`,
      `$select=${encodeURIComponent(select)}`,
      `$count=true`,
    ].join('&');
    const r = await fetch(`${RESO_BASE}?${qs}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
        'OData-MaxVersion': '4.0',
        'OData-Version': '4.0',
      },
    });
    if (!r.ok) {
      console.error('[listings] error:', r.status, (await r.text()).slice(0, 500));
      throw Object.assign(new Error('TRREB error'), { trreb: true });
    }
    const d = await r.json();
    return { value: d.value || [], count: d['@odata.count'] ?? (d.value || []).length };
  };

  try {
    const filter = filterFor(req.query);
    const data   = sortBy === 'Size' && propertyType !== 'Commercial'
      ? await pageBySize(ask, filter, { top, skip, dir: sortDir === 'asc' ? 'asc' : 'desc' })
      : await ask(filter, top, skip, orderBy);
    const listings = data.value
      .filter(l => l.InternetEntireListingDisplayYN === true)
      .map(l => ({ ...l, PropertySubType: (l.PropertySubType || '').trim() }));

    return res.status(200).json({
      listings,
      total: data.count,
      page:  parseInt(page),
      limit: top,
      pages: Math.ceil(data.count / top),
    });

  } catch (err) {
    if (err.trreb) return res.status(502).json({ error: 'Listings are unavailable right now' });
    console.error('[listings] fetch error:', err);
    return res.status(500).json({
      error: 'Failed to reach TRREB API',
    });
  }
}

// How many homes each curated list has now. Kept for 15 minutes, so a busy page does not ask TRREB again and again.
let kept = null;
async function findCounts(res) {
  if (!kept || Date.now() - kept.at > 15 * 60e3) {
    const jobs = [...PRICE_FINDS.map(f => [f, 'For Sale']), ...SCHOOL_FINDS.flatMap(f => [[f, 'For Sale'], [f, 'For Lease']])];
    const out = {}; let failed = 0;
    const work = async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const [f, tx] = job;
        try {
          const d = await odata('Property', [['$filter', filterFor(searchFor(f, tx))], ['$top', 1], ['$select', 'ListingKey'], ['$count', 'true']]);
          (out[f.slug] ||= {})[tx === 'For Lease' ? 'lease' : 'sale'] = d['@odata.count'];
        } catch { failed += 1; }
      }
    };
    await Promise.all(Array.from({ length: 8 }, work));
    if (failed) return res.status(200).json({ counts: { ...kept?.counts, ...out } });   // show what we have, try again next time
    kept = { at: Date.now(), counts: out };
  }
  return res.status(200).json({ counts: kept.counts });
}
