// Answers for tenants.
import { S, table } from './shared.js';

export default [
{
  slug: 'documents-needed-to-rent-ontario', updated: '2026-12-30',
  q: 'What documents do I need to rent a home in Peel or Halton?',
  short: 'Most landlords ask for photo ID, a rental application, proof of income, a credit report and references. Have them ready as PDFs before you book showings, because good rentals can go quickly.',
  body: `<h2>Your checklist</h2>
<ul><li>Rental application, filled in for every adult</li><li>Government photo ID</li><li>Employment letter with your job, pay and start date</li><li>Two or three recent pay stubs</li><li>Full credit report from Equifax or TransUnion</li><li>Contact for your current or past landlord</li><li>Proof you can pay the rent deposit</li></ul>
<h2>If you are self-employed</h2>
<p>Use your last two tax assessments and recent bank statements instead of pay stubs.</p>
<h2>Protect yourself</h2>
<ul><li>You do not need to give your Social Insurance Number to apply. A credit check can be done without it.</li><li>Cover account numbers on bank statements.</li><li>Only send documents once you know the landlord or agent is real.</li></ul>
<h2>What landlords cannot use against you</h2>
<p>Ontario's Human Rights Code protects you from being refused because of things like race, religion, family status, disability or receiving public assistance.</p>`,
  sources: [S.ohrc, S.lease],
},
{
  slug: 'credit-score-and-income-landlords-look-for', updated: '2026-12-30',
  q: 'What credit score and income do landlords look for?',
  short: 'There is no legal minimum score. Landlords look at the whole picture: steady income, payment history and references. In Ontario they can confirm that you earn enough for the rent, but they cannot apply a fixed rule such as rent must be under 30% of income.',
  body: `<h2>What helps most</h2>
<ul><li>Income that clearly covers the rent and your other bills</li><li>No missed payments or collections in the last year or two</li><li>A good word from a past landlord</li><li>A complete application, sent quickly</li></ul>
<p>Many landlords feel comfortable with a score in the high 600s or more, but that is a habit, not a law.</p>
<h2>What the rules say</h2>
<p>A landlord can ask for income, credit checks, credit references and rental history. They should look at them together. Having no credit history is not the same as bad credit. The Ontario Human Rights Commission says rent-to-income cut-offs are illegal, except in subsidized housing.</p>
<h2>If your score is low</h2>
<ul><li>Explain what happened in two or three honest sentences.</li><li>Show recent on-time rent, phone and card payments.</li><li>Offer a guarantor, if you have someone who agrees.</li><li>Check your report first and fix any mistakes.</li></ul>`,
  sources: [S.ohrc, S.ohrcNew],
},
{
  slug: 'rent-in-ontario-newcomer-no-credit-history', updated: '2026-12-30',
  q: "I'm new to Canada with no credit history. How can I rent a home?",
  short: 'You can rent without Canadian credit. Show other proof that you will pay: a job offer, savings, references from home and, if you have one, a guarantor. A landlord should not treat no credit history as bad credit.',
  body: `<h2>What to show instead</h2>
<ul><li>Job offer or employment letter, or your study papers and funding</li><li>Bank statements that show savings, with account numbers covered</li><li>A letter from a past landlord, translated if needed</li><li>A credit report from your home country, if you can get one</li><li>A guarantor in Canada, if you have one</li></ul>
<h2>Know your rights</h2>
<p>A lack of rental or credit history should not be held against you. A landlord can only ask for a guarantor if they ask for the same thing from other tenants too, not only newcomers.</p>
<h2>Be careful with large payments</h2>
<p>The most a landlord can require up front as a deposit is one month's rent, plus a refundable key deposit. If someone demands six or twelve months in advance, get advice before you pay.</p>
<h2>Before you land</h2>
<p>Book short-term housing for your first few weeks. Do not send money for a home nobody has seen for you. Newcomers are a common target for rental scams.</p>`,
  sources: [S.ohrcNew, S.ltb, S.scam],
},
{
  slug: 'how-much-rent-deposit-can-landlord-ask-ontario', updated: '2026-12-30',
  q: 'How much deposit can a landlord ask for in Ontario?',
  short: "One month's rent at most, used only for your last month. A landlord can also take a refundable key deposit that covers the cost of replacing the keys. Damage, pet and cleaning deposits are not allowed.",
  body: `<h2>What is allowed</h2>
${table(['Payment', 'Allowed?'], [["First month's rent", 'Yes, it is rent, not a deposit'], ["Last month's rent deposit", 'Yes, up to one month'], ['Refundable key deposit', 'Yes, up to the cost of new keys or fobs'], ['Damage deposit', 'No'], ['Pet deposit', 'No'], ['Cleaning deposit', 'No']])}
<p>So on a $2,500 rental, you would normally pay $5,000 to start: the first month and the last month.</p>
<h2>You earn interest on it</h2>
<p>Your landlord must pay you interest on the deposit every year, at the same rate as the rent increase guideline. For 2027 that is 1.9%, or $47.50 on $2,500.</p>
<h2>What it cannot be used for</h2>
<p>The deposit pays for your last month only. A landlord cannot keep it for repairs or cleaning. If they believe you caused damage, they need to go to the Landlord and Tenant Board.</p>
<h2>Post-dated cheques</h2>
<p>You can agree to give them, but a landlord cannot require post-dated cheques or automatic payments.</p>`,
  sources: [S.ltb, S.lease, S.rent],
},
{
  slug: 'how-much-can-rent-increase-ontario-2027', updated: '2026-12-30',
  q: 'How much can my rent go up in Ontario in 2027?',
  short: 'For most homes, 1.9% in 2027. On $2,500 rent, that is $47.50 more a month. Homes first lived in after November 15, 2018 are usually exempt, so the increase there has no set limit.',
  body: `<h2>Rules for every rental</h2>
<ul><li>At least 12 months since you moved in or since the last increase</li><li>At least 90 days' written notice, on the right form</li></ul>
<h2>What the limit looks like</h2>
${table(['Rent now', 'Most it can go up', 'New rent'], [2000, 2500, 3000, 3500].map(r => ['$' + r.toLocaleString('en-CA'), '$' + (r * .019).toFixed(2), '$' + (r * 1.019).toLocaleString('en-CA', { minimumFractionDigits: 2 })]))}
<p class="n">2027 guideline of 1.9%. The 2026 guideline was 2.1%. The date the increase starts decides which one applies.</p>
<h2>Is my home exempt?</h2>
<p>New buildings, additions and most new basement apartments first lived in after November 15, 2018 are exempt from the limit. Before you sign, ask the landlord when the unit was first occupied, and get the answer in writing.</p>
<h2>Can it ever go higher?</h2>
<p>Yes, if the Landlord and Tenant Board approves a bigger increase, for example after major repairs. If your increase looks wrong, ask the Board before you pay it.</p>`,
  sources: [S.rent, S.ltb],
},
{
  slug: 'can-landlord-refuse-pets-ontario', updated: '2026-12-30',
  q: 'Can a landlord refuse me because I have a pet?',
  short: 'Before you sign, a landlord may choose another applicant because of a pet. After you move in, a no-pets clause in the lease is not valid in most cases. The main exceptions are condo rules and pets that cause real problems.',
  body: `<h2>After you move in</h2>
<p>A lease cannot ban pets, even if you signed it. Your landlord also cannot charge a pet deposit.</p>
<h2>When a pet can still be a problem</h2>
<ul><li>The condo corporation's rules ban or limit the pet. You need to follow them.</li><li>The pet damages the home, makes too much noise or is dangerous.</li><li>The pet causes a serious allergy for others in the building.</li></ul>
<p>Even then, a landlord needs an order from the Landlord and Tenant Board. They cannot remove you or your pet themselves.</p>
<h2>Should you mention your pet?</h2>
<p>It is usually better to be honest. You avoid a bad start, and you find out early about condo rules on size, breed or number.</p>
<h2>Service animals</h2>
<p>A service animal is not treated as a pet. Refusing you because of one can be discrimination under the Human Rights Code.</p>`,
  sources: [S.lease, S.ltb, S.ohrc],
},
{
  slug: 'who-pays-utilities-basement-or-house-rental', updated: '2026-12-30',
  q: 'Who pays utilities in a basement or whole-house rental?',
  short: 'Whoever the lease says. In a whole house, the tenant usually pays hydro, gas and water. In a basement or upper unit, tenants often pay a share, such as 30% for the basement and 70% upstairs. Get the split in writing.',
  body: `<h2>What is common</h2>
${table(['Rental', 'Often the tenant pays'], [['Whole house', 'All utilities, and sometimes the water heater rental'], ['Upper unit', 'About 60% to 70% of the bills'], ['Basement unit', 'About 30% to 40%, or a flat amount in the rent'], ['Condo', 'Hydro, with water or heat sometimes included']])}
<p class="n">These are common patterns, not rules. Every rental is different.</p>
<h2>Ask before you sign</h2>
<ul><li>Which bills are included in the rent?</li><li>If we share, what is the split, and will I see the actual bill?</li><li>Is there a rented water heater or furnace, and who pays?</li><li>What were the bills last January and last July?</li><li>Who pays for internet, lawn care and snow removal?</li></ul>
<h2>Your protection</h2>
<p>The Ontario standard lease has a section for utilities. Fill in every line. A landlord cannot shut off your heat, water, electricity or gas, even if you owe money.</p>`,
  sources: [S.lease, S.ltb],
},
{
  slug: 'how-to-spot-rental-scam', updated: '2026-12-30',
  q: 'How do I spot a rental scam?',
  short: 'The biggest warning sign is being asked for money before you see the home. Never send a deposit until you have been inside, checked who you are dealing with, and signed a lease.',
  body: `<h2>Warning signs</h2>
<ul><li>The rent is far below similar homes nearby.</li><li>The owner is away and cannot show you the home.</li><li>You are rushed because others are interested.</li><li>They want e-transfer, wire, crypto or gift cards before a lease.</li><li>The same photos appear in another ad, or on a home that is for sale.</li></ul>
<h2>Check before you pay</h2>
<ul><li>Visit in person, or have someone you trust go.</li><li>Search the address and the photos online.</li><li>Ask for ID and compare it with the name on the lease and the owner of the home.</li><li>If there is an agent, look them up on the RECO website and call their brokerage at its listed number.</li><li>Use the Ontario standard lease, and get a receipt.</li></ul>
<h2>If you already paid</h2>
<p>Call your bank right away. Then report it to your local police and to the Canadian Anti-Fraud Centre at 1-888-495-8501. Keep every message and receipt.</p>`,
  sources: [S.scam, S.lease],
},
{
  slug: 'how-to-end-or-break-a-lease-ontario', updated: '2026-12-30',
  q: 'How do I end my lease, and can I leave early?',
  short: "To leave at the end of your lease, or if you rent month to month, give at least 60 days' written notice on Form N9. To leave before the lease ends, you normally need your landlord to agree, or someone to take over your lease.",
  body: `<h2>Giving normal notice</h2>
<p>The last day must be the end of a rental month, and not before your lease ends. Example: you pay on the 1st and want to leave on June 30. Give notice by May 1.</p>
<p>Your lease does not simply end by itself. If you do nothing, it continues month to month on the same terms.</p>
<h2>Leaving early</h2>
<ul><li><strong>Agree with your landlord.</strong> Put it in writing on Form N11. This is the cleanest way.</li>
<li><strong>Assign the lease.</strong> A new tenant takes over for the rest of it. If your landlord refuses any assignment, or does not reply within seven days, you can usually end the lease with 30 days' notice.</li>
<li><strong>Sublet.</strong> Someone stays in your place for a while and you come back.</li></ul>
<p>A landlord needs a good reason to refuse a person you suggest.</p>
<h2>If you just leave</h2>
<p>You could owe rent until the home is rented again. The landlord has to make a real effort to find a new tenant.</p>
<h2>If you are not safe</h2>
<p>A tenant facing violence or abuse can leave with 28 days' notice, using Form N15. The landlord must keep it confidential.</p>`,
  sources: [S.ltb, S.rta],
},
{
  slug: 'landlord-selling-or-moving-in-n12-ontario', updated: '2026-12-30',
  q: 'My landlord wants to sell or move in. Do I have to leave?',
  short: 'Not right away, and a sale alone does not end your lease. A landlord who wants the home for themselves, close family or a buyer must give proper written notice, usually on Form N12. Only the Landlord and Tenant Board can order you out.',
  body: `<h2>If the home is for sale</h2>
<p>Your lease moves to the new owner on the same terms. You can stay unless the buyer, or their close family, truly plans to live there and you get a proper N12.</p>
<p>During the sale, showings need 24 hours' written notice, between 8 a.m. and 8 p.m.</p>
<h2>What an N12 must give you</h2>
${table(['Who is moving in', 'Notice', 'Compensation'], [['Landlord or close family', 'At least 60 days', "One month's rent, or another unit you accept"], ['Landlord or close family, long notice', 'At least 120 days', 'None required, for notices given on or after September 21, 2026'], ['The buyer or their close family', 'At least 60 days', "One month's rent, or another unit you accept"]])}
<p>The last day must be the end of a rental month, and not before a fixed lease ends.</p>
<h2>Your choices</h2>
<ul><li>You can accept and leave. You can even leave sooner with 10 days' written notice.</li><li>You can stay and wait for a hearing, where the landlord must prove the plan is real.</li><li>You can agree on your own terms, on Form N11. Do not sign one because you feel pushed.</li></ul>
<h2>If it was not true</h2>
<p>If the landlord did not really mean to move in, the Board can order them to pay you up to 12 months' rent, plus moving costs.</p>`,
  sources: [S.rights, S.ltb, S.rta],
},
{
  slug: 'who-is-responsible-for-repairs-rental-ontario', updated: '2026-12-30',
  q: 'My landlord will not fix something. What can I do?',
  short: 'Your landlord must keep the home in good repair, even if you knew about the problem when you moved in. Ask in writing, contact the city if needed, and apply to the Landlord and Tenant Board. Do not stop paying rent.',
  body: `<h2>Who fixes what</h2>
<ul><li><strong>Landlord:</strong> the structure, heating, plumbing, wiring, and appliances that came with the home.</li><li><strong>Tenant:</strong> keeping the home reasonably clean, and damage caused by you or your guests. Normal wear is not your cost.</li></ul>
<h2>What to do, step by step</h2>
<ol><li>Tell your landlord in writing, with photos and the date.</li><li>Give a fair time to fix it. No heat or a leak is urgent. A loose handle is not.</li><li>If nothing happens, call your city and ask for a property standards inspection.</li><li>Apply to the Landlord and Tenant Board using Form T6. It can order repairs or lower your rent.</li></ol>
<h2>Why you should keep paying rent</h2>
<p>If you stop paying, your landlord can start an eviction. Since September 21, 2026, the notice for unpaid rent gives you only seven days to pay.</p>
<h2>Heat and services</h2>
<p>A landlord can never cut off heat, water, electricity or gas. Heat must be available from September 1 to June 15.</p>`,
  sources: [S.ltb, S.rta],
},
];
