// Strangers open this page, so it must never show Anirudha's name, photo, phone, RECO number or other contact details.
// RECO Bulletin 5.1: the brokerage name has to stay, easy to read. An agent's name is needed only when the page mentions an agent, so it does not.
// Writes lib/visitPage.js: the visit form, propedia.ca/visit/<MLS number>. lib/visit.js adds the home and sends it. Looks like the free consult form.
import { readFileSync, writeFileSync } from 'node:fs';
import { drawScene } from '../src/utils/cityScenes.js';
import { WORDMARK, FIRST_JS } from '../lib/wordmark.js';
import { VISITS } from '../lib/visits.js';
import { CASH, CREDIT, MAX_DAYS, PEOPLE, PROOF, RENTED, SIGNERS, WINDOWS } from '../lib/visitOptions.js';

const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const CSS = [read('../src/styles/wordmark.css'), read('../consult/consult.css'), read('./visit.css')].join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '');
const sky = [['brampton', 40], ['mississauga', 400]].map(([c, x], i) => `<g transform="translate(${x})">${drawScene(c, `h${i}`, 'none')}</g>`).join('');
const chips = (name, title, list, many, small) => `<fieldset id="g-${name}" aria-describedby="e-${name}"><legend>${title}${small ? ` <small>${small}</small>` : ''}</legend><div class="chips">${list.map(v => `<label><input type="${many ? 'checkbox' : 'radio'}" name="${name}" value="${v}"><span>${v}</span></label>`).join('')}</div><span class="err" id="e-${name}" hidden></span></fieldset>`;
const field = (n, title, attrs, small = '', more = '') => `<label class="f"><b>${title}${small ? ` <small>${small}</small>` : ''}</b><input name="${n}" ${attrs} aria-describedby="e-${n}">${more}<span class="err" id="e-${n}" hidden></span></label>`;

export const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="only light"><meta name="theme-color" content="#0A3440"><meta name="robots" content="noindex">
<!--meta--><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Fraunces:wght@700&family=Figtree:wght@500;600;700&display=swap" rel="stylesheet">
<style>${CSS}</style>${VISITS}</head><body>
<header class="top"><span class="w">${WORDMARK}</span><h1>Let’s book your visit</h1>
<div class="port"><div class="arch"><svg class="sky" viewBox="400 118 460 380" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${sky}</svg></div><svg class="gild" viewBox="0 0 500 590" aria-hidden="true"><path pathLength="1" d="M-20 590V250a270 270 0 0 1 540 0V590"/></svg></div></header>
<main class="low"><noscript><p>This form needs JavaScript. Please turn it on, or reply in the chat where you got this link.</p></noscript>
<div class="dots" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
<form novalidate>
<section class="step"><div id="home" class="home" hidden></div>
<h2 tabindex="-1" id="s1">When would you like to visit?</h2><p class="sub">Please pick what suits you. We will call the landlord and do our best to get you one of these times.</p>
${field('home', 'Which home would you like to see?', 'type="text" maxlength="200" placeholder="Address or link"')}
<fieldset id="g-days" aria-describedby="e-days"><legend>Day <small>choose up to ${MAX_DAYS}</small></legend><div class="chips days"></div><span class="err" id="e-days" hidden></span></fieldset>
${chips('times', 'Time', WINDOWS.map(w => w[0]), true, 'choose any that work')}
<div class="nav"><button type="button" class="btn next">Next</button></div></section>
<section class="step" hidden><h2 tabindex="-1">A few questions from the landlord</h2><p class="sub">When we call to book your visit, the landlord usually asks us these. Could you please help us with the answers?</p>
${chips('people', 'How many people will live in the home?', PEOPLE)}
${chips('signers', 'How many people will sign the lease?', SIGNERS, false, 'the main lease holders')}
${field('move', 'When would you like to move in?', 'type="date"')}
<div class="know"><b>Please read this first</b><p>Landlords only count income with proof. They usually turn down cash income, even when it is high. We do not want you to spend your time on a visit and then be refused.</p></div>
${chips('cash', 'Is any of the income you want to count paid in cash, with no proof?', CASH)}
<div class="tip stop" id="t-cash" role="alert" hidden><b>We are sorry, we cannot arrange a visit with cash income.</b><p>If you also have income with proof, and it is enough for the rent without the cash, choose “No” and enter only that income.</p></div>
<div class="nav"><button type="button" class="btn back">Back</button><button type="button" class="btn next">Next</button></div></section>
<section class="step" hidden><h2 tabindex="-1" id="s3">Income and credit</h2><p class="sub" id="s3sub">Landlords check these for everyone who signs the lease.</p>
${[1, 2].map(n => `<div class="signer" id="signer${n}"><h3>${n === 1 ? 'First' : 'Second'} lease holder</h3>
${field(`income${n}`, 'Income a month, before tax', 'type="text" inputmode="numeric" maxlength="12" placeholder="$"', '', `<span class="hint" id="year${n}" aria-live="polite">${n === 1 ? 'Only income with proof. Do not count cash.' : 'Only income with proof. Enter 0 if this person has none.'}</span>`)}
${chips(`proof${n}`, 'What proof can you show?', PROOF, true, 'choose all you have')}
${chips(`credit${n}`, 'Credit score', CREDIT, false, 'your best guess is fine')}<p class="tip" id="t-credit${n}" role="status" hidden>Thank you for being honest. Most landlords say no to a score below 600, so a visit may not be possible. If someone with a stronger score can co-sign, please say so in the note.</p></div>`).join('\n')}
${chips('rented', 'Rental history', RENTED)}
<p class="small">Your answers stay private. We share them with the landlord or their agent to book your visit, and nobody else.</p>
<div class="nav"><button type="button" class="btn back">Back</button><button type="button" class="btn next">Next</button></div></section>
<section class="step" hidden><h2 tabindex="-1">Where can we send your confirmation?</h2><p class="sub">If the landlord can offer you a visit, we will email you here.</p>
${field('name', 'Name', 'type="text" autocomplete="name" maxlength="100"')}${field('email', 'Email', 'type="email" autocomplete="email" inputmode="email" autocapitalize="none" maxlength="200"', '', '<button type="button" class="fix" id="fix" hidden></button>')}${field('phone', 'Phone', 'type="tel" autocomplete="tel" inputmode="tel" maxlength="30"', 'optional')}
<label class="f"><b>Anything the landlord should know? <small>optional</small></b><textarea name="note" maxlength="300" rows="3" placeholder="Pets, parking spots you need, a co-signer, your lease length"></textarea></label>
<input class="trap" type="text" name="tour_check" tabindex="-1" autocomplete="off" aria-hidden="true">
<p class="err" id="e-send" role="alert" hidden></p>
<div class="nav"><button type="button" class="btn back">Back</button><button type="submit" class="btn send">Book a visit</button></div>
<p class="small">We use your details only to arrange this visit.</p></section>
<section class="step done" hidden><div class="tick"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M5 12.500l5 5L19.500 7"/></svg></div><h2 tabindex="-1" id="thanks">Thank you.</h2><p class="sub">We will check your times with the landlord. If they can offer you a visit, you will get an email from us. Your visit is booked only once you have that email, so please wait for it before you travel. If you do not hear from us within 2 days, a visit was not possible this time.</p><div class="more"><span class="w">${WORDMARK}</span><p id="moretext">While you wait, have a look at more rentals.</p><a class="btn" id="see" href="/?pt=res-rent">See rentals across the GTA</a></div></section>
</form>
<footer class="foot"><p>HomeLife Miracle Realty Ltd., Brokerage</p><p class="small">Not intended to solicit buyers or sellers already under contract with a brokerage. <a href="/privacy">Privacy policy</a></p></footer></main>
<script>/*home*/${FIRST_JS}${read('./visit.client.js')}</script></body></html>
`;
writeFileSync(new URL('../lib/visitPage.js', import.meta.url), `// Made by visit/build.js. Change the files in visit/, not this one.\nexport const PAGE = ${JSON.stringify(html)};\n`);
