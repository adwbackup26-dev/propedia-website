// TEMPORARY, test branch only: which rental-portion and bedroom fields the feed accepts. Removed before publishing.
import { odata } from '../lib/trreb.js';
export default async function handler(req, res) {
  if (process.env.VERCEL_ENV === 'production') return res.status(404).end();
  const base = "InternetEntireListingDisplayYN eq true and StandardStatus eq 'Active'";
  const lease = `${base} and TransactionType eq 'For Lease' and (PropertyType eq 'Residential Freehold' or PropertyType eq 'Residential Condo & Other')`;
  const out = {};
  const run = async (name, params, pick) => { try { out[name] = pick(await odata('Property', params)); } catch (e) { out[name] = `ERR ${e.status || e.name}`; } };
  const n = d => d['@odata.count'];
  const count = f => [['$filter', f], ['$top', 1], ['$select', 'ListingKey'], ['$count', 'true']];
  await Promise.all([
    run('leases', count(lease), n),
    run('sample', [['$filter', lease], ['$top', 200], ['$orderby', 'ModificationTimestamp desc'], ['$select', 'ListingKey,PropertySubType,UnitNumber,PortionPropertyLease']], d => {
      const t = {}; for (const l of d.value) { const k = `${(l.PropertySubType || '').trim()} | ${JSON.stringify(l.PortionPropertyLease)}`; t[k] = (t[k] || 0) + 1; } return t; }),
    run('any_entire', count(`${lease} and PortionPropertyLease/any(p: p eq 'Entire Property')`), n),
    run('has_entire', count(`${lease} and PortionPropertyLease has 'Entire Property'`), n),
    run('eq_entire', count(`${lease} and PortionPropertyLease eq 'Entire Property'`), n),
    run('contains_entire', count(`${lease} and contains(PortionPropertyLease,'Entire Property')`), n),
    run('beds', [['$filter', base], ['$top', 60], ['$orderby', 'ModificationTimestamp desc'], ['$select', 'BedroomsTotal,BedroomsAboveGrade,BedroomsBelowGrade']], d => d.value.map(l => `${l.BedroomsTotal}=${l.BedroomsAboveGrade}+${l.BedroomsBelowGrade}`).join(' ')),
    run('above3', count(`${base} and BedroomsAboveGrade eq 3`), n),
    run('total3', count(`${base} and BedroomsTotal eq 3`), n),
    run('bothOrs', count(`${base} and (BedroomsTotal eq 2 or BedroomsTotal ge 4)`), n),
    run('parking', [['$filter', base], ['$top', 40], ['$orderby', 'ModificationTimestamp desc'], ['$select', 'ParkingSpaces,ParkingTotal,CoveredSpaces']], d => d.value.map(l => `${l.ParkingSpaces}/${l.ParkingTotal}/${l.CoveredSpaces}`).join(' ')),
  ]);
  res.status(200).json(out);
}
