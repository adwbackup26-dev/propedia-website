// The numbers behind every monthly estimate. This is the only file to edit when they change.
// Update `checked` at the same time: visitors see that date.
export const ASSUMPTIONS = {
  checked: 'December 29, 2026',
  years: 25,
  // 5-year fixed, yearly %. Low = best online rate, high = typical bank rate.
  rate: { insured: [4.4, 4.9], uninsured: [4.6, 5.0] },   // insured = under 20% down
  // $ a month: hydro, gas and water
  utilities: { detached: [300, 450], attached: [230, 380], condoTown: [180, 320], condo: [70, 160] },
  // $ a month
  insurance: { house: [140, 220], condo: [30, 60] },
  // $ a month: asking rent for a 1 to 2 bedroom basement unit in the GTA
  basementRent: [1400, 1850],
};
