// The email plans: wording, timing and the rules for who may get one. Used by the app and by the server.
// Facts here match propedia.ca/qna. If a rule changes, change it there and here.
import { addDays, isActive } from './logic.js';

const Q = slug => `https://propedia.ca/qna/${slug}`;
export const FROM = { name: 'Anirudha Warhadpande', email: 'ani@propedia.ca' };
export const REPLY_TO = 'adwpande@gmail.com';
const BYE = '\n\nJust reply to this email, or call or text me at 647-803-5288.\n\nAnirudha';

export const PLANS = {
  renters: { name: 'Renters', type: 'lease', days: [0, 3, 7, 14, 28], emails: [
    { subject: 'Your home search: what happens next', body: `Hi {name},

Thanks for letting me help with your home search. Here is how it works:

- You send me the homes you like, or I send you some that fit.
- I check that they are still available and book the showings.
- When you find the right one, I help you put in a strong application.

You can look at homes for lease anytime on [propedia.ca](https://propedia.ca). Tap Select on the ones you like and send them to me in one go.

Has anything changed in what you need, like the area, budget or move-in date?` + BYE },
    { subject: 'Get these ready before your showings', body: `Hi {name},

Good rentals can go quickly. Having your papers ready helps you apply the same day.

Most landlords ask for:

- Photo ID
- A rental application for every adult
- An employment letter and recent pay stubs
- A full credit report
- Contact details for your current or past landlord

Save them as PDFs. You do not need to give your Social Insurance Number to apply.

New to Canada or self-employed? You can still make a strong application with other papers. [Here is the full checklist](${Q('documents-needed-to-rent-ontario')}).

Not sure about one of these? Ask me and I will tell you what works instead.` + BYE },
    { subject: 'How to spot a rental scam', body: `Hi {name},

Please keep this one in mind while you search.

The biggest warning sign is being asked for money before you see the home. Never send a deposit until you have been inside, checked who you are dealing with, and signed a lease.

Be careful if:

- The rent is far below similar homes nearby
- The owner says they are away and cannot show the home
- They rush you to pay

[Here is how to check a listing](${Q('how-to-spot-rental-scam')}).

If you see a rental online and something feels wrong, send me the link before you pay anything. I am happy to take a look.` + BYE },
    { subject: 'What landlords look at in an application', body: `Hi {name},

There is no legal minimum credit score to rent in Ontario. Landlords usually look at the whole picture: steady income, payment history and references.

Three things that help:

- Send everything together, not in pieces
- Add a short note about who will live in the home
- Explain anything unusual before they ask

Also good to know: a landlord can ask for one month's rent at most as a deposit, and it is used for your last month. Damage deposits are not allowed.

[More about credit and income](${Q('credit-score-and-income-landlords-look-for')})

Want me to look over your papers before you apply?` + BYE },
    { subject: 'Are you still looking for a home?', body: `Hi {name},

I wanted to check in. Are you still looking for a home to rent?

- If yes, tell me your area, budget and move-in date, and I will look again.
- If you found a place, congratulations! Let me know and I will stop these emails.
- If your plans moved to later, tell me when, and I will get in touch then.

A one-line reply is plenty.` + BYE },
  ] },
  buyers: { name: 'Buyers', type: 'buy', days: [0, 4, 10, 21, 38, 60], emails: [
    { subject: 'Buying a home: how we start', body: `Hi {name},

Thanks for letting me help you buy a home. Plan for about three to five months from first showing to keys. The first steps are simple:

- Get a mortgage pre-approval, so you know your real budget.
- Tell me your must-haves and your nice-to-haves.
- See a few homes, so we learn what feels right.

You can look at homes for sale anytime on [propedia.ca](https://propedia.ca). Each home shows an estimated monthly cost, not only the price.

[What happens at each step](${Q('how-long-does-it-take-to-buy-a-house')})

Do you have a pre-approval yet? If not, that is the best place to start.` + BYE },
    { subject: 'How much down payment do you need?', body: `Hi {name},

It may be less than you think.

In Canada the minimum is 5% of the first $500,000, plus 10% of the rest. On a $900,000 home, that is $65,000. At $1.5 million or more, the minimum is 20%.

Buying your first home? You may be able to use your FHSA and your RRSP together.

- [Minimum down payment, with examples](${Q('minimum-down-payment-ontario')})
- [How the FHSA and RRSP work](${Q('fhsa-and-rrsp-home-buyers-plan')})

A mortgage professional can confirm what you qualify for. Want to talk about what your budget can buy in your area?` + BYE },
    { subject: 'The costs buyers forget', body: `Hi {name},

Your down payment is not the only cash you need. Set aside about 1.5% to 4% of the price for closing costs.

The biggest part is usually land transfer tax. On a $900,000 home in Peel or Halton, it is $14,475. First-time buyers who qualify get up to $4,000 back.

There are also legal fees, title insurance, a home inspection and moving.

[See the full list](${Q('closing-costs-peel-halton')})

If you tell me a price range, I can put together an estimate for you.` + BYE },
    { subject: 'Protect yourself when you make an offer', body: `Hi {name},

Conditions in an offer give you time to check things before the deal is final. The three most common are:

- Financing, so your lender can approve the home
- Home inspection, so you know its real condition
- For a condo, a lawyer's review of the status certificate

In a busy market some buyers skip them. That can be a big risk. Often a safer way to compete is to inspect the home before you make the offer.

[How each condition works](${Q('what-conditions-to-put-in-an-offer')})

Have you seen a home you are serious about? Send it to me and we can talk it through.` + BYE },
    { subject: 'What to know about bidding wars', body: `Hi {name},

If more than one buyer wants the same home, it helps to know the rules in Ontario:

- You have the right to know how many other written offers there are.
- You only see what is in them if the seller chooses to share.
- The seller can accept any offer, counter one, or reject them all.

My advice is to pick your highest price before offer night, and stick to it.

[How bidding wars work](${Q('how-do-bidding-wars-work-ontario')})

Is there a home or area you are watching? I can keep an eye on it for you.` + BYE },
    { subject: 'Is buying still on your mind?', body: `Hi {name},

I wanted to check in. Is buying a home still on your mind?

- If you are ready, tell me your budget and area, and we can plan some showings.
- If you are waiting, tell me what you are waiting for. I can let you know when things change.
- If you already bought, congratulations! Let me know and I will stop these emails.

A one-line reply is plenty.` + BYE },
  ] },
  sellers: { name: 'Sellers', type: 'sell', days: [0, 5, 14, 30, 60], emails: [
    { subject: 'What could your home sell for?', body: `Hi {name},

Thanks for thinking of me for your sale. The first question is always the price.

The best guide is what similar homes near you sold for in the last 90 days, not what others are asking. Then we adjust for size, condition, lot, parking and basement.

The first two weeks on the market matter most, so it pays to price it right from day one.

[How I look at price](${Q('how-to-price-my-home-to-sell')})

I can prepare a free price review for your home, with no obligation to list. Would you like one? Tell me about anything you have updated, and I will include it.` + BYE },
    { subject: 'What to fix, and what to leave', body: `Hi {name},

You do not need a renovation to sell well. Fix what buyers notice in the first minute:

- Clutter and dirt
- Scuffed walls
- Poor lighting
- Small broken things, like a loose handle or a dripping tap

Skip the big projects. You rarely get back the full cost of a new kitchen or bathroom right before a sale.

[The full list](${Q('what-to-fix-before-selling')})

Would it help if I walked through your home and told you what is worth doing?` + BYE },
    { subject: 'What does it cost to sell?', body: `Hi {name},

Here is what to plan for when you sell a home in Ontario:

- Real estate commission, which you negotiate, plus 13% HST on it
- A lawyer
- A mortgage penalty, if you break your mortgage early
- A little money to prepare the home

Sellers in Ontario do not pay land transfer tax.

Before you list, ask your lender about any penalty. It can be larger than people expect.

[See the costs in detail](${Q('cost-of-selling-a-home-ontario')})

I can work out an estimate of what you would keep after the sale. Want me to prepare one?` + BYE },
    { subject: 'Sell first, or buy first?', body: `Hi {name},

If you are also buying your next home, the order matters.

Selling first is safer for most people, because you know exactly how much you have. Buying first can work if you can carry both homes for a while, or if homes like yours are selling fast.

Plan for about three to five months from getting ready to handing over the keys.

[How to choose](${Q('sell-first-or-buy-first')})

When would you like to have moved? Tell me the date and I will work backwards to a simple plan.` + BYE },
    { subject: 'Are you still thinking of selling?', body: `Hi {name},

I wanted to check in. Is selling still in your plans?

- If yes, I can update the price review for your home.
- If you are waiting for the right time, tell me when, and I will get in touch then.
- If you have decided not to sell, that is fine too. Let me know and I will stop these emails.

A one-line reply is plenty.` + BYE },
  ] },
  landlords: { name: 'Landlords', type: 'landlord', days: [0, 7, 25, 60], emails: [
    { subject: 'Renting out your home: how we start', body: `Hi {name},

Thanks for talking to me about renting out your home. These are the first steps:

- We set the rent by looking at similar homes leased nearby.
- I take photos and list the home.
- I show it, collect full applications and go through them with you.
- You choose the tenant.

An empty month often costs more than a slightly lower rent, so the right price from day one matters.

When will the home be ready, and is there anything you would like to fix first?` + BYE },
    { subject: 'How to choose a good tenant', body: `Hi {name},

Choosing the right tenant matters more than anything else. I ask every applicant for the same things:

- Photo ID and a full application for every adult
- Proof of income, checked with the employer
- A full credit report
- A reference from a past landlord

It also has to be fair. Ontario's Human Rights Code protects applicants from being refused because of things like race, religion, family status or disability. Asking everyone for the same papers protects you too.

Is there anything that worries you about renting out your home? Tell me and we can plan for it.` + BYE },
    { subject: 'Three lease rules every landlord should know', body: `Hi {name},

A few Ontario rules catch landlords by surprise:

- The deposit can be one month's rent at most, and it is only for the last month. Damage and pet deposits are not allowed.
- For most homes, the yearly rent increase has a legal limit. Homes first lived in after November 15, 2018 are usually exempt.
- When a lease ends, the tenant does not have to leave. It normally continues month to month.

[Rent increases explained](${Q('how-much-can-rent-increase-ontario-2027')})

For a legal question about your own case, a lawyer or paralegal is the right person. For anything about leasing the home, ask me.` + BYE },
    { subject: 'Do you still have a home to rent out?', body: `Hi {name},

I wanted to check in about your rental.

- If it is available now or soon, tell me the date and I will suggest a rent.
- If it is already rented, great. Tell me when the lease ends and I will check in before then.
- If you are thinking of selling it instead, we can compare both options.

A one-line reply is plenty.` + BYE },
  ] },
};
export const planFor = type => Object.keys(PLANS).find(k => PLANS[k].type === type) || '';
/** His own wording when he has changed it, otherwise the wording above */
export const emailOf = (saved, key, i) => ({ ...PLANS[key].emails[i], ...saved?.[key]?.edits?.[i] });

/* ── Who may get one ── */
export const canGet = l => !!(l.emailOk && l.email && isActive(l) && !l.deletedAt);
export const running = l => !!(l.plan?.key && PLANS[l.plan.key] && !l.plan.ended && l.plan.step < PLANS[l.plan.key].emails.length);
export const isDue = (l, today) => running(l) && canGet(l) && l.plan.next <= today;
export const startPlan = (key, today) => ({ key, run: Date.now().toString(36), started: today, step: 0, next: today, ended: '' });
/** After sending or skipping one. Late sending never makes two emails arrive close together. */
export function nextStep(plan, today) {
  const step = plan.step + 1, days = PLANS[plan.key].days;
  if (step >= days.length) return { ...plan, step, next: '', ended: 'All emails sent' };
  const planned = addDays(plan.started, days[step]), soonest = addDays(today, 2);
  return { ...plan, step, next: planned > soonest ? planned : soonest };
}
export function planText(l) {
  if (!l.plan?.key || !PLANS[l.plan.key]) return '';
  const p = PLANS[l.plan.key];
  return running(l) ? `${p.name}, ${l.plan.step} of ${p.emails.length} sent` : `${p.name}: ${l.plan.ended || 'finished'}`;
}

/* ── Turning the wording into an email ── */
export function firstName(name) {
  const n = String(name || '').trim();
  if (!n || n.includes('@') || /\d/.test(n)) return 'there';
  return /\s(and|&)\s/i.test(n) ? n : n.split(/\s+/)[0];
}
export const fill = (text, l) => String(text).replaceAll('{name}', firstName(l.name));
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// [words](https://address): only https addresses become links
const LINK = /\[([^\]\n]+)\]\((https:\/\/[^\s)"<>]+)\)/g;
const inline = s => { let out = '', at = 0; for (const m of s.matchAll(LINK)) { out += esc(s.slice(at, m.index)) + `<a href="${esc(m[2])}" style="color:#0F4C5C;font-weight:600">${esc(m[1])}</a>`; at = m.index + m[0].length; } return out + esc(s.slice(at)); };
export function bodyHtml(text) {
  return text.trim().split(/\n\s*\n/).map(block => {
    const lines = block.split('\n');
    return lines.every(x => x.startsWith('- ')) ? `<ul style="margin:0 0 16px;padding-left:22px">${lines.map(x => `<li style="margin:0 0 6px">${inline(x.slice(2))}</li>`).join('')}</ul>`
      : `<p style="margin:0 0 16px">${lines.map(inline).join('<br>')}</p>`;
  }).join('');
}
export const WHO = ['Anirudha Warhadpande, Salesperson', 'HomeLife Miracle Realty Ltd., Brokerage', '1339 Matheson Blvd E, Mississauga, ON L4W 1R1', '647-803-5288 | propedia.ca'];
export const LEGAL = 'Not intended to solicit buyers or sellers currently under contract with a brokerage.';
const why = on => `You are getting this because you agreed to emails from me${on ? ` on ${on}` : ''}.`;
export function toEmail(text, { on, stop }) {
  return {
    html: `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#fff"><div style="max-width:580px;margin:0 auto;padding:24px 20px;font:16px/1.55 Arial,Helvetica,sans-serif;color:#14213D">${bodyHtml(text)}<div style="border-top:2px solid #D9B25F;margin-top:28px;padding-top:14px;font-size:13px;line-height:1.55;color:#4A5368"><p style="margin:0 0 12px">${WHO.map(esc).join('<br>')}</p><p style="margin:0">${esc(why(on))} <a href="${esc(stop)}" style="color:#0F4C5C">Unsubscribe</a><br>${LEGAL}</p></div></div></body></html>`,
    text: `${text.trim().replace(LINK, '$1: $2')}\n\n--\n${WHO.join('\n')}\n\n${why(on)}\nUnsubscribe: ${stop}\n${LEGAL}`,
  };
}
