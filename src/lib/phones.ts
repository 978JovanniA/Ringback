/** US-leaning phone helpers. Stored form is E.164. Matching key is the last 10 digits. */

export function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

export function normalizePhone(value: string) {
  const digits = digitsOnly(value);
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  if (value.trim().startsWith("+") && digits.length >= 10) return `+${digits}`;
  if (digits.length > 11) return `+${digits}`;
  return digits ? `+${digits}` : "";
}

export function phoneKey(value: string) {
  const digits = digitsOnly(normalizePhone(value) || value);
  if (digits.length >= 10) return digits.slice(-10);
  return digits;
}

export function isValidPhone(value: string) {
  return phoneKey(value).length === 10;
}

export function formatPhone(value: string) {
  const key = phoneKey(value);
  if (key.length !== 10) return value;
  return `(${key.slice(0, 3)}) ${key.slice(3, 6)}-${key.slice(6)}`;
}

export function telHref(value: string) {
  const normalized = normalizePhone(value);
  return `tel:${normalized}`;
}

export function smsHref(value: string, body?: string) {
  const normalized = normalizePhone(value);
  if (!body) return `sms:${normalized}`;
  return `sms:${normalized}?&body=${encodeURIComponent(body)}`;
}

export function mapsHref(address: string) {
  return `https://maps.google.com/?q=${encodeURIComponent(address)}`;
}
