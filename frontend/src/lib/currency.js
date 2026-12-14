import { EMPTY_STRING } from '../constants/common.js';
// Currency helper: format amounts as Indian Rupees
export function formatINR(amount) {
  if (amount === undefined || amount === null || amount === EMPTY_STRING) return '₹0';
  const n = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}
