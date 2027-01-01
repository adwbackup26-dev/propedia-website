// Writes propedia.ca/consult into public/consult/index.html: the free consult form, three short steps. Answers go to /api/consult (lib/consult.js) and land in InstantFlow.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { drawScene } from '../src/utils/cityScenes.js';
import { WORDMARK, FIRST_JS } from '../lib/wordmark.js';
import { VISITS } from '../lib/visits.js';
import { backLink, BACK_CSS, BACK_JS } from '../lib/back.js';
import { APPROVED, AREAS, BUDGETS, CONTACT, TIMES, WHEN } from '../lib/consult.js';

const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const CSS = [read('../src/styles/wordmark.css'), read('./consult.css')].join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '');
const P = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="${d}"/></svg>`;
const sky = [['brampton', 40], ['mississauga', 400]].map(([c, x], i) => `<g transform="translate(${x})">${drawScene(c, `h${i}`, 'none')}</g>`).join('');
const chips = (name, title, list, { many, of, small } = {}) => `<fieldset${of ? ` data-for="${of}"` : ''}><legend>${title}${small ? ` <small>${small}</small>` : ''}</legend><div class="chips">${list.map(v => `<label><input type="${many ? 'checkbox' : 'radio'}" name="${name}" value="${v}"><span>${v}</span></label>`).join('')}</div></fieldset>`;
const field = (n, title, attrs) => `<label class="f"><b>${title}</b><input name="${n}" ${attrs} aria-describedby="e-${n}" required><span class="err" id="e-${n}" hidden></span></label>`;
const GOAL = [['buy', 'Buying a home', 'M3 11l9-8 9 8M5 9.500V21h14V9.500M10 21v-6h4v6'], ['sell', 'Selling my home', 'M6 21V3M6 5h13v8H6M9.500 9h6'], ['both', 'Buying and selling', 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4'], ['rent', 'Renting a home', 'M12 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM11 11l9 9M17 17l2.500-2.500M14 14l2-2']];

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="only light"><meta name="theme-color" content="#0A3440">
<title>Free consult with Anirudha Warhadpande | Propedia</title><meta name="description" content="Tell me what you need in under a minute. Free consult for buying, selling or renting a home in Peel and Halton.">
<link rel="canonical" href="https://propedia.ca/consult"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website"><meta property="og:url" content="https://propedia.ca/consult"><meta property="og:title" content="Free consult with Anirudha Warhadpande"><meta property="og:description" content="Tell me what you need in under a minute. HomeLife Miracle Realty Ltd., Brokerage."><meta property="og:image" content="https://propedia.ca/businesscard/og.jpg"><meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Fraunces:wght@700&family=Figtree:wght@500;600;700&display=swap" rel="stylesheet">
<style>${CSS}${BACK_CSS}.top{isolation:isolate}@media(max-width:759px){.top{position:relative}}.top .go-back{position:absolute;top:4px;right:20px;z-index:2}@media(max-width:759px){.top .port{margin-top:50px}}@media(min-width:760px){.top .go-back{top:16px}}</style>${VISITS}</head><body>
<header class="top"><a class="w" href="/">${WORDMARK}</a>${backLink()}<h1>Let’s talk about your next move</h1>
<div class="port"><div class="arch"><svg class="sky" viewBox="400 118 460 380" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${sky}</svg></div><svg class="gild" viewBox="0 0 500 590" aria-hidden="true"><path pathLength="1" d="M-20 590V250a270 270 0 0 1 540 0V590"/></svg><div class="cut"><img class="me" src="/anirudha/me-evening.webp" width="1080" height="1218" alt="Anirudha Warhadpande" fetchpriority="high"></div></div></header>
<main class="low"><noscript><p>This form needs JavaScript. Please call or text me at <a href="tel:+16478035288">647-803-5288</a>.</p></noscript>
<div class="dots" aria-hidden="true"><i></i><i></i><i></i></div>
<form novalidate>
<section class="step"><h2 tabindex="-1">What can I help you with?</h2><p class="sub">A free consult, no obligation.</p><div class="goals">${GOAL.map(([v, t, d]) => `<button type="button" value="${v}" aria-pressed="false">${P(d)}${t}</button>`).join('')}</div></section>
<section class="step" hidden><h2 tabindex="-1" id="s2">What are you looking for?</h2><p class="sub">Tap what fits. You can skip any of these.</p>
${chips('budget', 'Budget', BUDGETS.buy.map(x => x[0]), { of: 'buy both' })}${chips('budget', 'Monthly rent', BUDGETS.rent.map(x => x[0]), { of: 'rent' })}
${chips('areas', 'Areas', AREAS, { many: true, small: 'pick any' })}
${chips('when', 'When do you want to move?', WHEN)}
${chips('first', 'First time buying?', ['Yes', 'No'], { of: 'buy both' })}${chips('approved', 'Pre-approved for a mortgage?', APPROVED, { of: 'buy both' })}
<div class="nav"><button type="button" class="btn back">Back</button><button type="button" class="btn next">Next</button></div></section>
<section class="step" hidden><h2 tabindex="-1">Where can I reach you?</h2>
${field('name', 'Name', 'type="text" autocomplete="name" maxlength="100"')}${field('phone', 'Phone', 'type="tel" autocomplete="tel" inputmode="tel" maxlength="30"')}${field('email', 'Email', 'type="email" autocomplete="email" inputmode="email" maxlength="200"')}
${chips('contact', 'How should I reply?', CONTACT, { small: 'optional' })}${chips('time', 'Best time', TIMES, { small: 'optional' })}
<label class="f"><b>Anything else I should know? <small>optional</small></b><textarea name="note" maxlength="300" rows="2"></textarea></label>
<label class="agree"><input type="checkbox" name="marketing"><span>Email me new listings and market updates from Anirudha Warhadpande, REALTOR®, HomeLife Miracle Realty Ltd., Brokerage. Optional. I can unsubscribe at any time.</span></label>
<input class="trap" type="text" name="tour_check" tabindex="-1" autocomplete="off" aria-hidden="true">
<p class="err" id="e-send" role="alert" hidden> <a href="https://wa.me/16478035288">Open WhatsApp</a></p>
<div class="nav"><button type="button" class="btn back">Back</button><button type="submit" class="btn send">Send to Anirudha</button></div>
<p class="small">I use your details to answer this request. <a href="/privacy">Privacy policy</a></p></section>
<section class="step done" hidden><div class="tick">${P('M5 12.500l5 5L19.500 7')}</div><h2 tabindex="-1" id="thanks">Thank you.</h2><p class="sub">I have your answers and I’ll be in touch. While you wait, have a look at the homes I picked by hand.</p><div class="nav"><a class="btn" href="/finds">See my Hot Picks</a><a class="btn wa" href="https://wa.me/16478035288" target="_blank" rel="noopener">Message me on WhatsApp</a></div></section>
</form>
<footer class="foot"><p class="small">Anirudha Warhadpande, REALTOR®, RECO #6011384. HomeLife Miracle Realty Ltd., Brokerage. 1339 Matheson Blvd E, Mississauga, ON L4W 1R1. <a href="tel:+16478035288">647-803-5288</a><br>Not intended to solicit buyers or sellers already under contract with a brokerage. The trademark REALTOR® is controlled by The Canadian Real Estate Association (CREA) and identifies real estate professionals who are members of CREA.</p></footer></main>
<script>${FIRST_JS}${BACK_JS}${read('./consult.client.js')}</script></body></html>
`;
mkdirSync(new URL('../public/consult/', import.meta.url), { recursive: true });
writeFileSync(new URL('../public/consult/index.html', import.meta.url), html);
