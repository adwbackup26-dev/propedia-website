// Writes the plain web pages for propedia.ca/qna into public/qna. Runs before every build.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { WORDMARK, FIRST_JS } from '../lib/wordmark.js';
import { VISITS } from '../lib/visits.js';
import { backLink, BACK_CSS, BACK_JS } from '../lib/back.js';
import { QUESTIONS, TOPICS } from './questions.js';

const SITE = 'https://propedia.ca', OUT = new URL('../public/qna/', import.meta.url);
const esc  = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const date = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const ld   = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
/** First sentence of the answer, or the first two when the first is very short. */
const teaser = t => { const s = t.split(/(?<=\.)\s+(?=[A-Z])/); return s[0].length < 45 && s[1] ? `${s[0]} ${s[1]}` : s[0]; };
const FORM = '/consult';

const AGENT = {
  '@type': 'RealEstateAgent', '@id': `${SITE}/anirudha#agent`, name: 'Anirudha Warhadpande', url: `${SITE}/anirudha`,
  image: `${SITE}/businesscard/og.jpg`, telephone: '+1-647-803-5288', email: 'adwpande@gmail.com',
  address: { '@type': 'PostalAddress', streetAddress: '1339 Matheson Blvd E', addressLocality: 'Mississauga', addressRegion: 'ON', postalCode: 'L4W 1R1', addressCountry: 'CA' },
  parentOrganization: { '@type': 'RealEstateAgent', name: 'HomeLife Miracle Realty Ltd., Brokerage' },
  areaServed: ['Mississauga', 'Brampton', 'Caledon', 'Oakville', 'Burlington', 'Milton', 'Halton Hills'].map(name => ({ '@type': 'City', name: `${name}, Ontario` })),
  sameAs: ['https://www.instagram.com/anirudha.finds/', 'https://www.tiktok.com/@anirudha.finds', 'https://www.youtube.com/@anirudhafinds', 'https://www.facebook.com/profile.php?id=61590530723559'],
};

const CSS = readFileSync(new URL('../src/styles/wordmark.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '') + `:root{--teal:#0F4C5C;--deep:#0A3844;--gold:#D9B25F;--light:#F2D08A;--cream:#F7F1E6;--ink:#14213D;--soft:#4A5368;--line:#14213d29;--serif:Fraunces,Georgia,serif}
*{box-sizing:border-box;min-width:0}body{color-scheme:only light;margin:0;background:#fff;color:var(--ink);font:17px/1.65 Figtree,Arial,sans-serif;overflow-x:clip}
h1,h2,p,ul{margin:0}h1,h2{font-family:var(--serif);font-weight:700;text-wrap:balance}a{color:var(--teal)}:focus-visible{outline:3px solid var(--gold);outline-offset:3px}
.in{max-width:768px;margin:auto;padding-inline:24px}.bar{background:var(--teal)}.bar .in{max-width:1120px;display:flex;justify-content:space-between;align-items:center;min-height:68px}
.bar a{color:#fff;text-decoration:none;display:inline-flex;align-items:center;min-height:44px;font-size:16px}.bar .w{font:700 27px/1 var(--serif)}
main{padding-block:32px 64px}h1{font-size:clamp(30px,5vw,42px);line-height:1.15;color:var(--teal);letter-spacing:-.01em}.back{display:inline-flex;align-items:center;min-height:44px;font-size:16px;margin-bottom:6px}
.by{color:var(--soft);font-size:15px;margin-top:14px}.short{background:var(--cream);border-radius:12px;padding:22px 24px;margin-top:24px;font-size:20px;line-height:1.5}
.a h2{font-size:26px;line-height:1.25;margin:40px 0 12px}.a p+p,.a ul+p,.a ol+p,.a .t+p{margin-top:14px}.a ul{padding-left:22px;margin-top:10px}.a ol{padding-left:22px;margin:10px 0 0}.a li{margin:7px 0}.a .n{font-size:15px;color:var(--soft);margin-top:12px}
.t{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:16px;line-height:1.45}th,td{text-align:left;vertical-align:top;padding:12px 14px 12px 0;border-bottom:1px solid var(--line)}thead th{color:var(--teal);border-bottom-color:var(--teal)}tbody th{font-weight:600}td{font-variant-numeric:tabular-nums}
.src{margin-top:44px;border-top:1px solid var(--line);padding-top:20px;font-size:15px;color:var(--soft)}.src b{color:var(--ink)}.src ul{padding-left:20px;margin:6px 0 14px}.src li{margin:6px 0}
.lead{font-size:20px;line-height:1.5;margin-top:14px;max-width:44ch}.list{list-style:none;padding:0;margin-top:8px}.list li{border-bottom:1px solid var(--line)}.list a{display:block;padding:18px 0;text-decoration:none;color:var(--ink)}.list b{display:block;font-size:19px;line-height:1.4;color:var(--teal)}.list a:hover b{text-decoration:underline}.list span{display:block;margin-top:4px;color:var(--soft);font-size:16px;line-height:1.5}
.sec{font-size:26px;margin-top:44px;scroll-margin-top:12px}.jump{display:flex;flex-wrap:wrap;gap:10px;margin-top:24px}.jump a{display:inline-flex;align-items:center;min-height:46px;padding:0 20px;border-radius:10px;border:1.5px solid var(--teal);font-weight:700;text-decoration:none}.jump a:hover{background:var(--teal);color:#fff}html{scroll-behavior:smooth}@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}.reach{background:var(--deep);color:#fff;padding-block:48px}.reach h2{font-size:clamp(26px,4vw,34px);line-height:1.2}.reach p{margin-top:10px;max-width:52ch}
.act{display:flex;flex-wrap:wrap;gap:12px;margin-top:22px}.act a{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:0 22px;border-radius:10px;font-weight:700;text-decoration:none;background:var(--gold);color:var(--ink)}.act a:hover{background:var(--light)}.act .o{background:none;color:#fff;border:1.5px solid #ffffff8c}.act .o:hover{background:#fff;color:var(--teal)}
.reach .legal{margin-top:34px;font-size:15px;line-height:1.6;color:#E6EEF0;max-width:none}.reach .legal a{color:#fff}
@media(max-width:600px){.in{padding-inline:18px}main{padding-top:20px}.short{padding:18px;font-size:18px}.act a{flex:1 1 auto;white-space:nowrap;padding:0 16px}.a h2,.sec{font-size:23px}table{font-size:15px}th,td{padding-right:12px}.wide thead{display:none}.wide table,.wide tbody,.wide tr,.wide th,.wide td{display:block}.wide tr{padding:14px 0;border-bottom:1px solid var(--line)}.wide th,.wide td{border:0;padding:3px 0}.wide th{color:var(--teal);font-size:17px}.wide td{display:grid;grid-template-columns:130px 1fr;gap:10px}.wide td::before{content:attr(data-h);color:var(--soft)}}`;

const page = ({ path, title, desc, type, main, data }) => `<!DOCTYPE html>
<html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="only light">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${SITE}${path}"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="${type}"><meta property="og:url" content="${SITE}${path}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${SITE}/businesscard/og.jpg"><meta name="twitter:card" content="summary_large_image">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:wght@700&family=Figtree:wght@400;600;700&display=swap" rel="stylesheet"><style>${CSS}${BACK_CSS}</style>
${ld({ '@context': 'https://schema.org', '@graph': data })}${VISITS}</head><body>
<nav class="bar"><div class="in"><a class="w" href="/">${WORDMARK}</a>${backLink(path === '/qna' ? '/' : '/qna')}</div></nav><script>${FIRST_JS}${BACK_JS}</script>
<main><div class="in">${main}</div></main>
<footer class="reach"><div class="in"><h2>Have a question about your own move?</h2><p>Ask Anirudha directly. He helps buyers, sellers, tenants and landlords across Peel and Halton.</p>
<div class="act"><a href="tel:+16478035288">Call 647-803-5288</a><a href="https://wa.me/16478035288" target="_blank" rel="noopener">WhatsApp</a><a class="o" href="${FORM}">Book a free consult</a></div>
<p class="legal"><a href="/anirudha">Anirudha Warhadpande</a>, REALTOR®, RECO #6011384<br>HomeLife Miracle Realty Ltd., Brokerage<br>1339 Matheson Blvd E, Mississauga, ON L4W 1R1<br>Not intended to solicit buyers or sellers already under contract with a brokerage. <a href="/terms">Terms</a> and <a href="/privacy">privacy</a></p></div></footer></body></html>
`;
const save = (dir, html) => { const d = new URL(dir, OUT); mkdirSync(d, { recursive: true }); writeFileSync(new URL('index.html', d), html); };

rmSync(OUT, { recursive: true, force: true });
for (const x of QUESTIONS) {
  const path = `/qna/${x.slug}`, same = QUESTIONS.filter(o => o.topic === x.topic), at = same.indexOf(x), more = [1, 2, 3, 4].map(i => same[(at + i) % same.length]), topic = TOPICS.find(t => t.id === x.topic);
  save(`${x.slug}/`, page({
    path, type: 'article', title: `${x.q} | Propedia`, desc: x.short,
    data: [AGENT,
      { '@type': 'Article', headline: x.q, description: x.short, dateModified: x.updated, mainEntityOfPage: SITE + path, author: { '@id': AGENT['@id'] }, publisher: { '@id': AGENT['@id'] }, citation: x.sources.map(s => s[1]) },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Questions and answers', item: `${SITE}/qna` }, { '@type': 'ListItem', position: 2, name: x.q, item: SITE + path }] }],
    main: `<a class="back" href="/qna#${topic.id}">All questions for ${topic.name.toLowerCase()}</a><article class="a${/potl|n12|fhsa|sell-first|price-my/.test(x.slug) ? ' wide' : ''}"><h1>${esc(x.q)}</h1>
<p class="by">By <a href="/anirudha">Anirudha Warhadpande</a>, REALTOR®, HomeLife Miracle Realty Ltd., Brokerage<br>Updated ${date(x.updated)}</p>
<p class="short">${esc(x.short)}</p>
${x.body}
<div class="src"><b>Sources and further reading</b><ul>${x.sources.map(([n, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join('')}</ul><p>This is general information for Ontario, not legal, tax or mortgage advice. Rules and rates change, so confirm with a qualified professional before you decide.</p></div></article>
<h2 class="sec">More questions</h2><ul class="list">${more.map(o => `<li><a href="/qna/${o.slug}"><b>${esc(o.q)}</b></a></li>`).join('')}</ul>`,
  }));
}
save('./', page({
  path: '/qna', type: 'website', title: 'Real estate questions, answered simply | Propedia',
  desc: 'Simple answers for buyers, tenants and sellers in Peel and Halton, Ontario: costs, rules, deposits, rent, offers and taxes, with official sources.',
  data: [AGENT, { '@type': 'CollectionPage', name: 'Real estate questions, answered simply', url: `${SITE}/qna`, author: { '@id': AGENT['@id'] }, hasPart: QUESTIONS.map(x => ({ '@type': 'Article', headline: x.q, url: `${SITE}/qna/${x.slug}` })) }],
  main: `<h1>Real estate questions, answered simply</h1><p class="lead">Clear answers for buyers, tenants and sellers in Peel and Halton, with links to official sources.</p><p class="by">By <a href="/anirudha">Anirudha Warhadpande</a>, REALTOR®, HomeLife Miracle Realty Ltd., Brokerage</p>
<nav class="jump" aria-label="Sections">${TOPICS.map(t => `<a href="#${t.id}">${t.name}</a>`).join('')}</nav>
${TOPICS.map(t => `<section><h2 class="sec" id="${t.id}">${t.title}</h2><ul class="list">${t.list.map(x => `<li><a href="/qna/${x.slug}"><b>${esc(x.q)}</b><span>${esc(teaser(x.short))}</span></a></li>`).join('')}</ul></section>`).join('\n')}`,
}));
console.log(`qna: ${QUESTIONS.length} answers`);
