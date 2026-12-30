// GET /api/listing?listingKey=W1234567 → one listing for the detail and Compare pages.
// Sold prices and dates are never returned here. See lib/trreb.js.

import { getListing, isKey } from '../lib/trreb.js';

const ERRORS = { 403: 'Listing not authorised for display', 404: 'Listing not found', 502: 'Listing data is unavailable right now' };

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  const { listingKey } = req.query;
  if (!isKey(listingKey)) return res.status(400).json({ error: 'A valid listingKey is required' });
  const { status, listing } = await getListing(listingKey);
  return res.status(status).json(listing ? { listing } : { error: ERRORS[status] });
}
