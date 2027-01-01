// The curated lists at propedia.ca/finds. Used by the site and the server.
// A list is a search, not a fixed set of homes: new homes join by themselves, and sold or leased ones leave.
// To add a list, add it here. filters use the same names as /api/listings.

const PEEL_HALTON = 'Mississauga|Brampton|Caledon|Oakville|Burlington|Milton|Halton Hills';
const freehold = (city, maxPrice) => ({ transactionType: 'For Sale', structures: 'Freehold', city, maxPrice: String(maxPrice - 1) });   // "under" leaves out the exact price

export const PRICE_FINDS = [
  { slug: 'mississauga-freeholds', price: 800000, place: 'Mississauga', title: 'Freeholds under $800,000 in Mississauga', short: 'Freehold homes in Mississauga',
    why: 'You own the house and the land under it. Detached, semi-detached and freehold townhouses, no condos.', filters: freehold('Mississauga', 800000) },
  { slug: 'brampton-freeholds', price: 700000, place: 'Brampton', title: 'Freeholds under $700,000 in Brampton', short: 'Freehold homes in Brampton',
    why: 'A house of your own in Brampton with a price that starts with a six, or less. No condos.', filters: freehold('Brampton', 700000) },
  { slug: 'peel-halton-freeholds', price: 600000, place: 'Peel and Halton', title: 'Freeholds under $600,000 in Peel and Halton', short: 'Freehold homes in Peel and Halton',
    why: 'Very few houses are priced this low between Mississauga and Halton Hills. Here is every one of them.', filters: freehold(PEEL_HALTON, 600000) },
];

// High schools in the top quarter of Ontario (rank 186 or better of 747) in the Fraser Institute's Report Card on
// Ontario's Secondary Schools 2025. Checked December 31, 2026. French-language and private schools are left out,
// because where you live does not decide who gets in. The scores themselves are not copied here: they are the institute's.
// community: the TRREB neighbourhood around the school. It is not the school's official zone, and the page says so.
const near = (slug, school, city, area, community, note) => ({ slug, school, city, area, note, title: `Homes near ${school}`,
  why: `All prices, for sale and for lease, in ${area}, ${city}.`, filters: { transactionType: 'For Sale', city, community } });
export const SCHOOL_FINDS = [
  near('john-fraser', 'John Fraser and St. Aloysius Gonzaga', 'Mississauga', 'Central Erin Mills', 'Central Erin Mills'),
  near('the-woodlands', 'The Woodlands School', 'Mississauga', 'Erindale', 'Erindale'),
  near('st-joseph', 'St. Joseph Secondary School', 'Mississauga', 'East Credit', 'East Credit'),
  near('st-francis-xavier', 'St. Francis Xavier Secondary School', 'Mississauga', 'Hurontario', 'Hurontario'),
  near('st-marcellinus', 'St. Marcellinus Secondary School', 'Mississauga', 'Meadowvale Village', 'Meadowvale Village'),
  near('streetsville', 'Streetsville Secondary School', 'Mississauga', 'Streetsville', 'Streetsville'),
  near('lorne-park', 'Lorne Park Secondary School', 'Mississauga', 'Lorne Park', 'Lorne Park'),
  near('port-credit', 'Port Credit Secondary School', 'Mississauga', 'Mineola', 'Mineola'),
  near('north-park', 'North Park Secondary School', 'Brampton', 'Westgate', 'Westgate'),
  near('mayfield', 'Mayfield Secondary School', 'Caledon', 'Rural Caledon', 'Rural Caledon'),
  near('iroquois-ridge', 'Iroquois Ridge High School', 'Oakville', 'Wedgewood Creek and Joshua Creek', '1018 - WC Wedgewood Creek|1009 - JC Joshua Creek'),
  near('abbey-park', 'Abbey Park and St. Ignatius of Loyola', 'Oakville', 'Glen Abbey', '1007 - GA Glen Abbey'),
  near('oakville-trafalgar', 'Oakville Trafalgar High School', 'Oakville', 'Ford and Morrison', '1006 - FD Ford|1011 - MO Morrison'),
  near('white-oaks', 'White Oaks Secondary School', 'Oakville', 'College Park', '1003 - CP College Park'),
  near('garth-webb', 'Garth Webb Secondary School', 'Oakville', 'West Oak Trails and Westmount', '1022 - WT West Oak Trails|1019 - WM Westmount'),
  near('blakelock', 'Thomas A. Blakelock High School', 'Oakville', 'West Oakville', '1020 - WO West'),
  near('nelson', 'Nelson High School', 'Burlington', 'Shoreacres', 'Shoreacres'),
  near('corpus-christi', 'Corpus Christi Secondary School', 'Burlington', 'Orchard', 'Orchard'),
  near('hayden', 'Dr. Frank J. Hayden Secondary School', 'Burlington', 'Alton', 'Alton'),
  near('aldershot', 'Aldershot School', 'Burlington', 'LaSalle', 'LaSalle'),
  near('bishop-reding', 'Bishop Reding Secondary School', 'Milton', 'Dempsey', '1029 - DE Dempsey'),
  near('milton-district', 'Milton District High School', 'Milton', 'Old Milton', '1035 - OM Old Milton'),
  near('georgetown', 'Georgetown District High School', 'Halton Hills', 'Georgetown', 'Georgetown'),
];
export const SCHOOL_CITIES = [...new Set(SCHOOL_FINDS.map(f => f.city))];
export const FINDS = [...PRICE_FINDS, ...SCHOOL_FINDS];
export const findBySlug = slug => FINDS.find(f => f.slug === slug);
/** The search behind a list. homes: '1' leaves out land, farms, trailers, parking spaces and single rooms. */
export const searchFor = (f, tx) => ({ propertyType: 'Residential', homes: '1', sortBy: 'OriginalEntryTimestamp', sortDir: 'desc', ...f.filters, ...(tx ? { transactionType: tx } : {}) });

export const FINDS_META = {
  title: 'Hot Picks: curated homes in Peel and Halton | Propedia',
  description: 'Freeholds under $800,000, $700,000 and $600,000, and homes near highly rated high schools in Mississauga, Brampton, Oakville, Burlington, Milton and more. New homes join every day, sold ones leave.',
};
