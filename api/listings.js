import { pageBySize } from '../lib/sizes.js';
import { filterFor } from '../lib/filter.js';
import { odata } from '../lib/trreb.js';
import { lookWider } from '../lib/findhomes.js';
import { PRICE_FINDS, SCHOOL_FINDS, searchFor } from '../lib/finds.js';

const RESO_BASE = 'https://query.ampre.ca/odata/Property';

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
    const run = filter => (sortBy === 'Size' && propertyType !== 'Commercial'
      ? pageBySize(ask, filter, { top, skip, dir: sortDir === 'asc' ? 'asc' : 'desc' })
      : ask(filter, top, skip, orderBy));
    let data = await run(filterFor(req.query)), note;
    // Nothing for the address somebody typed: try the same building, the same street, then a close spelling
    if (!data.count && req.query.near) {
      const wider = await lookWider(req.query).catch(e => { console.error('[listings] wider:', e.message); return null; });
      if (wider) { note = wider.note; if (wider.query) data = await run(filterFor(wider.query)); }
    }
    const listings = data.value
      .filter(l => l.InternetEntireListingDisplayYN === true)
      .map(l => ({ ...l, PropertySubType: (l.PropertySubType || '').trim() }));

    return res.status(200).json({
      listings,
      total: data.count,
      page:  parseInt(page),
      limit: top,
      pages: Math.ceil(data.count / top),
      ...(note && { note }),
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
