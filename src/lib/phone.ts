/**
 * Normalizes Pakistani mobile numbers into strict E.164 format (+923XXXXXXXXX).
 * Accepts formats like: 0300-1234567, 03001234567, +923001234567, 923001234567.
 */
export function normalizePakistaniWhatsApp(input: string): string | null {
  const digitsOnly = input.replace(/[^\d+]/g, '');

  let normalized = '';
  if (/^\+923\d{9}$/.test(digitsOnly)) {
    normalized = digitsOnly;
  } else if (/^923\d{9}$/.test(digitsOnly)) {
    normalized = `+${digitsOnly}`;
  } else if (/^03\d{9}$/.test(digitsOnly)) {
    normalized = `+92${digitsOnly.slice(1)}`;
  } else if (/^3\d{9}$/.test(digitsOnly)) {
    normalized = `+92${digitsOnly}`;
  } else {
    return null;
  }

  return /^\+923\d{9}$/.test(normalized) ? normalized : null;
}

/**
 * Formats +923001234567 for human readability as +92 300 1234567.
 */
export function formatPakistaniWhatsApp(e164: string): string {
  const match = /^\+92(3\d{2})(\d{7})$/.exec(e164.trim());
  if (!match) return e164;
  return `+92 ${match[1]} ${match[2]}`;
}

/**
 * Builds a strictly validated https://wa.me/<digits> URL.
 * Returns null if the number does not match +923XXXXXXXXX.
 */
export function buildWhatsAppChatUrl(
  e164: string,
  eventTitle?: string
): string | null {
  const normalized = normalizePakistaniWhatsApp(e164);
  if (!normalized) return null;

  const digits = normalized.slice(1); // strip '+'
  const message = eventTitle
    ? `Assalam-o-Alaikum! Main Saath Chalo pe "${eventTitle}" ke liye connect kar raha/rahi hun.`
    : 'Assalam-o-Alaikum! Main Saath Chalo (NED) se connect kar raha/rahi hun.';

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
