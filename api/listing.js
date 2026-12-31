// GET /api/listing?listingKey=W1234567 → one listing for the detail and Compare pages.
// GET /api/listing?listingKeys=W1234567,N7654321 → { homes: { key: listing, or null when not available }, failed: [keys] }
// Sold prices and dates are never returned here. See lib/trreb.js.

import { LISTINGS_AT_ONCE } from '../lib/limits.js';
import { getListing, getListings, isKey } from '../lib/trreb.js';

const ERRORS = { 403: 'Listing not authorised for display', 404: 'Listing not found', 502: 'Listing data is unavailable right now' };

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const { listingKey, listingKeys } = req.query;
  if (listingKeys) {
    const keys = [...new Set(String(listingKeys).split(','))].filter(isKey).slice(0, LISTINGS_AT_ONCE);
    if (!keys.length) return res.status(400).json({ error: 'Valid listingKeys are required' });
    const all = await getListings(keys);
    return res.status(200).json({ homes: Object.fromEntries(keys.map(k => [k, all[k].listing])), failed: keys.filter(k => all[k].status === 502) });
  }
  if (!isKey(listingKey)) return res.status(400).json({ error: 'A valid listingKey is required' });
  const { status, listing } = await getListing(listingKey);
  return res.status(status).json(listing ? { listing } : { error: ERRORS[status] });
}
