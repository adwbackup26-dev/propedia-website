// Answers for buyers. Dollar examples use the same rules and rates as the listing calculator.
import { ASSUMPTIONS as A } from '../src/data/assumptions.js';
import { minDownPayment, premiumRate } from '../src/utils/monthly.js';
import { mortgagePayment } from '../src/utils/format.js';
import { S, near, table, usd } from './shared.js';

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

export default [
{
  slug: 'income-needed-900000-townhouse-mississauga-brampton', updated: '2026-12-30',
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
  slug: 'minimum-down-payment-ontario', updated: '2026-12-30',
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
  slug: 'closing-costs-peel-halton', updated: '2026-12-30',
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
  slug: 'land-transfer-tax-first-time-buyer-refund', updated: '2026-12-30',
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
  slug: 'freehold-vs-condo-townhouse-vs-potl', updated: '2026-12-30',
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
{
  slug: 'is-basement-apartment-legal-mississauga-brampton-halton', updated: '2026-12-30',
  q: 'How do I know if a basement apartment is legal in Mississauga, Brampton or Halton?',
  short: 'Check with the city, not the listing. Brampton and Mississauga both require second units to be registered, and both publish a list you can check yourself. In Halton and Caledon, call the town building department with the address.',
  body: `<h2>Where to check</h2>
<ul><li><strong>Brampton:</strong> second units, third units and garden suites must be registered to be legal. The city has a map you can search by address. Rental homes with one to four units also need a rental licence.</li>
<li><strong>Mississauga:</strong> second units must be registered. The city publishes a list of registered units.</li>
<li><strong>Milton, Oakville, Burlington, Halton Hills and Caledon:</strong> rules differ by town. Ask if the unit has a building permit that was closed, and if registration is needed.</li></ul>
<h2>What makes a unit legal</h2>
<p>In general, the zoning must allow it, the work must have a building permit that passed final inspection, and the unit must meet fire and electrical safety rules. Fire separation, smoke and carbon monoxide alarms, ceiling height and safe exits all matter.</p>
<h2>Watch the wording in listings</h2>
<p>"In-law suite", "separate entrance" and "potential for income" do not mean legal. If you are counting on the rent, put a condition in your offer that gives you time to confirm with the city.</p>
<h2>Why it matters</h2>
<p>If a unit is not legal, the city can order changes, your insurance claim could be refused, and your lender may not count the rent. Tell your insurer about any rental unit.</p>`,
  sources: [S.bramp, S.brampMap, S.saug],
},
{
  slug: 'should-i-skip-home-inspection', updated: '2026-12-30',
  q: 'Should I skip the home inspection to win a bidding war?',
  short: 'It is a big risk. Without an inspection condition, you could be locked into a home with costly problems. A safer way to compete is to inspect the home before you make your offer.',
  body: `<h2>What you risk</h2>
<p>An inspection can find problems with the roof, foundation, wiring, plumbing, furnace or moisture. If your offer has no conditions and you find a problem later, you usually still have to close. RECO, which regulates real estate agents in Ontario, calls skipping the inspection a significant risk.</p>
<h2>Safer ways to compete</h2>
<ul><li><strong>Inspect before offer night.</strong> Ask for a visit with an inspector before you bid. You pay for it even if you lose, but you bid with your eyes open.</li>
<li><strong>Keep the condition short.</strong> A few business days is easier for a seller to accept than a week or more.</li>
<li><strong>Read the seller's report, carefully.</strong> If the seller shares one, check who did it and when, and call the inspector with questions.</li>
<li><strong>Compete on other things.</strong> A flexible closing date or a strong deposit can help.</li></ul>
<h2>If you still decide to skip it</h2>
<p>Bring someone who knows houses, ask the age of the roof, furnace, air conditioner and windows, and keep money aside for repairs. Make it your own choice, not one made under pressure.</p>`,
  sources: [S.compete, S.guide],
},
{
  slug: 'how-long-does-it-take-to-buy-a-house', updated: '2026-12-30',
  q: 'How long does it take to buy a house, from first showing to getting the keys?',
  short: 'Plan for about three to five months. Finding the right home often takes one to two months, and closing is usually 30 to 90 days after your offer is accepted.',
  body: `<h2>A typical timeline</h2>
${table(['Step', 'Usual time'], [['Mortgage pre-approval', 'A few days to 2 weeks'], ['Seeing homes', '1 to 2 months, sometimes longer'], ['Offer and negotiation', '1 to 3 days'], ['Conditions, such as financing and inspection', 'About 5 to 10 days'], ['Closing', '30 to 90 days after the offer']])}
<p class="n">These are our estimates. Your timeline depends on your budget, the area and the seller.</p>
<h2>What happens before closing</h2>
<ul><li>Your lender gives final approval and may order an appraisal.</li><li>Your lawyer checks the title and prepares the papers.</li><li>You arrange home insurance, which the lender needs to see.</li><li>You visit the home again, if your offer allows it.</li><li>You send the rest of your down payment and the closing costs to your lawyer.</li></ul>
<h2>How to save time</h2>
<p>Get pre-approved first, keep your documents ready, and agree on your must-haves before you start touring. If you rent, check your notice period. Most monthly tenants need to give 60 days.</p>`,
  sources: [S.guide, S.ltb],
},
{
  slug: 'what-does-a-buyers-agent-do-who-pays', updated: '2026-12-30',
  q: "What does a buyer's agent do, and who pays them in Ontario?",
  short: "A buyer's agent works for you: finding homes, checking value, preparing your offer and negotiating. You agree on the fee in writing. Often the seller covers some or all of it, but if they do not, you pay the difference.",
  body: `<h2>What you should expect</h2>
<ul><li>Honest advice on price, based on recent sales.</li><li>Homes that match your budget and needs, including the drawbacks.</li><li>An offer with conditions that protect you.</li><li>Negotiation on your side, not the seller's.</li><li>Help until you get the keys.</li></ul>
<p>As a client, you are owed loyalty and confidentiality, and your agent must avoid conflicts of interest or tell you about them.</p>
<h2>How the fee works</h2>
<p>Fees are not set by law or by any real estate board. You and the brokerage agree on them in a written buyer representation agreement. The seller decides what, if anything, to offer the buyer's brokerage.</p>
<p>Example: you agree to 2.5% and the seller offers 2%. You could owe the other 0.5%, plus HST. Ask how this works before you sign.</p>
<h2>Check before you sign</h2>
<ul><li>The end date and the area it covers</li><li>The fee, and what happens if the seller pays less</li><li>How either side can cancel</li><li>The holdover period, which can apply after the agreement ends</li></ul>
<p>Your agent must give you the RECO Information Guide before helping you. Read it. It explains your rights in plain words.</p>`,
  sources: [S.guide, S.know],
},
{
  slug: 'fhsa-and-rrsp-home-buyers-plan', updated: '2026-12-30',
  q: "How can I use my FHSA and RRSP to buy my first home?",
  short: "You can use both for the same home. An FHSA holds up to $40,000 of contributions, and the Home Buyers' Plan lets you take up to $60,000 from your RRSP. A couple who both qualify could use up to $200,000, plus any growth in the FHSAs.",
  body: `<h2>Side by side</h2>
${table(['', 'FHSA', "RRSP Home Buyers' Plan"], [['Limit per person', '$8,000 of room a year, $40,000 in total', '$60,000'], ['Tax break when you put money in', 'Usually yes', 'Usually yes'], ['Tax when you take it out for a home', 'None', 'None, if you repay it on time'], ['Pay it back?', 'No', 'Yes, over 15 years']])}
<h2>Simple rules to remember</h2>
<ul><li><strong>Open the FHSA early.</strong> Room starts only after you open one, even with a small amount.</li>
<li><strong>Unused FHSA room carries forward,</strong> up to $8,000.</li>
<li><strong>RRSP money should sit for 90 days</strong> before you withdraw it, or you may lose the deduction.</li>
<li><strong>You get a break before repaying.</strong> If your first withdrawal is between 2026 and 2028, repayment starts in the fifth year after it. Withdraw in 2027, and your first repayment year is 2032.</li>
<li><strong>Miss an RRSP repayment</strong> and that year's amount is added to your income.</li>
<li><strong>You need a signed agreement</strong> to buy or build before you withdraw.</li></ul>
<h2>Which one first?</h2>
<p>Many first-time buyers fill the FHSA first, because it does not have to be repaid. Each program has its own test for who counts as a first-time buyer, so confirm with your bank or an accountant before you move money.</p>`,
  sources: [S.fhsa, S.hbp],
},
{
  slug: 'what-conditions-to-put-in-an-offer', updated: '2026-12-30',
  q: 'What conditions should I put in my offer on a home?',
  short: 'The three most common are financing, home inspection and, for a condo or POTL, a lawyer review of the status certificate. Each one gives you a set number of days to check something before the deal is final.',
  body: `<h2>Common conditions</h2>
<ul><li><strong>Financing:</strong> your lender approves this home, not only you. A pre-approval is not a final yes.</li>
<li><strong>Home inspection:</strong> you are satisfied with the condition of the home.</li>
<li><strong>Status certificate:</strong> your lawyer reviews the condo or common elements corporation.</li>
<li><strong>Insurance:</strong> useful for older homes with old wiring, plumbing or oil tanks.</li>
<li><strong>Legal second unit:</strong> you confirm with the city that the basement unit is legal.</li>
<li><strong>Sale of your current home:</strong> you only buy if yours sells. Sellers accept this less often.</li></ul>
<h2>How they work</h2>
<p>You usually have about five to ten days, whatever the offer says. If you are happy, you sign a notice or waiver and the deal becomes firm. If not, and the condition is written properly, the deal ends and your deposit comes back.</p>
<h2>Two things to remember</h2>
<p>You need to act in good faith. A condition is there to check something real, not to keep a home on hold. And watch the deadline: miss it and, with most standard wording, the deal ends.</p>`,
  sources: [S.guide, S.compete, S.condo],
},
{
  slug: 'how-do-bidding-wars-work-ontario', updated: '2026-12-30',
  q: 'How do bidding wars work in Ontario, and can I see the other offers?',
  short: 'You have the right to know how many other written offers there are. You only see what is in them if the seller chooses to share. The seller can accept any offer, counter one, or reject them all.',
  body: `<h2>What you will be told</h2>
<ul><li><strong>Always:</strong> the number of competing written offers, once you have made one.</li><li><strong>Only if the seller agrees:</strong> details such as price or closing date.</li><li><strong>Never:</strong> personal information that identifies another buyer.</li></ul>
<p>The seller can also decide to share what is in your offer. Ask your agent about this before you submit.</p>
<h2>How to prepare</h2>
<ul><li>Look at recent sales of similar homes, not the asking price. Some homes are listed low to attract offers.</li><li>Choose your top number the day before, when you are calm.</li><li>Have your deposit ready. It is usually due within 24 hours.</li><li>Ask what closing date the seller prefers.</li></ul>
<h2>Know when to stop</h2>
<p>If the bank's appraisal comes in below your price, you may need to pay the difference in cash. If your limit is $900,000, then $910,000 is not a win. There will be another home.</p>`,
  sources: [S.compete, S.know, S.guide],
},
];
