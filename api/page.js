// Serves /listing/..., /h/... (shared list) and /visit/... (the visit form, see lib/visit.js) pages. It is the normal site page with this home's own title,
// description and photo added, so WhatsApp, Facebook and Google see the right home.

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getListing, getPhotos, isKey } from '../lib/trreb.js';
import { MAX_CODE, readList } from '../lib/links.js';
import { listingMeta, SITE } from '../lib/seo.js';
import { visitPage } from '../lib/visit.js';
import { FINDS_META, findBySlug } from '../lib/finds.js';

const OPERATED = 'Propedia is operated by Anirudha Warhadpande, REALTOR®, HomeLife Miracle Realty Ltd., Brokerage.';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let page;   // the built index.html, read once

async function template(host) {
  if (page) return page;
  try { page = await readFile(join(process.cwd(), 'dist', 'index.html'), 'utf8'); }
  catch {
    const r = await fetch(`https://${host}/index.html`);
    const t = r.ok ? await r.text() : '';
    if (!t.includes('id="root"')) throw new Error('page template not found');
    page = t;
  }
  return page;
}

export default async function handler(req, res) {
  if (req.query.visit !== undefined) return visitPage(req, res);
  const key = String(req.query.key || ''), code = String(req.query.list || '').slice(0, MAX_CODE);
  let html;
  try { html = await template(req.headers.host); }
  catch (e) { console.error('[page]', e.message); return res.status(500).send('This page could not be loaded. Please try again.'); }

  let status = 404, keep = false, meta = { title: 'Home not found | Propedia', description: SITE.description, closed: true }, image = SITE.image;
  const find = req.query.find === undefined ? null : String(req.query.find), list = find && findBySlug(find);
  if (find !== null) {
    if (find && !list) meta.title = 'List not found | Propedia';
    if (!find || list) { status = 200; keep = true; meta = list ? { title: `${list.title} | Propedia`, description: `${list.why} Updated from TRREB whenever you open it. ${OPERATED}` } : { title: FINDS_META.title, description: `${FINDS_META.description} ${OPERATED}` }; }
  } else if (code) {
    // A shared list: private to whoever has the link, so it is kept out of Google
    meta = { title: 'Homes to look at | Propedia', description: SITE.description, closed: true };
    const keys = await readList(code).catch(() => undefined);   // undefined = storage is down: still open the page
    status = keys === null ? 404 : 200;
    if (keys) {
      meta.title = `${keys.length} home${keys.length === 1 ? '' : 's'} to look at | Propedia`;
      meta.description = `See photos, prices and details${keys.length === 1 ? '' : ` of all ${keys.length} homes`} in one place, then book one tour. Propedia is operated by Anirudha Warhadpande, REALTOR®, HomeLife Miracle Realty Ltd., Brokerage.`;
      // The first home's photo shows in the message, but only while that home is still for sale or lease
      for (const k of keys.slice(0, 3)) {
        const { listing } = await getListing(k);
        if (!listing || listing.StandardStatus === 'Closed') continue;
        const photo = (await getPhotos(k).catch(() => []))[0]?.thumb;
        if (photo) { image = photo; break; }
      }
    }
  } else if (isKey(key)) {
    const [found, photos] = await Promise.all([getListing(key), getPhotos(key).catch(() => [])]);
    if (found.listing) { status = 200; keep = photos.length > 0; meta = listingMeta(found.listing); image = photos[0]?.thumb || image; }
    // If TRREB is down, still open the page: the visitor's browser will try again
    else if (found.status === 502) { status = 200; meta = { title: SITE.title, description: SITE.description, closed: false }; }
  }

  const url  = find !== null ? `https://propedia.ca/finds${find ? `/${encodeURIComponent(find)}` : ''}` : `https://propedia.ca/${code ? 'h' : 'listing'}/${encodeURIComponent(code || key)}`;
  const tags = `<title>${esc(meta.title)}</title>
    <meta name="description" content="${esc(meta.description)}" />
    ${meta.closed ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${esc(url)}" />`}
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Propedia" />
    <meta property="og:title" content="${esc(meta.title.replace(/ \| Propedia$/, ''))}" />
    <meta property="og:description" content="${esc(meta.description)}" />
    <meta property="og:url" content="${esc(url)}" />
    <meta property="og:image" content="${esc(image)}" />
    <meta name="twitter:card" content="summary_large_image" />`;
  const out = html.replace(/<!--meta-->[\s\S]*?<!--\/meta-->/, () => tags);

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', keep ? 'public, max-age=0, s-maxage=600, stale-while-revalidate=3600' : 'no-store');
  return res.status(status).send(out);
}
