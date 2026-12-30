// TEMPORARY, test branch only. Counts only. Removed before publishing.
export default async function handler(req, res) {
  if (process.env.VERCEL_ENV === 'production') return res.status(404).end();
  const get = async (t, ps) => { const r = await fetch('https://query.ampre.ca/odata/Property?' + ps.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&'), { headers: { Authorization: `Bearer ${t}`, Accept: 'application/json' }, signal: AbortSignal.timeout(25000) }); return r.json(); };
  const idx = process.env.TRREB_IDX_TOKEN, vow = process.env.TRREB_VOW_TOKEN;
  const base = "InternetEntireListingDisplayYN eq true and StandardStatus eq 'Active' and TransactionType eq 'For Lease' and (PropertyType eq 'Residential Freehold' or PropertyType eq 'Residential Condo & Other') and startswith(City,'Mississauga')";
  const page = (t, f, sel, i) => get(t, [['$filter', f], ['$top', 500], ['$skip', i * 500], ['$orderby', 'ListingKey'], ['$select', sel]]).then(d => d.value || []);
  const all = async (t, f, sel) => (await Promise.all([0, 1, 2].map(i => page(t, f, sel, i)))).flat();
  try {
    const [hit, every, truth] = await Promise.all([all(idx, `${base} and PortionPropertyLease/any(p:p eq 'Entire Property')`, 'ListingKey'), all(idx, base, 'ListingKey'), all(vow, base, 'ListingKey,PortionPropertyLease')]);
    const t = new Map(truth.map(l => [l.ListingKey, l.PortionPropertyLease || []])), h = new Set(hit.map(l => l.ListingKey));
    let right = 0, wrong = 0, missed = 0, blank = 0, unknown = 0, mixed = 0;
    for (const { ListingKey: k } of every) { const p = t.get(k); if (!p) { unknown++; continue; } const e = p.includes('Entire Property'); if (h.has(k)) { e ? right++ : wrong++; if (e && p.length > 1) mixed++; } else if (e) missed++; else if (!p.length) blank++; }
    res.status(200).json({ rentals: every.length, shown: hit.length, right, wrong, missed, blank, mixed, unknown });
  } catch (e) { res.status(200).json({ err: String(e) }); }
}
