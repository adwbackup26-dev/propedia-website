// Page titles and descriptions. Used by the server (link previews, Google) and the browser tab.

export const SITE = {
  title: 'Propedia | GTA homes for sale and lease',
  description: 'Search homes for sale and lease across the GTA. Operated by Anirudha Warhadpande, Salesperson, HomeLife Miracle Realty Ltd., Brokerage.',
  image: 'https://propedia.ca/images/share.png',
};

const money = n => `$${Math.round(n).toLocaleString('en-CA')}`;

export function listingMeta(l) {
  const lease   = l.TransactionType === 'For Lease';
  const closed  = l.StandardStatus === 'Closed';
  const full    = l.UnparsedAddress || [l.StreetNumber, l.StreetName, l.City].filter(Boolean).join(' ');
  const short   = full.split(',').slice(0, 2).map(t => t.trim()).join(', ');   // no postal code in the title
  const price   = !closed && l.ListPrice > 0 ? `${money(l.ListPrice)}${lease ? '/month' : ''}` : '';
  const state   = closed ? (lease ? 'Leased' : 'Sold') : lease ? 'For lease' : 'For sale';
  const facts   = [
    l.BedroomsTotal != null && `${l.BedroomsAboveGrade > 0 && l.BedroomsBelowGrade > 0 ? `${l.BedroomsAboveGrade}+${l.BedroomsBelowGrade}` : l.BedroomsTotal} bed`,
    l.BathroomsTotalInteger != null && `${l.BathroomsTotalInteger} bath`,
    l.PropertySubType && l.PropertySubType.replace('Att/Row/Townhouse', 'Townhouse'),
    l.LivingAreaRange && `${l.LivingAreaRange} sq ft`,
  ].filter(Boolean).join(', ');
  return {
    title: `${short} | ${price || state} | Propedia`,
    description: `${state}${facts ? `: ${facts}` : ''}. ${l.ListOfficeName ? `Listed by ${l.ListOfficeName}. ` : ''}Propedia is operated by Anirudha Warhadpande, Salesperson, HomeLife Miracle Realty Ltd., Brokerage.`,
    closed,
  };
}
