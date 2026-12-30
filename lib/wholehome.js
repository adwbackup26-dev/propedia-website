// "Entire home only" for rentals: leaves out homes where only a floor, a basement or a room is for lease.
// TRREB's own answer (PortionPropertyLease) is not in the public IDX feed, only in the VOW feed for
// registered users, so it must not be used here. This uses public details instead: the kind of home,
// the unit name and the description. Checked against about 870 rentals on December 30, 2026.
// It is a good guide, not a guarantee, and the filter says so.

// TRREB ignores capitals in contains(), and homes with no unit name pass a "not contains".
const UNIT_WORDS = ['bsm', 'bas', 'low', 'upp', 'upstairs', 'main', 'floor', 'level', 'lvl', '1st', '2nd', '3rd', 'third', 'room', 'rear', 'front', 'garden', 'laneway', 'coach'];
const SPLIT_KINDS = ['Duplex', 'Triplex', 'Fourplex', 'Multiplex', 'Upper Level', 'Lower Level', 'Shared Room', 'Room', 'Store W Apt', 'Parking Space', 'Locker'];

export const wholeHomeFilters = () => [
  ...SPLIT_KINDS.map(k => `not startswith(PropertySubType,'${k}')`),
  ...UNIT_WORDS.map(w => `not contains(UnitNumber,'${w}')`),
  // A house with any unit name is one part of that house. Townhouses do have real unit numbers.
  "(UnitNumber eq null or not (PropertySubType eq 'Detached' or startswith(PropertySubType,'Semi-Detached') or PropertySubType eq 'Link'))",
];

const PART = [
  /\b(basement|bsmt)\b (is |will be |are )?(currently |already )?(not (included|part)|excluded|rented|leased|tenanted|occupied|separately)/i,
  /\b(exclud\w*|without|not includ\w*|except)\b[^.]{0,25}\b(basement|bsmt)\b/i,
  /\b(legal|bright|spacious|bedroom|bath|bachelor|studio|new|renovated|walk-?out|this|our)\s+(basement|bsmt|lower[- ]level|upper[- ]level|main[- ]floor)\s+(apartment|unit|suite|for (rent|lease))\b/i,
  /\b(legal|bedroom|bath|bachelor)\s+(basement|bsmt|lower[- ]level)\s+(in|opportunity|with)\b/i,
  /\b(basement|bsmt|lower|upper|main)([- ](floor|level))? (unit|only|portion)\b/i,
  /\b(main|ground)([- ](floor|level))?s? ?(and|&|\+|\/) ?(upper|second|2nd)([- ](floor|level))?s? ?(only|unit|for (rent|lease))\b/i,
  /\b(lower level|basement|bsmt|upper level|main floor)\b[^.]{0,20}\b(separately|own|another|other) (tenant|rented|leased)/i,
  /\b(basement|upstairs|downstairs|upper|lower) (level )?tenants?\b/i,
  /\b[2-8]\d ?% ?(of |share|for )?[^.]{0,20}\b(utilit|hydro|gas|water|bills)/i,
  /\b(utilit\w*|hydro)\b[^.]{0,25}\b[2-8]\d ?%/i,
  /\bshared (laundry|kitchen|bathroom|washroom)\b/i,
  /\broom for (rent|lease)\b/i,
];
/** True when the description itself says that only part of the home is for lease. */
export const saysPartOnly = remarks => PART.some(re => re.test(remarks || ''));
