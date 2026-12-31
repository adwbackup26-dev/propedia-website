// Shared by the /api functions. Keys stay on the server.

import { isFakePrice } from './price.js';

const BASE = 'https://query.ampre.ca/odata';

export const idxToken = () => process.env.TRREB_IDX_TOKEN || process.env.TRREB_TOKEN;
export const isKey    = k => typeof k === 'string' && /^[A-Za-z0-9-]{3,40}$/.test(k);

/** Ask TRREB. params is a list like ['$top', 50]. Built by hand: TRREB rejects URLSearchParams. */
export async function odata(resource, params, token = idxToken()) {
  const qs = params.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
  const r = await fetch(`${BASE}/${resource}?${qs}`, {
    headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json', 'OData-MaxVersion': '4.0', 'OData-Version': '4.0' },
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) {
    console.error(`[trreb] ${resource} ${r.status}`, (await r.text()).slice(0, 300));
    throw Object.assign(new Error('TRREB error'), { status: r.status });
  }
  return r.json();
}

const LISTING_FIELDS = [
  'ListingKey', 'ListingId', 'StandardStatus', 'TransactionType', 'ListPrice', 'OriginalListPrice',
  'UnparsedAddress', 'StreetNumber', 'StreetName', 'UnitNumber', 'City', 'StateOrProvince', 'PostalCode',
  'BedroomsTotal', 'BathroomsTotalInteger', 'PropertyType', 'PropertySubType', 'YearBuilt', 'ParkingTotal',
  'LivingAreaRange', 'OriginalEntryTimestamp', 'ModificationTimestamp', 'ListAgentFullName', 'ListOfficeName',
  'PublicRemarks', 'Latitude', 'Longitude', 'InternetEntireListingDisplayYN',
].join(',');
// For the monthly cost estimate. Asked for with the rest, but a home must still open if TRREB refuses one of them.
const COST_FIELDS = ['TaxAnnualAmount', 'AssociationFee', 'Basement', 'BedroomsAboveGrade', 'BedroomsBelowGrade'].join(',');

/**
 * One listing, safe to show publicly → { status, listing }.
 * status: 200 found, 403 the seller chose not to show it online, 404 not found, 502 TRREB is down.
 * Sold and leased homes come back with no price at all: that needs a verified login.
 */
export async function getListing(key) {
  // Public pages use the IDX feed. The VOW feed is only a fallback so a sold home still
  // opens; its sold price and date are never requested.
  const tokens = [idxToken(), process.env.TRREB_VOW_TOKEN].filter(Boolean);
  let failed = !tokens.length, listing = null;
  for (const token of tokens) {
    try {
      const ask = fields => odata('Property', [['$filter', `ListingKey eq '${key}'`], ['$top', 1], ['$select', fields]], token);
      const d = await ask(`${LISTING_FIELDS},${COST_FIELDS}`).catch(e => { if (e.status === 400) return ask(LISTING_FIELDS); throw e; });
      listing = d.value?.[0] || null;
      if (listing) break;
    } catch { failed = true; }
  }
  if (!listing) return { status: failed ? 502 : 404, listing: null };
  return safe(listing);
}

/** The last check before a home leaves the server. Every home must pass through here. */
function safe(listing) {
  if (listing.InternetEntireListingDisplayYN === false) return { status: 403, listing: null };
  if (isFakePrice(listing)) return { status: 404, listing: null };   // $1 homes are never shown
  listing.PropertySubType = (listing.PropertySubType || '').trim();   // TRREB sends 'Semi-Detached '
  // Second lock: even if someone adds a price field to the list above, it cannot leave for a sold home
  if (listing.StandardStatus === 'Closed') for (const f of Object.keys(listing)) if (/price|close/i.test(f)) delete listing[f];
  return { status: 200, listing };
}

/** Several homes in one call, with the same rules as getListing → { key: { status, listing } } */
export async function getListings(keys) {
  const out = {}, failed = new Set();
  const tokens = [idxToken(), process.env.TRREB_VOW_TOKEN].filter(Boolean);
  if (!tokens.length) keys.forEach(k => failed.add(k));
  for (const token of tokens) {
    const left = keys.filter(k => !out[k]);
    if (!left.length) break;
    try {
      const ask = fields => odata('Property', [['$filter', left.map(k => `ListingKey eq '${k}'`).join(' or ')], ['$top', left.length], ['$select', fields]], token);
      const d = await ask(`${LISTING_FIELDS},${COST_FIELDS}`).catch(e => { if (e.status === 400) return ask(LISTING_FIELDS); throw e; });
      for (const l of d.value || []) out[l.ListingKey] = safe(l);
    } catch { left.forEach(k => failed.add(k)); }
  }
  for (const k of keys) out[k] ||= { status: failed.has(k) ? 502 : 404, listing: null };
  return out;
}

/**
 * Photos, best first. TRREB stores each one in several sizes, marked at the end of MediaKey:
 * nothing = full size (up to 3840px), -l large, -m medium (960px), -t tiny, -nw without watermark.
 */
export async function getPhotos(key) {
  const d = await odata('Media', [
    ['$filter', `ResourceRecordKey eq '${key}' and ResourceName eq 'Property'`],
    ['$orderby', 'ModificationTimestamp desc,MediaKey'],
    ['$top', 200],
    ['$select', 'MediaKey,MediaURL,Order,PreferredPhotoYN,MediaCategory'],
  ]);
  const rows = (d.value || []).filter(m => m.MediaCategory === 'Photo' && m.MediaURL);
  const url  = new Map(rows.map(m => [m.MediaKey, m.MediaURL]));
  return rows
    .filter(m => !/-(l|m|nw|t)$/.test(m.MediaKey))
    .sort((a, b) => (b.PreferredPhotoYN === true) - (a.PreferredPhotoYN === true) || (a.Order || 999) - (b.Order || 999))
    .map(m => {
      const medium = url.get(`${m.MediaKey}-m`) || url.get(`${m.MediaKey}-l`) || m.MediaURL;
      return { url: m.MediaURL, large: url.get(`${m.MediaKey}-l`) || m.MediaURL, thumb: medium, tiny: url.get(`${m.MediaKey}-t`) || medium };
    });
}
