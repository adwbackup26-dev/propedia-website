// Some homes are listed at $1 (or another placeholder) instead of a real price. Propedia never shows them.
// Offices and shops often give the rent per square foot, so for those only $1 or less counts as not real.
const SALE = 10000, RENT = 100;
const commercial = t => t === 'Commercial';

/** The rule as a TRREB filter. Give the kind of search when it is known: a shorter filter is quicker. */
export function realPrice(tx, type) {
  const home = tx === 'For Sale' ? `ListPrice ge ${SALE}` : tx === 'For Lease' ? `ListPrice ge ${RENT}`
    : `((TransactionType eq 'For Sale' and ListPrice ge ${SALE}) or (TransactionType ne 'For Sale' and ListPrice ge ${RENT}))`;
  if (commercial(type)) return 'ListPrice gt 1';
  return type ? home : `((PropertyType eq 'Commercial' and ListPrice gt 1) or (PropertyType ne 'Commercial' and ${home}))`;
}
/** The same rule for one home that is already loaded. Sold and leased homes have no price here, so they are never fake. */
export const isFakePrice = l => l.StandardStatus !== 'Closed' && l.ListPrice != null
  && (commercial(l.PropertyType) ? l.ListPrice <= 1 : l.ListPrice < (l.TransactionType === 'For Sale' ? SALE : RENT));
