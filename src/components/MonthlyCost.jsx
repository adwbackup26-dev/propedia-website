// Monthly cost: a short line under the price, and the full calculator lower on the page.
// Always labelled as a Propedia estimate, kept apart from the TRREB listing details.
import React, { useState } from 'react';
import { ASSUMPTIONS as A } from '../data/assumptions.js';
import { monthlyCost, minDownPayment, isCondo, range, pct } from '../utils/monthly.js';

const digits = v => v.replace(/[^\d]/g, '');
const commas = v => (v === '' ? '' : Number(v).toLocaleString('en-CA'));
const decimal = v => v.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1').slice(0, 5);

export function MonthlyLine({ listing }) {
  const m = monthlyCost(listing);
  if (!m) return null;
  return (
    <div className="mc-line">
      <p><strong>About {range(m.total)}</strong> a month</p>
      {m.afterRent && <p>If the basement is rented: about {range(m.afterRent)}</p>}
      <p className="mc-small">Propedia estimate with {pct(m.down / listing.ListPrice * 100)} down{m.missing.length > 0 && `, ${m.missing.join(' and ')} not included`}. <a href="#monthly-cost">See the breakdown</a></p>
    </div>
  );
}

const Row = ({ label, children }) => <div className="mc-row"><dt>{label}</dt><dd>{children}</dd></div>;

export function MonthlyCalculator({ listing }) {
  const price = listing.ListPrice, min = minDownPayment(price), condo = isCondo(listing);
  const [down, setDown]   = useState(String(min));
  const [years, setYears] = useState(A.years);
  const [rate, setRate]   = useState('');
  const [own, setOwn]     = useState({ tax: '', insurance: '', utilities: '', fee: '', rent: '' });
  const downAmt = Math.min(Number(down) || 0, price);
  const rateNum = parseFloat(rate);
  const rateOk  = rate === '' || (rateNum >= 0.5 && rateNum <= 25);
  const mine    = Object.fromEntries(Object.entries(own).filter(([, v]) => v !== '').map(([k, v]) => [k, Number(v)]));
  const m = rateOk ? monthlyCost(listing, { ...mine, down: downAmt, years, rate: rate === '' ? undefined : rateNum }) : null;
  const base  = monthlyCost(listing);
  const minP  = min / price * 100;
  const chips = [[min, `${pct(minP)} (minimum)`], ...(minP >= 19.9 ? [25, 30, 35] : [10, 15, 20, 25].filter(p => p > minP + 0.4)).slice(0, 4).map(p => [Math.round(price * p / 100), `${p}%`])];
  const fromListing = [m?.tax && own.tax === '' && 'property tax', m?.fee && own.fee === '' && 'condo fee'].filter(Boolean).join(' and ');
  const money = (k, label) => (
    <label className="mc-field" key={k}><span>{label}</span>
      <input inputMode="numeric" value={own[k] === '' ? '' : `$${commas(own[k])}`} placeholder={base?.[k] ? range(base[k]) : 'Not in the listing'}
        onChange={e => setOwn(o => ({ ...o, [k]: digits(e.target.value).slice(0, 6) }))}/>
    </label>
  );

  return (
    <section id="monthly-cost" className="mc">
      <h2>Monthly cost</h2>

      <div className="mc-result" aria-live="polite">
        {m ? <>
          <p className="mc-big">{range(m.total)}</p>
          <p>a month with {pct(downAmt / price * 100)} down{m.missing.length > 0 && <>, <strong>not including {m.missing.join(' or ')}</strong></>}</p>
          {m.afterRent && <div className="mc-rent">
            <p><strong>About {range(m.afterRent)} a month</strong> if the basement is rented for {range(m.rent)}</p>
            <p className="mc-small">Rent isn't guaranteed. Check with the city that the unit is a legal rental.</p>
          </div>}
        </> : <p>{!rateOk ? 'Enter a mortgage rate between 0.5% and 25%.' : `The minimum down payment for this home is $${commas(String(min))}. Enter that or more to see the monthly cost.`}</p>}
      </div>

      {m && <dl className="mc-rows">
        <Row label="Mortgage">{range(m.mortgage.map(n => Math.round(n / 10) * 10))}</Row>
        <Row label="Property tax">{m.tax ? range(m.tax) : 'Not in the listing'}</Row>
        {condo && <Row label="Condo fee">{m.fee ? range(m.fee) : 'Not in the listing'}</Row>}
        <Row label="Utilities">{range(m.utilities)}</Row>
        <Row label="Home insurance">{range(m.insurance)}</Row>
      </dl>}

      <details className="mc-more">
        <summary>Customize your payment</summary>
        <fieldset className="mc-chips">
          <legend>Down payment</legend>
          {chips.map(([amt, label]) => <button key={label} type="button" aria-pressed={downAmt === amt} onClick={() => setDown(String(amt))}>{label}</button>)}
        </fieldset>
        <div className="mc-grid">
          <label className="mc-field"><span>Amount{downAmt > 0 && ` (${pct(downAmt / price * 100)})`}</span>
            <input id="calc-down" inputMode="numeric" value={down === '' ? '' : `$${commas(down)}`} onChange={e => setDown(digits(e.target.value).slice(0, 9))}/></label>
          <label className="mc-field"><span>Years to pay</span>
            <select id="calc-amort" value={years} onChange={e => setYears(+e.target.value)}>{[15, 20, 25, 30].map(y => <option key={y} value={y}>{y} years</option>)}</select></label>
          <label className="mc-field mc-wide"><span>Your mortgage rate, if you have one</span>
            <input id="calc-rate" inputMode="decimal" value={rate} placeholder={`We use ${(m || base).rates[0]}% to ${(m || base).rates[1]}%`} onChange={e => setRate(decimal(e.target.value))}/></label>
          {money('tax', 'Property tax a month')}
          {condo && money('fee', 'Condo fee a month')}
          {money('utilities', 'Utilities a month')}
          {money('insurance', 'Insurance a month')}
          {base?.rent && money('rent', 'Basement rent a month')}
        </div>
      </details>

      <details className="mc-more">
        <summary>How we worked this out</summary>
        <div className="mc-notes">
          <p>Mortgage: {rate === '' || !rateOk ? `${(m || base).rates[0]}% to ${(m || base).rates[1]}%, 5-year fixed` : `${rateNum}%`}, paid over {years} years. {fromListing && `Taken from the listing: ${fromListing}. `}Utilities{base?.rent ? ', insurance and basement rent' : ' and insurance'} are our estimates, unless you enter your own. Rates and costs were checked on {A.checked}.</p>
          {m?.premium > 0 && <p>With less than 20% down, mortgage insurance of about {range([m.premium, m.premium].map(n => Math.round(n / 100) * 100))} is added to the loan and included above. Ontario also charges 8% tax on it, paid at closing.{years > 25 && ' With less than 20% down, 30 years is only for first-time buyers and newly built homes.'}</p>}
          {base?.rent && <p>About the basement: the listing mentions a basement unit, or a finished basement with its own entrance. That doesn't mean it is a legal rental.</p>}
          <p>Your lender will confirm your rate and payment.</p>
        </div>
      </details>
      <p className="mc-small">A Propedia estimate, not TRREB information, a mortgage offer or financial advice. Land transfer tax, closing costs and repairs are not included.</p>
    </section>
  );
}
