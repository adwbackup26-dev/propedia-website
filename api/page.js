// Serves /listing/... pages. It is the normal site page with this home's own title,
// description and photo added, so WhatsApp, Facebook and Google see the right home.

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getListing, getPhotos, isKey } from '../lib/trreb.js';
import { listingMeta, SITE } from '../lib/seo.js';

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
  const key = String(req.query.key || '');
  let html;
  try { html = await template(req.headers.host); }
  catch (e) { console.error('[page]', e.message); return res.status(500).send('This page could not be loaded. Please try again.'); }

  let status = 404, keep = false, meta = { title: 'Home not found | Propedia', description: SITE.description, closed: true }, image = SITE.image;
  if (isKey(key)) {
    const [found, photos] = await Promise.all([getListing(key), getPhotos(key).catch(() => [])]);
    if (found.listing) { status = 200; keep = photos.length > 0; meta = listingMeta(found.listing); image = photos[0]?.thumb || image; }
    // If TRREB is down, still open the page: the visitor's browser will try again
    else if (found.status === 502) { status = 200; meta = { title: SITE.title, description: SITE.description, closed: false }; }
  }

  const url  = `https://propedia.ca/listing/${encodeURIComponent(key)}`;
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
