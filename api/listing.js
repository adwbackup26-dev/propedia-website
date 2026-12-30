// api/listing.js
// Vercel serverless function — fetches a single listing by ListingKey.
// Powers the /listing/:listingKey detail page.
//
// GET /api/listing?listingKey=XXXXXXXXXX
//
// Sold prices and sold dates are never returned here: they are VOW data and need a
// verified login, which the site does not have yet.
//
// Required env var: TRREB_IDX_TOKEN

const RESO_BASE = 'https://query.ampre.ca/odata/Property';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  // ── Auth check ───────────────────────────────────────────────────────────
  // Public pages use the IDX feed. The VOW feed is only a fallback so that a sold
  // home still opens; its sold price and date are never requested.
  const idxToken = process.env.TRREB_IDX_TOKEN || process.env.TRREB_TOKEN;
  const vowToken = process.env.TRREB_VOW_TOKEN;
  if (!idxToken && !vowToken) return res.status(500).json({ error: 'TRREB token not configured' });

  // ── Parse query params ───────────────────────────────────────────────────
  const { listingKey } = req.query;
  if (!/^[A-Za-z0-9-]{3,40}$/.test(listingKey || '')) return res.status(400).json({ error: 'A valid listingKey is required' });

  // ── Build $select for detail page ────────────────────────────────────────
  const select = [
    'ListingKey', 'ListingId', 'StandardStatus', 'TransactionType',
    'ListPrice', 'OriginalListPrice',
    'UnparsedAddress', 'StreetNumber', 'StreetName',
    'UnitNumber', 'City', 'StateOrProvince', 'PostalCode',
    'BedroomsTotal', 'BathroomsTotalInteger',
    'PropertyType', 'PropertySubType',
    'YearBuilt',
    'ParkingTotal',
    'LivingAreaRange',
    'OriginalEntryTimestamp', 'ModificationTimestamp',
    'ListAgentFullName', 'ListOfficeName',
    'PublicRemarks',
    'Latitude', 'Longitude',
    'InternetEntireListingDisplayYN',
  ].join(',');

  // ── Build OData query ────────────────────────────────────────────────────
  // The internet-display flag is checked in code after fetching.
  const filterString = `ListingKey eq '${listingKey}'`;
  const queryParts = [
    `$filter=${encodeURIComponent(filterString)}`,
    `$top=1`,
    `$select=${encodeURIComponent(select)}`,
  ];

  const url = new URL(`${RESO_BASE}?${queryParts.join('&')}`);

  // ── Proxy request to TRREB ───────────────────────────────────────────────
  const ask = token => fetch(url.toString(), {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/json',
      'OData-MaxVersion': '4.0',
      'OData-Version': '4.0',
    },
  });

  try {
    let listing = null;
    let failed  = 0;
    for (const token of [idxToken, vowToken].filter(Boolean)) {
      const upstream = await ask(token);
      if (!upstream.ok) {
        failed = upstream.status;
        console.error('[api/listing] TRREB error:', upstream.status, (await upstream.text()).slice(0, 300));
        continue;
      }
      listing = ((await upstream.json()).value || [])[0] || null;
      if (listing) break;
    }

    if (!listing) {
      return failed
        ? res.status(502).json({ error: 'Listing data is unavailable right now' })
        : res.status(404).json({ error: 'Listing not found' });
    }

    // Respect the seller's choice not to show the listing online, active or sold
    if (listing.InternetEntireListingDisplayYN === false) {
      return res.status(403).json({ error: 'Listing not authorised for display' });
    }

    listing.PropertySubType = (listing.PropertySubType || '').trim();   // TRREB sends 'Semi-Detached '

    // Sold homes: no prices of any kind leave the server
    if (listing.StandardStatus === 'Closed') {
      delete listing.ListPrice;
      delete listing.OriginalListPrice;
    }

    return res.status(200).json({ listing });

  } catch (err) {
    console.error('[api/listing] Fetch error:', err);
    return res.status(500).json({
      error: 'Failed to fetch listing',
    });
  }
}