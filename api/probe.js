// TEMPORARY, test branch only. Removed before publishing.
import { odata, idxToken } from '../lib/trreb.js';
export default async function handler(req, res) {
  if (process.env.VERCEL_ENV === 'production') return res.status(404).end();
  const base = "InternetEntireListingDisplayYN eq true and StandardStatus eq 'Active' and TransactionType eq 'For Lease'";
  const res1 = `${base} and (PropertyType eq 'Residential Freehold' or PropertyType eq 'Residential Condo & Other')`;
  const tests = {
    all: res1,
    remarks: `${res1} and contains(PublicRemarks,'basement not included')`,
    remarksLower: `${res1} and contains(tolower(PublicRemarks),'basement not included')`,
    notRemarks: `${res1} and not contains(PublicRemarks,'basement not included')`,
    notParen: `${res1} and (contains(PublicRemarks,'basement not included') eq false)`,
    unitNull: `${res1} and UnitNumber eq null`,
    unitLower: `${res1} and contains(tolower(UnitNumber),'bsmt')`,
    unitCase: `${res1} and contains(UnitNumber,'Bsmt')`,
    unitCaseU: `${res1} and contains(UnitNumber,'BSMT')`,
    notUnit: `${res1} and not contains(UnitNumber,'Bsmt')`,
    neType: `${res1} and PropertySubType ne 'Duplex'`,
  };
  const out = {};
  await Promise.all(Object.entries(tests).map(async ([k, f]) => {
    try { out[k] = (await odata('Property', [['$filter', f], ['$top', 1], ['$select', 'ListingKey'], ['$count', 'true']]))['@odata.count']; } catch (e) { out[k] = `ERR ${e.status || e.name}`; }
  }));
  const pg = +req.query.page || 0;
  const p = (sel, t) => odata('Property', [['$filter', res1], ['$top', 500], ['$skip', pg * 500], ['$orderby', 'OriginalEntryTimestamp desc'], ['$select', sel]], t);
  try {
    const [a, b] = await Promise.all([p('ListingKey,PropertySubType,UnitNumber,ApartmentNumber,Basement,KitchensTotal,PublicRemarks,City', idxToken()), p('ListingKey,PortionPropertyLease', process.env.TRREB_VOW_TOKEN)]);
    const m = new Map(b.value.map(l => [l.ListingKey, l.PortionPropertyLease]));
    out.rows = a.value.map(l => ({ p: m.get(l.ListingKey), t: (l.PropertySubType || '').trim(), u: l.UnitNumber, b: l.Basement, r: l.PublicRemarks }));
  } catch (e) { out.rows = String(e); }
  res.status(200).json(out);
}
