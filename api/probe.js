// TEMPORARY, test branch only. Counts only, no listing details. Removed before publishing.
export default async function handler(req, res) {
  if (process.env.VERCEL_ENV === 'production') return res.status(404).end();
  const T = { idx: process.env.TRREB_IDX_TOKEN, main: process.env.TRREB_TOKEN, dla: process.env.TRREB_DLA_TOKEN, vow: process.env.TRREB_VOW_TOKEN };
  const base = "StandardStatus eq 'Active' and TransactionType eq 'For Lease' and PropertyType eq 'Residential Freehold'";
  const get = async (t, ps) => { const r = await fetch('https://query.ampre.ca/odata/Property?' + ps.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&'), { headers: { Authorization: `Bearer ${t}`, Accept: 'application/json' }, signal: AbortSignal.timeout(20000) }); const x = await r.text(); let j; try { j = JSON.parse(x); } catch { j = {}; } return { s: r.status, j, x }; };
  const out = {};
  await Promise.all(Object.entries(T).map(async ([k, t]) => {
    if (!t) { out[k] = 'not set'; return; }
    const o = out[k] = { sameAsIdx: k !== 'idx' && t === T.idx };
    const run = async (n, f) => { try { o[n] = await f(); } catch (e) { o[n] = e.name; } };
    await run('returned', async () => { const r = await get(t, [['$filter', base], ['$top', 200], ['$orderby', 'ModificationTimestamp desc'], ['$select', 'ListingKey,PortionPropertyLease']]); const v = r.j.value || []; return `${r.s}: ${v.length} homes, ${v.filter(l => l.PortionPropertyLease?.length).length} with the field`; });
    for (const [n, f] of Object.entries({
      anySpace: "PortionPropertyLease/any(p: p eq 'Entire Property')", anyTight: "PortionPropertyLease/any(p:p eq 'Entire Property')", anyDollar: "PortionPropertyLease/any(x:contains(x,'Entire'))",
      basementAny: "Basement/any(b:b eq 'Apartment')", has: "PortionPropertyLease has 'Entire Property'", contains: "contains(PortionPropertyLease,'Entire Property')", eqList: "PortionPropertyLease eq ['Entire Property']", inOp: "PortionPropertyLease in ('Entire Property')", bareIn: "'Entire Property' in PortionPropertyLease", eq: "PortionPropertyLease eq 'Entire Property'",
    })) await run(n, async () => { const r = await get(t, [['$filter', `${base} and ${f}`], ['$top', 1], ['$select', 'ListingKey'], ['$count', 'true']]); return r.s === 200 ? `OK ${r.j['@odata.count']}` : `${r.s} ${(r.j.error?.message || r.x).slice(0, 90)}`; });
  }));
  res.status(200).json(out);
}
