// All money is integer paise. These helpers are the only place rupees appear.

const whole = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const fractional = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatINR(paise) {
  const rupees = paise / 100;
  return '₹' + (paise % 100 === 0 ? whole.format(rupees) : fractional.format(rupees));
}

export function paiseToRupeesString(paise) {
  return (paise / 100).toFixed(2);
}

export function rupeesToPaise(input) {
  const s = String(input).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}
