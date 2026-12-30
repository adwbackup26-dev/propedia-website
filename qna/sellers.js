// Answers for sellers.
import { S, table, usd } from './shared.js';

const P = 900000;

export default [
{
  slug: 'how-to-price-my-home-to-sell', updated: '2026-12-30',
  q: 'How do I price my home to sell in Peel or Halton?',
  short: 'Start with what similar homes near you sold for in the last 90 days, not what others are asking. Then adjust for size, condition, lot, parking and basement. The first two weeks matter most, so price it right from day one.',
  body: `<h2>What sets the price</h2>
<ul><li><strong>Recent sales:</strong> three to six similar homes, as close as possible and as recent as possible.</li><li><strong>Differences:</strong> a finished basement, new kitchen, extra parking or a busy road all change the value.</li><li><strong>Your competition:</strong> buyers will compare you with every similar home for sale this week.</li><li><strong>The market now:</strong> if homes like yours are sitting for weeks, last spring's price will not work.</li></ul>
<h2>Three ways to price</h2>
${table(['Approach', 'Good when', 'Risk'], [['At market value', 'Most of the time', 'Few surprises'], ['Below value, with an offer date', 'Homes are few and buyers are many', 'Offers may come in lower than you hoped'], ['Above value', 'Rarely', 'The home sits, and buyers wonder why']])}
<h2>What not to use</h2>
<p>Your tax assessment is not market value. Online estimates have not seen inside your home. What you paid, or what you need, does not change what buyers will pay.</p>
<h2>If it does not sell</h2>
<p>If you have showings but no offers, the price is usually a little high. If you have no showings, it is usually well off. Ask your agent for a clear plan for week three before you list.</p>`,
  sources: [S.guide],
},
{
  slug: 'cost-of-selling-a-home-ontario', updated: '2026-12-30',
  q: 'How much does it cost to sell a home in Ontario?',
  short: 'The main cost is real estate commission, which you negotiate, plus 13% HST on it. Add a lawyer, any mortgage penalty, and money to prepare the home. Ontario sellers do not pay land transfer tax.',
  body: `<h2>What to budget for</h2>
${table(['Cost', 'What to know'], [['Commission', 'Negotiable, set in your listing agreement'], ['HST', '13% on the commission'], ['Lawyer', 'About $1,000 to $2,000'], ['Mortgage penalty', 'Only if you break your mortgage early. It can be large.'], ['Cleaning, repairs, staging', 'From a few hundred dollars to several thousand'], ['Moving', 'Depends on distance and size']])}
<p class="n">The lawyer figure is our estimate. Ask for a quote.</p>
<h2>How to work out the commission</h2>
<p>There is no standard rate in Ontario. Each 1% on a ${usd(P)} sale is ${usd(P * .01)}, plus ${usd(P * .01 * .13)} HST. Multiply that by the total rate you agree to.</p>
<p>Your agreement should show how much goes to your own brokerage and what, if anything, you offer the buyer's brokerage. Ask what the fee includes: photos, staging advice, advertising and open houses.</p>
<h2>Before you list</h2>
<p>Call your lender and ask for your exact penalty today, in writing. Then ask your agent for an estimate of what you will have left after all costs. That number matters more than the sale price.</p>`,
  sources: [S.guide, S.prepay],
},
{
  slug: 'sell-first-or-buy-first', updated: '2026-12-30',
  q: 'Should I sell my home first or buy first?',
  short: 'Selling first is safer for most people, because you know exactly how much you have. Buying first can work if you can carry both homes for a while, or if homes like yours are selling fast.',
  body: `<h2>Side by side</h2>
${table(['', 'Sell first', 'Buy first'], [['Main benefit', 'You know your budget', 'You know where you are going'], ['Main risk', 'You may need a short-term place', 'You may pay for two homes'], ['Best when', 'Homes are selling slowly', 'Homes like yours sell fast']])}
<h2>Ways to lower the risk</h2>
<ul><li><strong>Long closing:</strong> sell with a 60 to 90 day closing, so you have time to buy.</li><li><strong>Overlap a few days:</strong> close on the new home first and move without a rush. Ask your lender about bridge financing, which covers the gap.</li><li><strong>Sale condition:</strong> make your purchase depend on selling your home. Some sellers say no.</li></ul>
<h2>Ask your lender these three questions</h2>
<ul><li>Can I qualify if I own both homes for a month or two?</li><li>What does bridge financing cost, and do you need a firm sale first?</li><li>Can I move my mortgage to the new home?</li></ul>
<p>Lenders usually want a firm sale on your current home before they offer a bridge loan.</p>`,
  sources: [S.prepay, S.guide],
},
{
  slug: 'what-to-fix-before-selling', updated: '2026-12-30',
  q: 'What should I fix before I sell, and what can I leave?',
  short: 'Fix what buyers notice in the first minute: clutter, dirt, scuffed walls, poor lighting and small broken things. Skip big renovations. You rarely get back the full cost of a new kitchen or bathroom right before a sale.',
  body: `<h2>Worth doing</h2>
<ul><li>Deep clean, including windows and carpets</li><li>Remove a third of your furniture and most personal items</li><li>Neutral paint where walls are marked or very bright</li><li>Brighter bulbs, all the same colour</li><li>Dripping taps, loose handles, cracked switches, squeaky doors</li><li>Front door, lawn, and snow or leaves on the path</li></ul>
<h2>Think twice</h2>
<ul><li>A new kitchen or bathroom</li><li>Finishing the basement</li><li>Expensive flooring that buyers may not like</li></ul>
<h2>Do not hide problems</h2>
<p>Painting over a water stain is a bad idea. Fix the cause, keep the receipt, and tell buyers. Hiding a defect can lead to a legal claim after closing.</p>
<h2>A simple test</h2>
<p>Stand across the street, then walk in as if you were a buyer. Write down the first five things you notice. Start with those.</p>`,
  sources: [S.defects, S.guide],
},
{
  slug: 'do-i-pay-tax-when-i-sell-my-home', updated: '2026-12-30',
  q: 'Do I pay tax when I sell my home?',
  short: 'Usually not, if it was your main home for every year you owned it. You still have to report the sale on your tax return. If you owned it for less than 365 days, or it was a rental, tax may apply.',
  body: `<h2>Your main home</h2>
<p>The principal residence exemption normally covers the whole gain. Report the sale on your tax return for that year, and name the home as your principal residence. If you forget, contact the CRA quickly, because there can be a penalty.</p>
<h2>Sold in less than 365 days</h2>
<p>The profit is normally treated as business income and is fully taxable, even if you lived there. There are exceptions for life events, such as a death, a separation, a new job far away or a safety concern.</p>
<h2>A rental or a second home</h2>
<p>The gain is normally a capital gain, and half of it is added to your income. If you lived in the home for some years and rented it for others, only part may be exempt.</p>
<h2>A basement unit or home office</h2>
<p>This can affect the exemption in some cases, especially if you made big changes to the home or claimed depreciation on it.</p>
<h2>Keep these papers</h2>
<ul><li>Purchase and sale papers</li><li>Receipts for major improvements</li><li>Legal and commission bills</li></ul>
<p>Living outside Canada when you sell has different rules, and part of the price may be held back. Speak to an accountant before you list.</p>`,
  sources: [S.report, S.home],
},
{
  slug: 'can-i-sell-a-house-with-tenants-ontario', updated: '2026-12-30',
  q: 'Can I sell my house if I have a tenant?',
  short: "Yes. The tenant can stay, and the buyer becomes the new landlord. If the buyer wants to live there, you can give the tenant at least 60 days' notice on Form N12 and one month's rent, but only after you have a signed sale agreement.",
  body: `<h2>Your three options</h2>
<ul><li><strong>Sell with the tenant.</strong> Best for investors. The lease and the rent carry over.</li><li><strong>Buyer moves in.</strong> The buyer, or their close family, must truly plan to live there. This applies to homes with three units or fewer.</li><li><strong>Agree with your tenant.</strong> You can offer money for an earlier move and sign Form N11. The tenant is free to say no.</li></ul>
<h2>Notice for a buyer who moves in</h2>
<ul><li>At least 60 days, ending on the last day of a rental month</li><li>Not before a fixed lease ends</li><li>One month's rent, or another unit the tenant accepts</li></ul>
<p>The newer rule that removes compensation with 120 days' notice is for a landlord's own use. It does not cover a buyer.</p>
<h2>Do not promise an empty home too easily</h2>
<p>If the tenant does not leave, you need an order from the Landlord and Tenant Board, and that can take months. Your lawyer should review any promise of vacant possession before you sign.</p>
<h2>Showings</h2>
<p>Give 24 hours' written notice, between 8 a.m. and 8 p.m. A tenant who is treated well keeps the home tidier and the showings easier.</p>`,
  sources: [S.rta, S.ltb, S.rights],
},
{
  slug: 'what-must-seller-disclose-ontario', updated: '2026-12-30',
  q: 'What do I have to tell buyers about problems with my home?',
  short: 'You must disclose serious hidden defects that you know about, such as something that makes the home unsafe. Problems that a buyer or inspector can easily see are treated differently, but you can never hide them or lie about them.',
  body: `<h2>Two kinds of defects</h2>
<ul><li><strong>Easy to see (patent):</strong> a cracked window or a stained ceiling. A buyer is expected to notice these.</li><li><strong>Hidden (latent):</strong> a basement that floods every spring, or unsafe wiring behind a wall. These are the ones that get sellers into trouble.</li></ul>
<h2>Good examples to raise with your agent and lawyer</h2>
<ul><li>Past flooding, leaks or mould</li><li>Foundation or structural repairs</li><li>Work done without a permit</li><li>A basement unit that is not registered</li><li>Former drug use or growing in the home</li><li>Orders from the city</li></ul>
<h2>Your agent has duties too</h2>
<p>If your agent knows about a fact you are legally required to disclose, they must tell buyers. Asking your agent to keep quiet does not work.</p>
<h2>The simple approach</h2>
<p>Write down every problem you know about and how it was fixed. Keep the invoices. The law on hidden defects is complicated, so let your lawyer decide what must be said and how.</p>`,
  sources: [S.defects, S.know],
},
{
  slug: 'mortgage-penalty-when-selling', updated: '2026-12-30',
  q: 'Will I pay a mortgage penalty if I sell before my term ends?',
  short: "Probably, if your mortgage is closed. The penalty is usually the higher of three months' interest or the interest rate differential. You may avoid it by moving the mortgage to your next home, or by closing when your term ends.",
  body: `<h2>How it is worked out</h2>
<ul><li><strong>Variable rate:</strong> often three months' interest.</li><li><strong>Fixed rate:</strong> usually the higher of three months' interest or the interest rate differential. That second one compares your rate with today's rate for the time you have left. It can be much bigger.</li><li><strong>Open mortgage:</strong> normally no penalty.</li></ul>
<h2>A quick example</h2>
<p>You owe $500,000 at 4.8%. Three months' interest is about ${usd(500000 * .048 / 4)}. The interest rate differential could be higher or lower, so ask your lender for both.</p>
<h2>Ways to pay less</h2>
<ul><li><strong>Port it.</strong> Take your rate and terms to the new home. There is a time limit, and you must qualify again.</li><li><strong>Time your closing.</strong> A closing date after your term ends means no penalty.</li><li><strong>Use your prepayment room first.</strong> Many mortgages let you pay down some of the balance each year at no cost.</li><li><strong>Ask about a blended mortgage</strong> with the same lender.</li></ul>
<p>Get the penalty in writing before you list. It changes with interest rates, so check again before you accept an offer.</p>`,
  sources: [S.prepay],
},
{
  slug: 'how-long-does-it-take-to-sell-a-house', updated: '2026-12-30',
  q: 'How long does it take to sell a house, from start to finish?',
  short: 'Plan for about three to five months: two to three weeks to get ready, a few weeks on the market, and 30 to 90 days to close. In a slow market, allow more time to find a buyer.',
  body: `<h2>A typical timeline</h2>
${table(['Step', 'Usual time'], [['Prepare, clean, photos', '2 to 3 weeks'], ['On the market', 'A few days to 2 months'], ['Offer and negotiation', '1 to 3 days'], ["Buyer's conditions", 'About 5 to 10 days'], ['Closing', '30 to 90 days']])}
<p class="n">These are our estimates. Your price and local demand make the biggest difference.</p>
<h2>What slows a sale down</h2>
<ul><li>A price above similar homes</li><li>Limited showing times</li><li>Poor photos or a cluttered home</li><li>A tenant who has not agreed to showings</li></ul>
<h2>When is the best time to sell?</h2>
<p>Spring usually brings the most buyers, but also the most homes to compete with. Fall is often the second busy season. Winter buyers are fewer, but they tend to be serious. Your own timing, such as school, a new job or your mortgage term, often matters more than the month.</p>
<h2>Start earlier than you think</h2>
<p>Talk to an agent two or three months before you want to list. That gives you time for repairs, and to check your mortgage penalty.</p>`,
  sources: [S.guide],
},
{
  slug: 'what-stays-with-the-house-when-you-sell', updated: '2026-12-30',
  q: 'What stays with the house when I sell, and what can I take?',
  short: 'Things attached to the home, such as built-in cabinets and light fixtures, normally stay. Things you can lift and carry normally go with you. The signed agreement decides, so list every item that could cause an argument.',
  body: `<h2>Usually stays or goes</h2>
${table(['Item', 'Usually'], [['Built-in shelves, cabinets, furnace, light fixtures', 'Stays'], ['Furniture, lamps, rugs, wall art', 'Goes'], ['Fridge, stove, washer, dryer', 'Decided in the agreement'], ['Curtains and rods, TV brackets, mirrors', 'Decided in the agreement'], ['EV charger, sheds, playsets, cameras', 'Decided in the agreement']])}
<h2>Want to keep a special light?</h2>
<p>Replace it before the photos are taken. If buyers never see it, nobody argues about it.</p>
<h2>Rental equipment</h2>
<p>Water heaters, furnaces and air conditioners are often rented. Find the contract, the monthly cost and the buyout price before you list. The buyer either takes over the contract or asks you to pay it out.</p>
<p>Ontario banned companies from registering notices on your title for household equipment like this in June 2024. The contract itself can still be valid, so read it.</p>
<h2>On closing day</h2>
<p>Leave the home clean and empty, with everything you promised in working order. Leave all keys, garage remotes, manuals and alarm codes.</p>`,
  sources: [S.nosi, S.guide],
},
];
