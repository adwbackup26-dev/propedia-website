// ─── Formatting utilities ──────────────────────────────────────────────────

/**
 * Format a dollar amount for display.
 * $1,250,000 → "$1.25M"   |   $849,900 → "$849,900"
 */
export function formatPrice(amount) {
  if (!amount && amount !== 0) return '—';
  return `$${amount.toLocaleString('en-CA')}`;
}

/**
 * Extract the best available photo URL from a RESO Media array.
 */
export function getPrimaryPhoto(media) {
  if (!media || media.length === 0) return null;
  // RESO spec: Order is 1-based; prefer Order === 1
  const sorted = [...media].sort((a, b) => (a.Order ?? 999) - (b.Order ?? 999));
  return sorted[0]?.MediaURL || null;
}

/**
 * Format full street address from RESO fields.
 */
export function formatAddress(listing) {
  if (listing.UnparsedAddress) return listing.UnparsedAddress;
  const parts = [
    listing.StreetNumber,
    listing.StreetDirPrefix,
    listing.StreetName,
    listing.StreetSuffix,
    listing.UnitNumber ? `Unit ${listing.UnitNumber}` : null,
  ].filter(Boolean);
  return parts.join(' ') || 'Address unavailable';
}

/**
 * City + Province + Postal for the subtitle line.
 */
export function formatCityLine(listing) {
  return [listing.City, 'ON', listing.PostalCode].filter(Boolean).join(', ');
}

/**
 * Format days on market with context label.
 * < 7   → "New"
 * 7–30  → "X days"
 * > 30  → "X days — over avg"
 */
export function formatDOM(days) {
  if (days === null || days === undefined) return null;
  if (days <= 0) return 'New';
  if (days <= 6) return `${days}d`;
  if (days <= 30) return `${days} days`;
  return `${days} days`;
}

export function domIsHigh(days, avgDays = 28) {
  return days > avgDays;
}

/** Whole days since the listing was first entered, or null if TRREB gives no date. */
export function daysListed(listing) {
  const t = new Date(listing?.OriginalEntryTimestamp || NaN).getTime();
  return Number.isNaN(t) ? null : Math.max(0, Math.floor((Date.now() - t) / 86400000));
}

/** Date the listing was first entered. Never use ModificationTimestamp for this. */
export function listedDate(listing) {
  const d = new Date(listing?.OriginalEntryTimestamp || NaN);
  return Number.isNaN(d.getTime()) ? null
    : d.toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'America/Toronto' });
}

/**
 * Monthly mortgage payment. Canadian fixed-rate mortgages compound twice a year,
 * so the monthly rate is not simply the annual rate divided by 12.
 */
export function mortgagePayment(principal, annualRatePct, years) {
  if (!(principal > 0) || !(annualRatePct > 0) || !(years > 0)) return null;
  const r = Math.pow(1 + annualRatePct / 200, 1 / 6) - 1;
  const n = years * 12;
  return Math.round(principal * r / (1 - Math.pow(1 + r, -n)));
}

/**
 * Property type → human label.
 */
export function propertyTypeLabel(subType) {
  subType = (subType || '').trim();
  const map = {
    'Att/Row/Townhouse': 'Townhouse',
    'Condo Apartment': 'Condo',
    'Co-op Apartment': 'Co-op',
    'Co-Ownership Apartment': 'Co-ownership',
    'Store W Apt/Office': 'Mixed Use',
    'MobileTrailer': 'Mobile home',
    'Detached': 'Detached',
    'Semi-Detached': 'Semi-Detached',
    'Att/Row/Twnhouse': 'Townhouse',
    'Condo Apt': 'Condo',
    'Condo Townhouse': 'Condo Town',
    'Link': 'Link',
    'Co-Op Apt': 'Co-op',
    'Multiplex': 'Multiplex',
    'Store W/Apt/Offc': 'Mixed Use',
  };
  return map[subType] || subType || 'Residential';
}

/**
 * Compute a rough Match Score (0–100) based on user preferences
 * stored in localStorage after VOW signup.
 */
export function computeMatchScore(listing, prefs) {
  if (!prefs) return null;
  let score = 60; // base

  // Budget match (±20% of max)
  if (prefs.maxBudget && listing.ListPrice) {
    if (listing.ListPrice <= prefs.maxBudget) score += 15;
    else if (listing.ListPrice <= prefs.maxBudget * 1.1) score += 5;
    else score -= 15;
  }

  // Beds match
  if (prefs.minBeds && listing.BedroomsTotal >= prefs.minBeds) score += 10;
  else if (prefs.minBeds) score -= 10;

  // Area match
  if (prefs.areas && prefs.areas.length > 0) {
    const city = (listing.City || '').toLowerCase();
    const matched = prefs.areas.some(a => city.includes(a.toLowerCase()));
    if (matched) score += 15;
    else score -= 5;
  }

  return Math.min(100, Math.max(0, score));
}

/**
 * Format a match score for display ("94% Match").
 */
export function matchLabel(score) {
  if (score === null || score === undefined) return null;
  return `${score}% Match`;
}

/** TRREB's total counts a basement bedroom like any other. "3+1" is how listings are normally written. */
export const bedsText = l => (l.BedroomsAboveGrade > 0 && l.BedroomsBelowGrade > 0 ? `${l.BedroomsAboveGrade}+${l.BedroomsBelowGrade}` : `${l.BedroomsTotal}`);
