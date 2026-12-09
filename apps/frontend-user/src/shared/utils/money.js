// Amounts in the supported contracts have at most two decimal places, including
// KHR. Use minor units for arithmetic and retain decimals when formatting.
export function addMoney(left, right) {
  const minor = Math.round(Number(left || 0) * 100) + Math.round(Number(right || 0) * 100);
  if (!Number.isSafeInteger(minor)) throw new RangeError('Amount exceeds the supported financial precision.');
  return minor / 100;
}
