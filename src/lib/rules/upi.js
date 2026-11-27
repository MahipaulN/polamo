import { paiseToRupeesString } from './money.js';

// Only payee, amount and order number go in the link — never buyer details.
export function buildUpiUri({ upiId, payeeName, amountPaise, orderNumber }) {
  const q = [
    ['pa', upiId],
    ['pn', payeeName],
    ['am', paiseToRupeesString(amountPaise)],
    ['cu', 'INR'],
    ['tn', `Polamo #${orderNumber}`],
  ]
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&');
  return `upi://pay?${q}`;
}
