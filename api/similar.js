// api/similar.js
// Returns similar active listings for the detail page "You may also like" row.
// GET /api/similar?city=Oakville&type=Detached&price=1489000&exclude=LISTING_KEY&tx=For+Sale

import { realPrice } from '../lib/price.js';

const RESO_BASE = 'https://query.ampre.ca/odata/Property';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).end();

  const token = process.env.TRREB_IDX_TOKEN || process.env.TRREB_TOKEN;
  if (!token) return res.status(500).json({ error: 'TRREB token not configured' });

  const text  = v => String(Array.isArray(v) ? v[0] : v || '').trim().slice(0, 100);
  const city  = text(req.query.city), type = text(req.query.type), exclude = text(req.query.exclude);
  const price = parseInt(text(req.query.price), 10);
  const limit = Math.min(Math.max(parseInt(text(req.query.limit), 10) || 4, 1), 8);
  const q     = v => `'${v.replace(/'/g, "''")}'`;

  const filters = [
    'InternetEntireListingDisplayYN eq true',
    "StandardStatus eq 'Active'",
    `TransactionType eq ${text(req.query.tx) === 'For Lease' ? "'For Lease'" : "'For Sale'"}`,
    realPrice(),
  ];
  if (city)  filters.push(`City eq ${q(city)}`);
  if (type)  filters.push(`startswith(PropertySubType,${q(type)})`);   // TRREB stores 'Semi-Detached ' with a space
  if (price > 0) filters.push(`ListPrice ge ${Math.floor(price * 0.75)}`, `ListPrice le ${Math.ceil(price * 1.30)}`);
  if (/^[A-Za-z0-9-]+$/.test(exclude)) filters.push(`ListingKey ne '${exclude}'`);

  const select = [
    'ListingKey','ListingId','ListPrice','TransactionType',
    'UnparsedAddress','StreetNumber','StreetName','City','PostalCode',
    'BedroomsTotal','BedroomsAboveGrade','BedroomsBelowGrade','BathroomsTotalInteger','LivingAreaRange',
    'PropertyType','PropertySubType','DaysOnMarket',
    'InternetEntireListingDisplayYN','ListAgentFullName','ListOfficeName',
  ].join(',');

  const qs = [
    `$filter=${encodeURIComponent(filters.join(' and '))}`,
    `$top=${limit}`,
    `$orderby=${encodeURIComponent('ModificationTimestamp desc')}`,
    `$select=${encodeURIComponent(select)}`,
  ].join('&');
  const apiUrl = `${RESO_BASE}?${qs}`;

  try {
    const upstream = await fetch(apiUrl, {
      headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' },
    });
    if (!upstream.ok) return res.status(502).json({ error: 'Similar homes are unavailable right now' });
    const data = await upstream.json();
    const listings = (data.value || []).filter(l => l.InternetEntireListingDisplayYN === true)
      .map(l => ({ ...l, PropertySubType: (l.PropertySubType || '').trim() }));
    return res.status(200).json({ listings });
  } catch (err) {
    return res.status(500).json({ error: 'Similar homes are unavailable right now' });
  }
}
