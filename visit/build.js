// Strangers open this page, so it must never show Anirudha's name, photo, phone, RECO number or other contact details.
// The email tick box names the brokerage, its address and the website, which is what Canada's anti-spam law asks for. It must start unticked.
// RECO Bulletin 5.1: the brokerage name has to stay, easy to read. An agent's name is needed only when the page mentions an agent, so it does not.
// Plain, short English on purpose: many people who fill this in are new to the language.
// Writes lib/visitPage.js: the visit form, propedia.ca/booking/<MLS number>. lib/visit.js adds the home and sends it. Looks like the free consult form.
import { readFileSync, writeFileSync } from 'node:fs';
import { drawScene } from '../src/utils/cityScenes.js';
import { WORDMARK, FIRST_JS } from '../lib/wordmark.js';
import { VISITS } from '../lib/visits.js';
import { CREDIT, MAX_DAYS, OTHER, PAID, PEOPLE, PROOF, RENTED, SIGNERS, SOURCE, WINDOWS } from '../lib/visitOptions.js';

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
<h2 tabindex="-1" id="s1">When do you want to visit?</h2><p class="sub">Choose your days and times. Then we ask the landlord.</p>
${field('home', 'Which home do you want to see?', 'type="text" maxlength="200" placeholder="Address or link"')}
<fieldset id="g-days" aria-describedby="e-days"><legend>Day <small>choose 1, 2 or 3 days</small></legend><div class="chips days"></div><span class="err" id="e-days" hidden></span></fieldset>
${chips('times', 'Time', WINDOWS.map(w => w[0]), true, 'choose all the times you can come')}
<div class="nav"><button type="button" class="btn next">Next</button></div></section>
<section class="step" hidden><h2 tabindex="-1">About you</h2><p class="sub">The landlord asks us these questions. Please help us answer.</p>
${chips('people', 'How many people will live in the home?', PEOPLE, false, 'count everyone')}
${chips('signers', 'Who will sign the lease?', SIGNERS, false, 'the lease is the rent contract')}
${field('move', 'When do you want to move in?', 'type="date"')}
${chips('paid', 'How do you get paid?', PAID, false, 'everyone who signs')}
<div class="tip stop" id="t-cash" role="alert" hidden><b>Sorry, we cannot book a visit for you.</b><p>Landlords need to see papers for your income. They do not accept cash.</p><p>Do you put your cash in the bank every month? Then choose “Both”.</p></div>
<div class="tip" id="t-both" role="status" hidden>On the next page, write only the income that goes into your bank. Landlords do not count cash.</div>
<div class="nav"><button type="button" class="btn back">Back</button><button type="button" class="btn next">Next</button></div></section>
<section class="step" hidden><h2 tabindex="-1" id="s3">Your income</h2><p class="sub">Please write only what is true. The landlord will ask to see your papers.</p>
${[1, 2, 3].map(n => `<div class="signer" id="signer${n}"${n > 1 ? ' hidden' : ''}><h3>${n === 1 ? 'You' : `Person ${n}`}</h3>
${chips(`source${n}`, n === 1 ? 'What is your income from?' : 'What is this person’s income from?', SOURCE, false, 'choose the main one')}<p class="tip" id="t-none${n}" role="status" hidden>That is OK. One person can have all the income.</p><p class="tip" id="t-self${n}" role="status" hidden>Landlords usually ask self-employed people for tax papers from the last 2 years, and bank statements.</p>
<div id="money${n}">${field(`work${n}`, n === 1 ? 'Your monthly income' : 'Monthly income of this person', 'type="text" inputmode="numeric" maxlength="12" placeholder="$"', `<span id="tax${n}">before tax</span>`)}
${field(`other${n}`, `<span id="lo${n}">Other monthly income</span>`, 'type="text" inputmode="numeric" maxlength="12" placeholder="$"', `<span id="ho${n}"></span>`)}
<div id="k${n}" hidden>${chips(`kind${n}`, 'What kind?', OTHER, true, 'choose all')}</div>
<p class="total" id="year${n}" aria-live="polite" hidden></p></div>
${chips(`proof${n}`, 'Which papers can you show?', PROOF, true, 'choose all you have')}
${chips(`credit${n}`, 'Credit score', CREDIT, false, 'it shows if you pay bills on time. A guess is OK')}<p class="tip" id="t-credit${n}" role="status" hidden>Thank you for the true answer. Most landlords say no to a score below 600, so a visit may not be possible. Can another person sign with you? Tell us on the next page.</p></div>`).join('\n')}
${chips('rented', 'Do you rent a home now?', RENTED)}
<p class="small">Your answers are private. We show them only to the landlord or the landlord’s agent.</p>
<div class="nav"><button type="button" class="btn back">Back</button><button type="button" class="btn next">Next</button></div></section>
<section class="step" hidden><h2 tabindex="-1">Your name and email</h2><p class="sub">If the landlord says yes, we will email you.</p>
${field('name', 'Name', 'type="text" autocomplete="name" maxlength="100"')}${field('email', 'Email', 'type="email" autocomplete="email" inputmode="email" autocapitalize="none" maxlength="200"', '', '<button type="button" class="fix" id="fix" hidden></button>')}${field('phone', 'Phone', 'type="tel" autocomplete="tel" inputmode="tel" maxlength="30"', 'you can leave this empty')}
<label class="f"><b>Do you want to tell the landlord anything? <small>you can leave this empty</small></b><textarea name="note" maxlength="300" rows="3" placeholder="Pets, parking, a person who can also sign"></textarea></label>
<label class="agree"><input type="checkbox" name="marketing"><span><b>Yes, email me similar homes in the same area.</b> Also renting tips. You can stop the emails any time. From Propedia, HomeLife Miracle Realty Ltd., Brokerage, 1339 Matheson Blvd E, Mississauga, ON L4W 1R1, propedia.ca</span></label>
<input class="trap" type="text" name="tour_check" tabindex="-1" autocomplete="off" aria-hidden="true">
<p class="err" id="e-send" role="alert" hidden></p>
<div class="nav"><button type="button" class="btn back">Back</button><button type="submit" class="btn send">Book a visit</button></div>
<p class="small">We use your answers to book your visit. We send other emails only if you tick the box.</p></section>
<section class="step done" hidden><div class="tick"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M5 12.500l5 5L19.500 7"/></svg></div><h2 tabindex="-1" id="thanks">Thank you.</h2><p class="sub">Now we ask the landlord.</p><ul class="after"><li><b>Landlord says yes:</b> you get an email from us. Then your visit is booked.</li><li><b>Before the email:</b> please do not go to the home.</li><li><b>No email after 2 days:</b> sorry, a visit is not possible this time.</li></ul><div class="more"><span class="w">${WORDMARK}</span><p id="moretext">You can look at more homes now.</p><a class="btn" id="see" href="/?pt=res-rent">See rentals across the GTA</a></div></section>
</form>
<footer class="foot"><p>HomeLife Miracle Realty Ltd., Brokerage</p><p class="small">Not intended to solicit buyers or sellers already under contract with a brokerage. <a href="/privacy">Privacy policy</a></p></footer></main>
<script>/*home*/${FIRST_JS}${read('./visit.client.js')}</script></body></html>
`;
writeFileSync(new URL('../lib/visitPage.js', import.meta.url), `// Made by visit/build.js. Change the files in visit/, not this one.\nexport const PAGE = ${JSON.stringify(html)};\n`);
