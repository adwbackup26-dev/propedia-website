// Writes propedia.ca/anirudha into public/anirudha/index.html. Runs before every build. The words live here; client quotes live in reviews.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { QUESTIONS } from '../qna/questions.js';
import { drawPanorama, drawScene } from '../src/utils/cityScenes.js';
import { REVIEWS } from './reviews.js';
import { WORDMARK, FIRST_JS } from '../lib/wordmark.js';
import { VISITS } from '../lib/visits.js';
import { backLink, BACK_CSS, BACK_JS } from '../lib/back.js';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const TEL = '+16478035288', WA = 'https://wa.me/16478035288', GOOGLE = 'https://share.google/Wq6OkzZhIS7K6UqpM';
const FORM = '/consult';
const I = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICON = {
  call: I('M5 3h4l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z'), wa: I('M3 21l1.700-4.500A9 9 0 1 1 8 19.700zM9 9c0 3.500 2.500 6 6 6'),
  save: I('M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 12-5M18 14v7M14.500 17.500h7'), go: I('M5 12h14M13 6l6 6-6 6'), left: I('M15 5l-7 7 7 7'), right: I('M9 5l7 7-7 7'), plus: I('M12 5v14M5 12h14'), x: I('M6 6l12 12M18 6L6 18'),
};

/* ── His story: five chapters, each with a drawing made by one gold line ── */
const STORY = [
  { tag: 'India', h: 'I had a good life, and I left it', p: ['For seven years I ran my own stock broking business in India. I had an MBA and work I had built with my own hands.', 'In 2019 I left all of it and came to Canada with a dream.'],
    art: `<g class="c"><path d="M60 70v250h290"/><path d="M95 250v40M95 262v18M135 215v50M175 230v40M215 170v52M255 185v44M295 120v54"/></g><g class="b"><path d="M88 258h14v24H88zM128 224h14v30h-14zM168 236h14v24h-14zM208 180h14v32h-14zM248 192h14v28h-14zM288 130h14v34h-14z"/></g><path class="g" pathLength="1" d="M70 300L112 262L150 276L196 206L238 220L282 146L340 92M340 92l-30 4M340 92l-6 29"/>` },
  { tag: 'London, Ontario', h: 'I started again, as a student', p: ['New country, new winter, back in a classroom. I earned a post-graduate certificate in business analytics.', 'If you are new here and building from zero, I know that feeling.'],
    art: `<g class="c"><path d="M40 330h320"/><circle cx="82" cy="300" r="9"/><circle cx="318" cy="300" r="9"/><path d="M110 92v22M99 103h22M290 70v18M281 79h18M326 146v18M317 155h18M64 176v18M55 185h18"/><path d="M160 262l40-17 40 17-40 17zM176 270v24c14 11 34 11 48 0v-24M240 262v28"/></g><path class="g" pathLength="1" d="M82 300C96 150 260 96 318 288M318 288l-24-18M318 288l12-27"/>` },
  { tag: 'Our first home', h: 'Then we bought our own home', p: ['Searching. Offers. The mortgage. Papers, and then more papers. Every step was new, and finding our way from one to the next was hard.', 'Most people can’t wait for that part to end. I fell in love with it.'],
    art: `<g class="c"><path d="M92 330V86h150l46 46v198zM242 86v46h46"/><path d="M122 150h84M122 178h134M122 206h134M122 234h96"/><path d="M122 304h134"/></g><path class="g" pathLength="1" d="M126 298c10-34 26-34 22-6s18 14 24-8 16-14 14 4 14 10 22-2 20-8 26 4 22 4 30-6L330 226M330 226l16 16M330 226l22-22 16 16-22 22"/>` },
  { tag: 'The day after', h: 'We got the keys, and I missed the search', p: ['I should have been relaxing in our new home. Instead, something felt empty.', 'I missed finding the home with the best value. I missed working out the right price. I had found the passion I had been looking for all my life.'],
    art: `<g class="c"><path d="M250 250l74 42-42 74-74-42z"/><circle cx="256" cy="272" r="6"/><path d="M262 318l34-14M270 334l34-14"/></g><path class="g" pathLength="1" d="M172 176a58 58 0 1 0-82-82 58 58 0 0 0 82 82zM172 176L300 304M262 266l26-26M232 236l20-20M134 118a12 12 0 1 0 .1 0"/>` },
  { tag: 'Today', h: 'So I went all in', p: ['I kept thinking about families like mine, doing this for the first time and wishing somebody would slow down and explain it.', 'So I left my corporate career to be that person. This is my full-time work now, and I still get excited about every single home.'],
    art: `<g class="b"><path d="M168 130h92v200h-92z"/></g><g class="c"><path d="M40 330h320M150 330V112h128v218M168 330V130M260 130v200"/><path d="M168 330l-62 44M260 330l62 44"/></g><path class="g" pathLength="1" d="M70 196L214 66L358 196M100 170V330M328 170V330M260 130L206 156V352L260 330M218 250a5 5 0 1 0 .1 0"/>` },
];

/* ── Videos, newest first. The covers are in public/anirudha/v ── */
// Homes his clients leased. No street numbers: people live there. Photos belong to the listing brokerages, so each is named.
const LEASED = [
  ['home-01', 'Semi-detached, Lisgar', 'Mississauga', 'B2B Realty Inc.'],
  ['home-02', 'Townhouse, Streetsville', 'Mississauga', 'KW Living Realty'],
  ['home-03', 'Detached house', 'Milton', 'Century 21 Green Realty Inc.'],
  ['home-04', 'House', 'Mississauga', 'Gold Estate Realty Inc.'],
  ['home-05', 'Townhouse', 'Oakville', ''],
  ['home-06', 'House', 'Mississauga', 'Royal LePage Flower City Realty'],
  ['home-07', 'House', 'Mississauga', 'Highland Realty'],
  ['home-08', 'Condo', 'Brampton', 'Access Homes Realty Services Inc.'],
  ['home-09', 'Townhouse', 'Mississauga', 'HomeLife Landmark Realty Inc.'],
  ['home-10', 'House', 'Mississauga', 'Century 21 People’s Choice Realty Inc.'],
  ['home-11', 'Condo by the pond', 'Oakville', 'HC Realty Group Inc.'],
  ['home-12', 'Townhouse', 'Mississauga', 'Sam McDadi Real Estate Inc.'],
  ['home-13', 'Condo', 'Toronto', 'Century 21 Property Zone Realty Inc.'],
];
const VIDEOS = [
  ['FiyYjhj4gyE', '$700K or $800K, same monthly cost?'], ['eCfXaTsvcFg', 'What $2,999 a month gets you in Milton'], ['4MuVAt5HLx4', 'Would you make this your next home?'], ['aIrCu26X8yk', 'A townhouse in Meadowvale Village'], ['_lX6_Hx5ZME', 'Why rent a shoebox?'],
  ['fJatvXzp-K4', 'A 4 bed townhouse in Mississauga'], ['dEtumybSflI', 'A 2024 detached home in Milton'], ['08SZ3KHe7dc', 'A 3+1 bed townhome in Mississauga'], ['bLyPOC3Phgk', 'A 4 bed detached home in Milton'], ['YvcOYBdJ3lU', 'Merry Christmas from me'],
];
const SOCIAL = [['Instagram', 'https://www.instagram.com/anirudha.finds/'], ['TikTok', 'https://www.tiktok.com/@anirudha.finds'], ['YouTube', 'https://www.youtube.com/@anirudhafinds'], ['Facebook', 'https://www.facebook.com/profile.php?id=61590530723559']];
const ASKED = ['minimum-down-payment-ontario', 'closing-costs-peel-halton', 'freehold-vs-condo-townhouse-vs-potl', 'rent-in-ontario-newcomer-no-credit-history', 'sell-first-or-buy-first', 'what-does-a-buyers-agent-do-who-pays'].map(s => { const q = QUESTIONS.find(x => x.slug === s); if (!q) throw new Error(`No question called ${s}`); return q; });
const STAR = '<path d="M12 2.6l2.9 6 6.500.9-4.700 4.600 1.100 6.500L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.9z"/>';
const stars = n => `<svg class="stars" viewBox="0 0 126 24" role="img" aria-label="${n} out of 5 stars">${[0, 1, 2, 3, 4].map(k => `<g transform="translate(${k * 25.5})"${k < n ? '' : ' class="off"'}>${STAR}</g>`).join('')}</svg>`;
const bubble = r => `<li class="msg"><blockquote>${r.stars ? stars(r.stars) : ''}${esc(r.text)}${r.full ? `<details><summary>Read the full review</summary><p>${esc(r.full)}</p></details>` : ''}</blockquote><p><b>${esc(r.name)}</b>${r.where ? `, ${esc(r.where)}` : ''}<span>${[r.note, r.from && (r.from === 'Google' ? 'Google review' : `Sent on ${r.from}`)].filter(Boolean).map(esc).join('. ')}</span></p></li>`;

// The Mississauga towers stand beside him, with Milton's cliffs behind the words
// The evening city seen through the arch behind him
const sky = [['brampton', 40], ['mississauga', 400]].map(([c, x], i) => `<g transform="translate(${x})">${drawScene(c, `h${i}`, 'none')}</g>`).join('');
const CSS = ['../src/styles/wordmark.css', './about.css'].map(f => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '');
const JS = readFileSync(new URL('./about.client.js', import.meta.url), 'utf8');
const QR = readFileSync(new URL('./qr.svg', import.meta.url), 'utf8');
const desc = 'I loved buying our first home so much that I left my corporate career to help others do it. Full-time REALTOR® in Mississauga, Peel and Halton. HomeLife Miracle Realty Ltd., Brokerage.';

const html = `<!DOCTYPE html>
<html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="only light"><meta name="theme-color" content="#0A3440">
<title>Anirudha Warhadpande, Mississauga REALTOR® | My story</title><meta name="description" content="${desc}">
<link rel="canonical" href="https://propedia.ca/anirudha"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="profile"><meta property="og:url" content="https://propedia.ca/anirudha"><meta property="og:title" content="Anirudha Warhadpande, REALTOR®"><meta property="og:description" content="${desc}"><meta property="og:image" content="https://propedia.ca/businesscard/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,700;1,600&family=Figtree:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>${CSS}${BACK_CSS}</style><noscript><style>.stage svg{opacity:1!important}.g{stroke-dashoffset:0!important}</style></noscript>${VISITS}</head><body>
<header class="hero">
<nav class="bar in" aria-label="Main"><a class="w" href="/">${WORDMARK}</a>${backLink()}</nav>
<div class="hero__in in"><div class="say"><h1>I loved buying our home so much, I made it my life’s work.</h1>
<p>I’m Anirudha Warhadpande, a full-time REALTOR® in Mississauga. I help families across Peel and Halton find the right home at the right price.</p>
<div class="btns"><a class="btn gold" href="/finds">See my handpicked homes</a><a class="btn line" href="${WA}" target="_blank" rel="noopener">${ICON.wa}Talk to me</a></div>
<p class="who">REALTOR®<br>HomeLife Miracle Realty Ltd., Brokerage</p></div>
<div class="port"><div class="arch"><svg class="sky" viewBox="400 118 460 380" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${sky}</svg></div>
<svg class="gild" viewBox="0 0 500 590" aria-hidden="true"><path pathLength="1" d="M-13 590V250a263 263 0 0 1 526 0V590"/></svg>
<div class="cut"><img class="me" src="/anirudha/me-evening.webp" width="1080" height="1218" alt="Anirudha Warhadpande smiling in a navy blazer" fetchpriority="high"></div></div></div>
</header>
<main>
<section class="story" aria-labelledby="story"><h2 id="story" class="sr">My story</h2><div class="story__in in">
<div class="stage" aria-hidden="true"><div>${STORY.map((s, i) => `<svg viewBox="0 40 400 350"${i ? '' : ' class="on"'}>${s.art}</svg>`).join('')}</div></div>
<div class="chs">${STORY.map(s => `<article class="ch"><svg class="art" viewBox="0 40 400 350" aria-hidden="true">${s.art}</svg><p class="tag">${s.tag}</p><h3>${s.h}</h3>${s.p.map(x => `<p>${x}</p>`).join('')}</article>`).join('')}</div></div></section>

<section class="promise"><div class="in"><p class="big">I search as if I were the one moving in.</p>
<div class="three"><div><h3>I explain every step</h3><p>What you are signing, what it costs and what comes next, in plain words.</p></div><div><h3>I look for value</h3><p>Seven years in the markets taught me to ask what something is really worth before paying for it.</p></div><div><h3>I build my own tools</h3><p>I made Propedia so you can see the homes, the monthly cost and the new finds in one place.</p></div></div>
<p class="proof"><b>15+ families</b> moved into their next home with me in 2026.</p></div></section>

<section class="leased" aria-labelledby="leased-h"><div class="in head"><div><h2 id="leased-h">Homes my clients moved into</h2><p class="sub">Leased with my help in Mississauga, Milton, Oakville, Brampton and Toronto.</p></div><div class="arrows"><button aria-label="Pause the slideshow" class="hold">${I('M9 6v12M15 6v12')}</button><button aria-label="Earlier homes" data-by="-1">${ICON.left}</button><button aria-label="More homes" data-by="1">${ICON.right}</button></div></div>
<ul class="rail homes" tabindex="0" aria-label="Leased homes">${LEASED.map(([f, t, c, by]) => `<li><div><img src="/anirudha/h/${f}.webp" width="720" height="720" alt="${t} in ${c}" loading="lazy"><i>Leased</i></div><p><b>${t}</b>${c}${by ? `<span>Listed by ${by}</span>` : ''}</p></li>`).join('')}</ul></section>

<section class="words" id="reviews" aria-labelledby="words-h"><div class="in head"><div><h2 id="words-h">${REVIEWS.length ? 'What my clients say' : 'Worked with me?'}</h2><p class="sub">${REVIEWS.length ? 'Google reviews, in their own words.' : 'Your honest words help the next family choose with confidence.'}</p></div><div class="arrows"${REVIEWS.length ? '' : ' hidden'}><button aria-label="Earlier messages" data-by="-1">${ICON.left}</button><button aria-label="More messages" data-by="1">${ICON.right}</button></div></div>
<ul class="rail msgs" tabindex="0" aria-label="Messages from clients"${REVIEWS.length ? '' : ' hidden'}>${REVIEWS.map(bubble).join('')}</ul>
<div class="in btns"><a class="btn teal" href="${GOOGLE}" target="_blank" rel="noopener">Read or write a Google review</a></div></section>

<section class="doors in" aria-label="Find a home">
<a class="door door--a" href="/finds"><svg viewBox="0 190 400 310" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${drawScene('oakville', 'd')}</svg><span><strong>My handpicked homes</strong><em>Freeholds at prices people don’t expect, and homes near highly rated schools. Updated every day.</em><b>See the Hot Picks ${ICON.go}</b></span></a>
<div class="door door--b"><strong>Search every home</strong><em>Live from the MLS, across Ontario.</em>
<a href="/?place=All+of+Ontario"><span><b data-count="For Sale">Homes</b> for sale</span>${ICON.go}</a><a href="/?pt=res-rent&amp;place=All+of+Ontario"><span><b data-count="For Lease">Homes</b> for lease</span>${ICON.go}</a></div></section>

<section class="tours" aria-labelledby="tours-h"><div class="in head"><div><h2 id="tours-h">Come see homes with me</h2><p class="sub">Tap one to watch it here.</p></div><div class="arrows"><button aria-label="Earlier videos" data-by="-1">${ICON.left}</button><button aria-label="More videos" data-by="1">${ICON.right}</button></div></div>
<ul class="rail vids" tabindex="0" aria-label="Videos">${VIDEOS.map(([id, t]) => `<li><a href="https://www.youtube.com/shorts/${id}" data-v="${id}" target="_blank" rel="noopener"><img src="/anirudha/v/${id}.webp" width="440" height="782" alt="" loading="lazy"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></i><span>${t}</span></a></li>`).join('')}</ul>
<div class="in"><p class="follow"><span>Follow the tours on</span>${SOCIAL.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')}</p><p class="small">Homes in these videos may already be leased or sold.</p></div></section>

<section class="ask in" aria-labelledby="ask-h"><div><h2 id="ask-h">Questions I get most</h2><p class="sub">Short answers from me. Tap through for the full one.</p><a class="btn quiet" href="/qna">See all questions</a></div>
<div>${ASKED.map(q => `<details><summary>${esc(q.q)}${ICON.plus}</summary><p>${esc(q.short)}</p><a href="/qna/${q.slug}">Read the full answer</a></details>`).join('')}</div></section>

<section class="cardsec" aria-labelledby="card-h"><div class="in"><div><h2 id="card-h">Keep my card</h2><p class="sub">Save me in your phone, for the day you need a REALTOR® or just an honest opinion.</p>
<div class="btns"><a class="btn gold" href="/businesscard/anirudha-warhadpande.vcf" download="Anirudha Warhadpande.vcf">${ICON.save}Save my contact</a><a class="btn line" href="/businesscard">Open my card</a></div></div>
<div class="card"><div><p class="card__n">Anirudha<br>Warhadpande</p><p class="card__r">REALTOR®<br>HomeLife Miracle Realty Ltd., Brokerage</p><p class="card__c"><a href="tel:${TEL}">647-803-5288</a><a href="mailto:adwpande@gmail.com">adwpande@gmail.com</a></p></div><a class="qr" href="/businesscard" aria-label="Open my business card">${QR}<span>Scan me</span></a></div></div></section>
</main>
<footer class="end"><div class="in"><h2>Tell me what home means to you.</h2><p class="sub">I’ll listen first. Then we start looking.</p>
<div class="btns"><a class="btn gold" href="tel:${TEL}">${ICON.call}Call me</a><a class="btn gold" href="${WA}" target="_blank" rel="noopener">${ICON.wa}WhatsApp</a><a class="btn line" href="${FORM}">Book a free consult</a></div>
<p class="legal">Anirudha Warhadpande, REALTOR®, RECO #6011384<br>HomeLife Miracle Realty Ltd., Brokerage<br>1339 Matheson Blvd E, Mississauga, ON L4W 1R1<br>Not intended to solicit buyers or sellers already under contract with a brokerage.<br>The trademark REALTOR® is controlled by The Canadian Real Estate Association (CREA) and identifies real estate professionals who are members of CREA.<br><a href="/terms">Terms</a> <a href="/privacy">Privacy</a></p></div></footer>
<dialog class="play" aria-label="Video"><button aria-label="Close the video">${ICON.x}</button><div></div></dialog>
<script>${FIRST_JS}${BACK_JS}${JS}</script></body></html>
`;
writeFileSync(new URL('../public/anirudha/index.html', import.meta.url), html);
