// Indian mobile numbers. booking-rules.md section 4.
// Customers type the same number in many ways; we always store 10 digits.

/** Returns the 10-digit mobile number, or null if the text is not a valid Indian mobile number. */
export function normalisePhone(raw) {
  if (typeof raw !== 'string') return null;
  let number = raw.replace(/[ -]/g, '');
  if (number.startsWith('+91')) {
    number = number.slice(3);
  } else if (number.length === 12 && number.startsWith('91')) {
    number = number.slice(2);
  } else if (number.length === 11 && number.startsWith('0')) {
    number = number.slice(1);
  }
  return /^[6-9]\d{9}$/.test(number) ? number : null;
}
