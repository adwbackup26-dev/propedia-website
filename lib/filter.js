// Turns a visitor's search into a TRREB filter. Used by the listings page and the email alerts.
import { realPrice } from './price.js';
import { minSizeFilter } from './sizes.js';

const NOT_HOMES = ['Vacant Land', 'Farm', 'Modular Home', 'MobileTrailer', 'Parking Space', 'Locker', 'Room', 'Shared Room'];

/** The visitor's choices as one TRREB filter */
export function filterFor(query) {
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
    number          = '',   // house number, with near as its street
    unit            = '',   // unit number, only with a house number
    streetOnly      = '',   // '1': near is a street, never a community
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
  if (near && (number || streetOnly)) filters.push(has('StreetName', near));
  else if (near)  filters.push(`(${has('StreetName', near)} or ${has('CityRegion', near)})`);
  if (near && number)         filters.push(`StreetNumber eq ${q(number.toUpperCase())}`);
  if (near && number && unit) filters.push(`UnitNumber eq ${q(unit)}`);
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
