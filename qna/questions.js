// Every answer on propedia.ca/qna. Add one here and the page, the list and the sitemap update by themselves.
// Dollar examples are worked out below, from the same rules and rates as the listing calculator.
import { ASSUMPTIONS as A } from '../src/data/assumptions.js';
import { minDownPayment, premiumRate } from '../src/utils/monthly.js';
import { mortgagePayment } from '../src/utils/format.js';

const usd = n => '$' + Math.round(n).toLocaleString('en-CA');
const near = (n, step) => usd(Math.round(n / step) * step);
const table = (head, rows) => `<div class="t"><table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td data-h="${head[i]}">${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;

/** Ontario land transfer tax on a home with one or two units. */
export const landTransferTax = p => [[55000, .005], [250000, .01], [400000, .015], [2000000, .02], [Infinity, .025]]
  .reduce(([sum, from], [to, rate]) => [sum + Math.max(0, Math.min(p, to) - from) * rate, to], [0, 0])[0];

const TAX = 450, HEAT = 150, HOUSING = 0.39;
/** Yearly income where housing costs reach 39%, at the stress test rate. */
export function incomeNeeded(price, down, years, rate) {
  const loan = (price - down) * (1 + premiumRate(price, down, years));
  return (mortgagePayment(loan, Math.max(rate + 2, 5.25), years) + TAX + HEAT) * 12 / HOUSING;
}
const P = 900000, MIN = minDownPayment(P);
const income = (down, years) => A.rate[down / P < .2 ? 'insured' : 'uninsured'].map(r => near(incomeNeeded(P, down, years, r), 1000)).join(' to ');
const premium = (P - MIN) * premiumRate(P, MIN, 25);
const ltt = landTransferTax(P);

const S = {
  down:   ['Financial Consumer Agency of Canada: down payment', 'https://www.canada.ca/en/financial-consumer-agency/services/mortgages/down-payment.html'],
  ratios: ['CMHC: calculating GDS and TDS', 'https://www.cmhc-schl.gc.ca/professionals/project-funding-and-mortgage-financing/mortgage-loan-insurance/calculating-gds-tds'],
  rules:  ['CMHC: requirements for mortgage loan insurance', 'https://www.cmhc-schl.gc.ca/consumers/home-buying/mortgage-loan-insurance-for-consumers/what-are-the-general-requirements-to-qualify-for-homeowner-mortgage-loan-insurance'],
  cost:   ['CMHC: mortgage loan insurance cost', 'https://www.cmhc-schl.gc.ca/consumers/home-buying/mortgage-loan-insurance-for-consumers/cmhc-mortgage-loan-insurance-cost'],
  thirty: ['Department of Finance Canada: 30-year mortgage rules', 'https://www.canada.ca/en/department-finance/news/2024/09/delivering-the-boldest-mortgage-reforms-in-decades.html'],
  ltt:    ['Government of Ontario: calculating land transfer tax', 'https://www.ontario.ca/document/land-transfer-tax/calculating-land-transfer-tax'],
  refund: ['Government of Ontario: refund for first-time homebuyers', 'https://www.ontario.ca/document/land-transfer-tax/land-transfer-tax-refunds-first-time-homebuyers'],
  condo:  ['Condominium Act, 1998 (sections 76, 138 and 139)', 'https://www.ontario.ca/laws/statute/98c19'],
};

export const TOPICS = ['Buying a freehold home'];

export const QUESTIONS = [
{
  slug: 'income-needed-900000-townhouse-mississauga-brampton', topic: TOPICS[0], updated: '2026-12-30',
  q: 'How much income do I need to buy a $900,000 townhouse in Mississauga or Brampton?',
  short: `Roughly ${income(MIN, 25)} a year before tax, for the whole household, with the minimum down payment and a 25-year mortgage. With 20% down, it is closer to ${income(P * .2, 25)}.`,
  body: `<h2>What changes the number</h2>
${table(['Your plan', 'Down payment', 'Household income'], [
  ['Minimum down, 25 years', usd(MIN), income(MIN, 25)],
  ['Minimum down, 30 years', usd(MIN), income(MIN, 30)],
  ['20% down, 25 years', usd(P * .2), income(P * .2, 25)],
  ['20% down, 30 years', usd(P * .2), income(P * .2, 30)]])}
<p class="n">These are our estimates for a freehold townhouse, not a mortgage approval. We used 5-year fixed rates of ${A.rate.insured.join('% to ')}% with under 20% down and ${A.rate.uninsured.join('% to ')}% with 20% down (checked ${A.checked}), ${usd(TAX)} a month for property tax and ${usd(HEAT)} for heat.</p>
<h2>How a lender works it out</h2>
<p><strong>They test you at a higher rate.</strong> Banks check that you could still pay at your rate plus 2%, or 5.25%, whichever is higher. This is called the stress test.</p>
<p><strong>They limit your housing costs.</strong> For a CMHC-insured mortgage, the mortgage payment, property tax, heat and half of any condo fee can use up to 39% of your income before tax.</p>
<p><strong>They limit your total debt.</strong> Add car loans, credit cards and other debts, and the total can reach 44%. Other lenders set their own limits, and some are stricter.</p>
<h2>Ways to need less income</h2>
<ul><li>Pay off a car loan or credit cards first, if your debts push you past the 44% limit.</li>
<li>Buy with a spouse or a family member whose income also counts.</li>
<li>Ask about a 30-year mortgage. With under 20% down, it is open to first-time buyers and to buyers of new homes. You pay less each month but more interest in total.</li>
<li>Look at homes with a legal second unit. Some lenders count part of the rent.</li></ul>
<p>Get a pre-approval before you tour homes, so you know your real number.</p>`,
  sources: [S.ratios, S.down, S.thirty],
},
{
  slug: 'minimum-down-payment-ontario', topic: TOPICS[0], updated: '2026-12-30',
  q: 'What is the minimum down payment on a home from $500,000 to $1.5 million?',
  short: `You need 5% of the first $500,000, plus 10% of the rest. On a $900,000 home, that is ${usd(MIN)}. At $1.5 million or more, the minimum jumps to 20%.`,
  body: `<h2>Minimum down payment by price</h2>
${table(['Home price', 'Minimum down', 'Share of price'], [500000, 600000, 700000, 800000, 900000, 1000000, 1200000, 1400000, 1500000].map(p => [usd(p), usd(minDownPayment(p)), `${(minDownPayment(p) / p * 100).toFixed(1)}%`]))}
<h2>Under 20% down means mortgage insurance</h2>
<p>This insurance protects the lender, not you, but you pay for it. It costs 2.8% to 4% of the loan with a regular down payment, and it is normally added to your mortgage.</p>
<p>On a $900,000 home with ${usd(MIN)} down, it adds about ${usd(premium)}. Ontario also charges 8% tax on that amount. The tax, about ${usd(premium * .08)}, cannot go on the mortgage, so you need it in cash.</p>
<h2>Where the money can come from</h2>
<p>Savings, money from selling a property, and a gift from a relative that you do not have to repay are all standard sources. Your lender will ask for proof, so keep your bank statements.</p>
<h2>Plan for the deposit too</h2>
<p>In Ontario, the deposit is usually due within 24 hours of your offer being accepted. It counts toward your down payment, but the money has to be ready to move. Keep it out of anything that takes days to cash in.</p>`,
  sources: [S.down, S.rules, S.cost],
},
{
  slug: 'closing-costs-peel-halton', topic: TOPICS[0], updated: '2026-12-30',
  q: 'What closing costs should I budget for in Peel and Halton?',
  short: `Set aside 1.5% to 4% of the price, on top of your down payment. On a $900,000 resale home, that is ${usd(P * .015)} to ${usd(P * .04)}. Land transfer tax is usually the biggest part.`,
  body: `<h2>Example: a $900,000 resale freehold</h2>
${table(['Cost', 'Amount'], [
  ['Ontario land transfer tax', `${usd(ltt)}, or ${usd(ltt - 4000)} with the full first-time buyer refund`],
  ['Tax on mortgage insurance', `About ${usd(premium * .08)} with the minimum down payment, or $0 with 20% down`],
  ['Lawyer and title insurance', '$2,000 to $3,500'],
  ['Home inspection', '$450 to $700'],
  ['Adjustments', 'Depends on the closing date'],
  ['Moving and setup', 'Depends on your move']])}
<p class="n">The lawyer and inspection figures are our estimates. Ask for written quotes.</p>
<h2>What are adjustments?</h2>
<p>If the seller has already paid property tax or a monthly fee past your closing date, you pay them back for your share. Your lawyer gives you the exact amount before closing.</p>
<h2>Good news for Peel and Halton buyers</h2>
<p>Toronto charges its own land transfer tax on top of Ontario's. Mississauga, Brampton, Caledon, Oakville, Burlington, Milton and Halton Hills do not. On the same $900,000 price, that saves you a second tax bill of about the same size.</p>
<h2>Buying a brand-new home?</h2>
<p>New homes have different costs, including HST and builder charges. Have a lawyer read the builder's agreement before you commit, and ask what is included in the price.</p>`,
  sources: [S.rules, S.ltt, S.refund, S.cost],
},
{
  slug: 'land-transfer-tax-first-time-buyer-refund', topic: TOPICS[0], updated: '2026-12-30',
  q: 'How much is land transfer tax in Ontario, and what do first-time buyers get back?',
  short: `On a $900,000 home in Peel or Halton, the tax is ${usd(ltt)}. First-time buyers who qualify get up to $4,000 back, which brings it down to ${usd(ltt - 4000)}.`,
  body: `<h2>The tax by price</h2>
${table(['Home price', 'Land transfer tax', 'After full refund'], [600000, 700000, 800000, 900000, 1000000, 1200000, 1500000].map(p => [usd(p), usd(landTransferTax(p)), usd(landTransferTax(p) - 4000)]))}
<p class="n">For homes outside Toronto. Toronto adds its own tax.</p>
<h2>How it is worked out</h2>
<p>Like income tax, each part of the price has its own rate:</p>
<ul><li>First $55,000: 0.5%</li><li>$55,000 to $250,000: 1%</li><li>$250,000 to $400,000: 1.5%</li><li>$400,000 to $2 million: 2%</li><li>Above $2 million: 2.5%, for homes with one or two units</li></ul>
<h2>Who gets the refund</h2>
<p>All of these need to be true:</p>
<ul><li>You are 18 or older.</li><li>You are a Canadian citizen or permanent resident. If you are not one yet at closing, you have 18 months after registration to become one and apply.</li>
<li>You have never owned a home, or a share of one, anywhere in the world.</li><li>Your spouse has not owned a home while being your spouse.</li><li>You move in within nine months, and it is your main home.</li></ul>
<p>If you buy with someone who does not qualify, you may get only part of the refund. Ask your lawyer before you decide whose names go on title.</p>
<h2>How to claim it</h2>
<p>Your lawyer can usually claim it when the home is registered, so you pay less on closing day. If that is missed, you can apply to Ontario within 18 months of registration.</p>`,
  sources: [S.ltt, S.refund],
},
{
  slug: 'freehold-vs-condo-townhouse-vs-potl', topic: TOPICS[0], updated: '2026-12-30',
  q: 'Freehold, condo townhouse or POTL: what is the difference?',
  short: 'With a freehold, you own the house and land and pay no condo fee. With a condo townhouse, you own a unit and share the rest through a monthly fee. A POTL is in between: you own the house and land, plus a share of something like a private road, with a monthly fee.',
  body: `<h2>Side by side</h2>
${table(['', 'Freehold', 'POTL', 'Condo townhouse'], [
  ['You own', 'House and land', 'House and land, plus a share of common areas', 'Your unit, plus a share of common areas'],
  ['Monthly fee', 'None', 'Yes, often smaller', 'Yes'],
  ['Roof and outside repairs', 'You', 'Usually you', 'Usually the condo corporation'],
  ['Private road and snow', 'Normally a city street', 'Shared through the fee', 'Shared through the fee'],
  ['Status certificate', 'No', 'Yes', 'Yes']])}
<h2>What POTL means</h2>
<p>POTL stands for "parcel of tied land". Your lot is legally tied to a share of a common elements condo corporation. You cannot sell the house and keep the share, or stop paying the fee because you do not use the road. If the fee goes unpaid, the corporation can put a lien on your property.</p>
<p>These homes are often advertised as freehold, which is true. That is why you should always ask one extra question: <strong>"Is there a monthly fee, and what does it cover?"</strong></p>
<h2>Check the status certificate</h2>
<p>For a POTL or a condo, have your lawyer review this document before your offer becomes firm. It shows the fees, the reserve fund and the rules. The corporation has 10 days to provide it once it has the request and the fee, so order it early.</p>
<h2>Which one suits you?</h2>
<ul><li><strong>Freehold:</strong> you want control and no fee, and you will save for your own repairs.</li>
<li><strong>POTL:</strong> you want to own the land and do not mind a fee for shared areas.</li>
<li><strong>Condo townhouse:</strong> you want less outside work, or a lower price matters more than a fee.</li></ul>
<p>Compare the full monthly cost, not only the price. A cheaper home with a high fee can cost the same each month.</p>`,
  sources: [S.condo],
},
];
