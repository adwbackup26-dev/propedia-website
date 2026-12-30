// Small helpers and the official links used by the answers.
export const usd = n => '$' + Math.round(n).toLocaleString('en-CA');
export const near = (n, step) => usd(Math.round(n / step) * step);
export const table = (head, rows) => `<div class="t"><table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td data-h="${head[i]}">${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;

export const S = {
  down:   ['Financial Consumer Agency of Canada: down payment', 'https://www.canada.ca/en/financial-consumer-agency/services/mortgages/down-payment.html'],
  ratios: ['CMHC: calculating GDS and TDS', 'https://www.cmhc-schl.gc.ca/professionals/project-funding-and-mortgage-financing/mortgage-loan-insurance/calculating-gds-tds'],
  rules:  ['CMHC: requirements for mortgage loan insurance', 'https://www.cmhc-schl.gc.ca/consumers/home-buying/mortgage-loan-insurance-for-consumers/what-are-the-general-requirements-to-qualify-for-homeowner-mortgage-loan-insurance'],
  cost:   ['CMHC: mortgage loan insurance cost', 'https://www.cmhc-schl.gc.ca/consumers/home-buying/mortgage-loan-insurance-for-consumers/cmhc-mortgage-loan-insurance-cost'],
  thirty: ['Department of Finance Canada: 30-year mortgage rules', 'https://www.canada.ca/en/department-finance/news/2024/09/delivering-the-boldest-mortgage-reforms-in-decades.html'],
  ltt:    ['Government of Ontario: calculating land transfer tax', 'https://www.ontario.ca/document/land-transfer-tax/calculating-land-transfer-tax'],
  refund: ['Government of Ontario: refund for first-time homebuyers', 'https://www.ontario.ca/document/land-transfer-tax/land-transfer-tax-refunds-first-time-homebuyers'],
  condo:  ['Condominium Act, 1998 (sections 76, 138 and 139)', 'https://www.ontario.ca/laws/statute/98c19'],
  rent:   ['Government of Ontario: residential rent increases', 'https://www.ontario.ca/page/residential-rent-increases'],
  rights: ['Government of Ontario: renting, your rights', 'https://www.ontario.ca/page/renting-ontario-your-rights'],
  ltb:    ['Landlord and Tenant Board: guide to the Residential Tenancies Act', 'https://tribunalsontario.ca/documents/ltb/Brochures/Guide%20to%20RTA%20(English).html'],
  rta:    ['Residential Tenancies Act, 2006', 'https://www.ontario.ca/laws/statute/06r17'],
  lease:  ['Ontario standard lease', 'https://forms.mgcs.gov.on.ca/dataset/edff7620-980b-455f-9666-643196d8312f/resource/05677ea2-3173-4c0e-9a14-7a06cbcb41b9/download/2229e_standard-lease_static.pdf'],
  ohrc:   ['Ontario Human Rights Commission: housing', 'https://www.ohrc.on.ca/en/issues/housing/overview'],
  ohrcNew:['Ontario Human Rights Commission: newcomers and housing', 'https://www.ohrc.on.ca/en/learning/human-rights-and-newcomers/housing-human-right'],
  scam:   ['Competition Bureau Canada: rental scams', 'https://www.canada.ca/en/competition-bureau/news/2018/08/rental-scam-no-room-for-error.html'],
  guide:  ['RECO Information Guide', 'https://www.reco.on.ca/recoinformationguide'],
  compete:['RECO: competing offers', 'https://reco.on.ca/consumers/information-for-buyers/competing-offers'],
  know:   ['RECO: things buyers and sellers need to know', 'https://reco.on.ca/buyers-and-sellers/things-you-need-to-know'],
  defects:['RECO: facts a seller must disclose', 'https://www.reco.on.ca/agents-and-brokerages/reco-bulletins/reco-bulletin-7-4-facts-a-seller-has-a-legal-obligation-to-disclose'],
  fhsa:   ['Canada Revenue Agency: First Home Savings Account', 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/first-home-savings-account.html'],
  hbp:    ["Canada Revenue Agency: Home Buyers' Plan", 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans/what-home-buyers-plan.html'],
  home:   ['Canada Revenue Agency: principal residence', 'https://www.cra-arc.gc.ca/tx/tchncl/ncmtx/fls/s1/f3/s1-f3-c2-eng.html'],
  report: ['Canada Revenue Agency: reporting the sale of your home', 'https://www.canada.ca/en/revenue-agency/programs/about-canada-revenue-agency-cra/federal-government-budgets/budget-2016-growing-middle-class/reporting-sale-your-principal-residence-individuals.html'],
  prepay: ['Financial Consumer Agency of Canada: prepayment penalties', 'https://www.canada.ca/en/financial-consumer-agency/services/mortgages/reduce-prepayment-penalties.html'],
  nosi:   ['Government of Ontario: notices of security interest', 'https://www.ontario.ca/page/notices-security-interest'],
  bramp:  ['City of Brampton: additional residential units', 'https://www.brampton.ca/EN/residents/Building-Permits/second-dwelling'],
  brampMap:['City of Brampton: map of registered units', 'https://www.brampton.ca/EN/residents/Building-Permits/second-dwelling/pages/registered-additional-residential-units.aspx'],
  saug:   ['City of Mississauga: second units registry', 'https://www.mississauga.ca/publication/second-units-registry-list/'],
};
