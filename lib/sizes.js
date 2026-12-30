// Home sizes. TRREB gives a range in words ('900-999', '1500-2000', '5000 +'), and it cannot put them in
// number order itself ('1000-1199' would come before '900-999'). So the homes are read one size group at
// a time, ordered by the lower number, and by price inside a group.
// These are all the values TRREB used on December 30, 2026. Condos and houses use different ranges.

const RANGES = [
  '0-499', '< 700', '500-599', '600-699', '700-799', '700-1100', '800-899', '900-999', '1000-1199', '1100-1500', '1200-1399',
  '1400-1599', '1500-2000', '1600-1799', '1800-1999', '2000-2249', '2000-2500', '2250-2499', '2500-2749', '2500-3000', '2750-2999',
  '3000-3249', '3000-3500', '3250-3499', '3500-3749', '3500-5000', '3750-3999', '4000-4249', '4250-4499', '4500-4749', '4750-4999', '5000 +',
];
const lower  = r => (r.startsWith('<') ? 0 : parseInt(r, 10));
const isAny  = list => `(${list.map(r => `LivingAreaRange eq '${r}'`).join(' or ')})`;
const GROUPS = [...new Set(RANGES.map(lower))].sort((a, b) => a - b).map(n => isAny(RANGES.filter(r => lower(r) === n)));
const NO_SIZE = `(LivingAreaRange eq null or not ${isAny(RANGES)})`;   // no size given, or a new range not listed above

/** Only homes that are surely at least this big: the lower number counts. */
export const minSizeFilter = n => { const ok = RANGES.filter(r => lower(r) >= n); return ok.length ? isAny(ok) : null; };

const counts = new Map();   // group counts for a search, kept for 5 minutes so paging is quick
const FRESH  = 5 * 60 * 1000;

/** ask(filter, top, skip, orderBy) → { value, count }. Returns the same shape for one page in size order. */
export async function pageBySize(ask, filter, { top, skip, dir }) {
  const order = 'ListPrice asc,ListingKey asc';
  const parts = [...(dir === 'asc' ? GROUPS : [...GROUPS].reverse()), NO_SIZE];   // no size: always last
  const id = `${dir}|${filter}`;
  let known = counts.get(id);
  if (!known || Date.now() - known.at > FRESH) {
    if (counts.size > 200) counts.clear();
    known = { at: Date.now(), total: (await ask(filter, 1, 0, order)).count, n: [] };
    counts.set(id, known);
  }
  const sum = () => known.n.reduce((a, b) => a + b, 0);
  while (known.n.length < parts.length && sum() < Math.min(skip + top, known.total)) {
    const from = known.n.length, more = parts.slice(from, from + 6);
    const got  = await Promise.all(more.map(p => ask(`${filter} and ${p}`, 1, 0, order)));
    if (known.n.length === from) known.n.push(...got.map(g => g.count));   // another request may have added them already
  }
  const reads = [];
  let start = 0;
  known.n.forEach((n, i) => {
    const a = Math.max(skip - start, 0), b = Math.min(skip + top - start, n);
    if (b > a) reads.push(ask(`${filter} and ${parts[i]}`, b - a, a, order));
    start += n;
  });
  return { value: (await Promise.all(reads)).flatMap(r => r.value), count: known.total };
}
