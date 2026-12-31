// Writes propedia.ca/businesscard into public/businesscard/index.html. One phone screen: who he is, every way to reach him, a one touch Google review, his finds and his five profiles.
import { readFileSync, writeFileSync } from 'node:fs';
import { drawScene } from '../src/utils/cityScenes.js';
import { WORDMARK, FIRST_JS } from '../lib/wordmark.js';

const CSS = ['../src/styles/wordmark.css', './card.css'].map(f => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '');
const I = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, P = d => I(`<path d="${d}"/>`);
const out = 'target="_blank" rel="noopener"';
const REVIEW = 'https://search.google.com/local/writereview?placeid=ChIJCWkaMNNJPSQRPzZCHbudfoA'; // opens the review box itself
const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSf-XH8aTMGooHwr9myuq0mCf6eSsJlxxf_Z17gTJRClq13LYQ/viewform';
const NEXT = P('M9 5l7 7-7 7');
// The address shown on the card. Change it here only, once ani@propedia.ca can receive mail (Dec 31, 2026: it can send, not receive).
const EMAIL = 'adwpande@gmail.com';
const NUMBERS = `<div class="num"><a href="tel:+16478035288">${P('M5 3h4l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z')}647-803-5288</a><a href="mailto:${EMAIL}">${P('M3 5h18v14H3zM3 6l9 7 9-7')}${EMAIL}</a></div>`;
const REACH = [
  ['WhatsApp', 'https://wa.me/16478035288', P('M3 21l1.700-4.500A9 9 0 1 1 8 19.700zM9 9c0 3.500 2.500 6 6 6'), 1],
  ['Text', 'sms:+16478035288', P('M4 5h16v12H10l-5 4v-4H4z')],
  ['Free consult', FORM, P('M4 6h16v15H4zM4 11h16M8 3v5M16 3v5'), 1],
];
const STARS = `<svg class="stars" viewBox="0 0 126 24" aria-hidden="true">${[0, 1, 2, 3, 4].map(k => `<g transform="translate(${k * 25.5})"><path d="M12 2.600l2.900 6 6.500.9-4.700 4.600 1.100 6.500L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.9z"/></g>`).join('')}</svg>`;
const SOCIAL = [
  ['Instagram', '@anirudha.finds', 'https://www.instagram.com/anirudha.finds/', I('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/>')],
  ['TikTok', '@anirudha.finds', 'https://www.tiktok.com/@anirudha.finds', P('M14 3v12a4 4 0 1 1-4-4M14 3c.5 3 2.500 5 6 5')],
  ['YouTube', '@anirudhafinds', 'https://www.youtube.com/@anirudhafinds', I('<rect x="2" y="5" width="20" height="14" rx="4"/><path d="M10 9l5 3-5 3z"/>')],
  ['Facebook', 'Home tours', 'https://www.facebook.com/profile.php?id=61590530723559', P('M17 3h-3a4 4 0 0 0-4 4v14M6 12h9')],
  ['Google', 'My reviews', 'https://share.google/Wq6OkzZhIS7K6UqpM', P('M18.500 6.500A8.500 8.500 0 1 0 20.500 12H12.500')],
];
const sky = [['brampton', 40], ['mississauga', 400]].map(([c, x], i) => `<g transform="translate(${x})">${drawScene(c, `h${i}`, 'none')}</g>`).join('');
const save = `<a class="save" href="/businesscard/anirudha-warhadpande.vcf" download="Anirudha Warhadpande.vcf">${P('M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 12-5M18 14v7M14.500 17.500h7')}Save my contact</a>`;
const ID = `<div class="id"><h1 class="name">Anirudha Warhadpande</h1><p class="role">Real Estate Salesperson<br>HomeLife Miracle Realty Ltd., Brokerage</p></div>`;

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="only light"><meta name="theme-color" content="#0A3440">
<title>Anirudha Warhadpande | Real Estate Salesperson, GTA</title>
<meta name="description" content="Call, text or WhatsApp Anirudha Warhadpande, Salesperson, HomeLife Miracle Realty Ltd., Brokerage.">
<link rel="canonical" href="https://propedia.ca/businesscard"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website"><meta property="og:url" content="https://propedia.ca/businesscard"><meta property="og:title" content="Anirudha Warhadpande | Real Estate Salesperson, GTA"><meta property="og:description" content="Every way to reach me, on one screen. HomeLife Miracle Realty Ltd., Brokerage."><meta property="og:image" content="https://propedia.ca/businesscard/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Fraunces:wght@700&family=Figtree:wght@500;600;700&display=swap" rel="stylesheet">
<style>${CSS}</style></head><body>
<header class="top"><a class="w" href="/">${WORDMARK}</a>
<div class="port"><div class="arch"><svg class="sky" viewBox="400 118 460 380" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${sky}</svg></div><svg class="gild" viewBox="0 0 500 590" aria-hidden="true"><path pathLength="1" d="M-20 590V250a270 270 0 0 1 540 0V590"/></svg><div class="cut"><img class="me" src="/anirudha/me-evening.webp" width="1080" height="1218" alt="Anirudha Warhadpande smiling in a navy blazer" fetchpriority="high"></div></div>
${ID}${NUMBERS}${save}</header>
<main class="low">${ID}${NUMBERS}${save}
<nav class="three" aria-label="More ways to reach me">${REACH.map(([n, u, i, o]) => `<a href="${u}"${o ? ` ${out}` : ''}>${i}${n}</a>`).join('')}</nav>
<nav class="soc" aria-label="My profiles">${SOCIAL.map(([n, h, u, i]) => `<a href="${u}" ${out}>${i}<span><b>${n}</b><small>${h}</small></span></a>`).join('')}<a class="rev" href="${REVIEW}" ${out}><span><b>Leave a review</b>${STARS}</span></a></nav>
<a class="go" href="/finds"><b>See my handpicked finds</b>${NEXT}</a></main>
<script>${FIRST_JS}</script></body></html>
`;
writeFileSync(new URL('../public/businesscard/index.html', import.meta.url), html);
