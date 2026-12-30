// Works out what a home could cost each month, as a range. No figures live here: see data/assumptions.js.
import { ASSUMPTIONS as A } from '../data/assumptions.js';
import { GTA_CITIES } from '../data/places.js';
import { mortgagePayment } from './format.js';

const CAP = 1500000;   // homes at or above this cannot have mortgage insurance, so 20% is the minimum
export const minDownPayment = p => Math.ceil(p < 500000 ? p * 0.05 : p < CAP ? 25000 + (p - 500000) * 0.10 : p * 0.20);

/** Mortgage insurance, as a share of the loan (CMHC schedule). It is added to the loan. */
export function premiumRate(price, down, years) {
  const pct = down / price;
  if (pct >= 0.2 || price >= CAP) return 0;
  return (pct < 0.10 ? 0.04 : pct < 0.15 ? 0.031 : 0.028) + (years > 25 ? 0.002 : 0);
}

const inGTA = new RegExp(`^(${GTA_CITIES})(\\s|$)`);   // TRREB writes 'Toronto C01'
const type = l => (l.PropertySubType || '').trim();
const kind = l => {
  const t = type(l);
  if (/condo town/i.test(t)) return 'condoTown';
  if (/condo|co-?op|co-?own|apartment|leasehold/i.test(t)) return 'condo';
  return /^(detached|rural)/i.test(t) ? 'detached' : 'attached';
};
export const isCondo = l => kind(l).startsWith('condo');

/** Yearly tax ÷ 12, or null. New builds are often listed with a tax of 0 or 1, which is not a real figure. */
const monthlyTax = l => { const t = Number(l.TaxAnnualAmount); return t >= 500 && t <= l.ListPrice * 0.05 ? t / 12 : null; };
const monthlyFee = l => { const f = Number(l.AssociationFee); return isCondo(l) && f >= 20 && f <= 10000 ? f : null; };

/**
 * Could the basement be rented? Only when the listing itself says there is a basement apartment,
 * or a finished basement with its own entrance. Freehold houses in the GTA only.
 */
export function basementUnit(l) {
  if (!/^(detached|semi-detached|att\/row|link|freehold town)/i.test(type(l))) return false;
  if (!inGTA.test(l.City || '')) return false;
  const b = [].concat(l.Basement || []).join(', ');
  if (/apartment/i.test(b)) return true;
  if (/(^|, )finished/i.test(b) && /separate entrance|walk-?out|walk-?up/i.test(b)) return true;
  const said = (l.PublicRemarks || '').split(/[.!;\n]+/).filter(s => !/potential|possib|could|future|rough|\bno\b|not |ideal for|unfinished/i.test(s)).join('. ');
  return /basement (apartment|apt|suite|unit)|legal (basement|second (suite|unit|dwelling))/i.test(said)
    || (/\bfinished basement/i.test(said) && /separate (side )?entrance/i.test(said));
}

const add = (...r) => r.reduce((s, x) => (x ? [s[0] + x[0], s[1] + x[1]] : s), [0, 0]);
const round = r => r.map(n => Math.max(0, Math.round(n / 50) * 50));

/**
 * opts: down ($), years, rate (one % instead of the range), and tax, utilities, insurance, fee, rent as monthly $.
 * Anything left out uses the listing, then our estimate. Returns null without a price or below the minimum down payment.
 */
export function monthlyCost(l, opts = {}) {
  const price = l.ListPrice;
  if (!(price > 0)) return null;
  const min = minDownPayment(price), down = Math.min(opts.down ?? min, price), years = opts.years || A.years;
  if (down < min) return null;
  const loan  = (price - down) * (1 + premiumRate(price, down, years));
  const rates = opts.rate > 0 ? [opts.rate, opts.rate] : A.rate[down / price < 0.2 ? 'insured' : 'uninsured'];
  const own   = v => (v == null ? null : [v, v]);
  const mortgage  = loan > 0 ? rates.map(r => mortgagePayment(loan, r, years)) : [0, 0];
  const tax       = own(opts.tax ?? monthlyTax(l));
  const fee       = isCondo(l) ? own(opts.fee ?? monthlyFee(l)) : null;
  const utilities = own(opts.utilities) || A.utilities[kind(l)];
  const insurance = own(opts.insurance) || A.insurance[kind(l) === 'condo' ? 'condo' : 'house'];
  const sum   = add(mortgage, tax, fee, utilities, insurance);
  const rent  = basementUnit(l) ? own(opts.rent) || A.basementRent : null;
  return {
    down, years, rates, mortgage, tax, fee, utilities, insurance, rent,
    premium: premiumRate(price, down, years) * (price - down),
    total: round(sum),
    afterRent: rent && round([sum[0] - rent[1], sum[1] - rent[0]]),
    missing: [!tax && 'property tax', isCondo(l) && !fee && 'condo fee'].filter(Boolean),
  };
}

const usd = n => '$' + Math.round(n).toLocaleString('en-CA');
export const range = ([a, b]) => (Math.round(a) === Math.round(b) ? usd(a) : `${usd(a)} to ${usd(b)}`);
export const pct   = n => `${+n.toFixed(1)}%`;
