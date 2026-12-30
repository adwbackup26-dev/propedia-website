/** '(647) 803 5288' → '647-803-5288'. Numbers from other countries need a +. Null when it cannot be a phone number. */
export function cleanPhone(v) {
  const s = String(v ?? '').trim(), d = s.replace(/\D/g, '');
  if (/[a-z]/i.test(s)) return null;
  const local = d.length === 11 && d[0] === '1' ? d.slice(1) : d;
  if (/^[2-9]\d{2}[2-9]\d{6}$/.test(local) && (!s.startsWith('+') || d.length === 11)) return `${local.slice(0, 3)}-${local.slice(3, 6)}-${local.slice(6)}`;
  return s.startsWith('+') && d[0] !== '1' && d.length >= 8 && d.length <= 15 ? `+${d}` : null;
}
