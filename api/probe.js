// TEMPORARY, test branch only. Removed before publishing.
export default async function handler(req, res) {
  if (process.env.VERCEL_ENV === 'production') return res.status(404).end();
  const T = { idx: process.env.TRREB_IDX_TOKEN || process.env.TRREB_TOKEN, vow: process.env.TRREB_VOW_TOKEN, dla: process.env.TRREB_DLA_TOKEN };
  const B = 'https://query.ampre.ca/odata';
  const get = async (p, t, acc = 'application/json') => { const r = await fetch(`${B}/${p}`, { headers: { Authorization: `Bearer ${t}`, Accept: acc }, signal: AbortSignal.timeout(20000) }); return { s: r.status, t: await r.text() }; };
  const out = {};
  const lease = "StandardStatus eq 'Active' and TransactionType eq 'For Lease' and PropertyType eq 'Residential Freehold'";
  await Promise.all(Object.entries(T).map(async ([k, t]) => {
    if (!t) { out[k] = 'no token'; return; }
    const o = out[k] = {};
    try {
      const m = await get('$metadata', t, 'application/xml');
      o.meta = m.s; o.fields = [...new Set([...m.t.matchAll(/<Property Name="([^"]+)" Type="([^"]+)"/g)].map(x => `${x[1]}:${x[2]}`))].filter(x => /portion|lease|entire|level|legalstor|basement|rent|privat|entrance|kitchen|unit|occup|possess|apart/i.test(x));
    } catch (e) { o.meta = e.name; }
    try {
      const r = await get(`Property?$filter=${encodeURIComponent(lease)}&$top=100&$orderby=${encodeURIComponent('ModificationTimestamp desc')}`, t);
      const v = JSON.parse(r.t).value || []; o.n = v.length;
      const skip = /agent|office|phone|remarks|key|email/i;
      o.keys = v[0] ? Object.keys(v[0]).join(',') : r.t.slice(0, 200);
      const c = {}; for (const l of v) { const p = JSON.stringify(l.PortionPropertyLease); c[p] = (c[p] || 0) + 1; } o.portion = c;
      if (k === 'idx') o.rows = v.slice(0, 60).map(l => [l.PropertySubType, l.UnitNumber, l.ApartmentNumber, l.Basement, l.KitchensTotal, l.BedroomsAboveGrade, l.BedroomsBelowGrade, (String(l.PublicRemarks || '').match(/.{0,30}(entire|whole|basement|upper|main (?:floor|level|and)|lower).{0,40}/i) || [''])[0]].join(' ~ '));
      const f = await get(`Property?$filter=${encodeURIComponent(lease + " and PortionPropertyLease/any(p: p eq 'Entire Property')")}&$top=1`, t);
      o.any = `${f.s} ${f.s === 200 ? '' : f.t.slice(0, 300)}`;
    } catch (e) { o.err = String(e); }
  }));
  res.status(200).json(out);
}
