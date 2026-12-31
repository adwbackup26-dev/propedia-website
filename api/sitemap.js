// /sitemap.xml: tells Google which pages exist. Main pages plus the newest homes shown on the site.

import { odata } from '../lib/trreb.js';
import { realPrice } from '../lib/price.js';
import { FINDS } from '../lib/finds.js';
import { QUESTIONS } from '../qna/questions.js';

const PAGE = 1000, PAGES = 5;

export default async function handler(req, res) {
  const filter = "InternetEntireListingDisplayYN eq true and StandardStatus eq 'Active' and (PropertyType eq 'Residential Freehold' or PropertyType eq 'Residential Condo & Other') and " + realPrice('', 'Residential');
  const parts = await Promise.all(Array.from({ length: PAGES }, (_, i) => odata('Property', [
    ['$filter', filter], ['$orderby', 'OriginalEntryTimestamp desc'], ['$top', PAGE], ['$skip', i * PAGE], ['$select', 'ListingKey,ModificationTimestamp'],
  ]).then(d => d.value || []).catch(() => [])));
  const homes = [...new Map(parts.flat().map(l => [l.ListingKey, l])).values()];

  const day  = t => { const d = new Date(t || NaN); return Number.isNaN(d.getTime()) ? '' : `<lastmod>${d.toISOString().slice(0, 10)}</lastmod>`; };
  const urls = ['', 'map', 'anirudha', 'businesscard', 'consult', 'privacy', 'terms', 'qna', 'finds', ...FINDS.map(f => `finds/${f.slug}`)].map(p => `<url><loc>https://propedia.ca/${p}</loc></url>`)
    .concat(QUESTIONS.map(x => `<url><loc>https://propedia.ca/qna/${x.slug}</loc><lastmod>${x.updated}</lastmod></url>`))
    .concat(homes.map(l => `<url><loc>https://propedia.ca/listing/${encodeURIComponent(l.ListingKey)}</loc>${day(l.ModificationTimestamp)}</url>`));

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  // Keep a good copy for 6 hours. If TRREB was down, try again soon.
  res.setHeader('Cache-Control', homes.length ? 'public, max-age=0, s-maxage=21600, stale-while-revalidate=86400' : 'public, max-age=0, s-maxage=300');
  return res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
}
