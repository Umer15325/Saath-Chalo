const DEFAULT_DOMAIN = '@cloud.neduet.edu.pk';

function normalizeDomain(raw: string): string {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return DEFAULT_DOMAIN;
  return cleaned.startsWith('@') ? cleaned : `@${cleaned}`;
}

/**
 * Server-side email domain config.
 * Note: DEV overrides are strictly ignored whenever NODE_ENV === 'production'.
 */
export function getAllowedEmailConfig() {
  const primaryDomain = normalizeDomain(
    process.env.ALLOWED_EMAIL_DOMAIN || DEFAULT_DOMAIN
  );

  const isDev = process.env.NODE_ENV !== 'production';
  const devOverrideEnabled =
    isDev && process.env.ALLOW_DEV_TEST_EMAILS === 'true';

  const devDomains = devOverrideEnabled
    ? (process.env.DEV_ALLOWED_EMAIL_DOMAINS || '')
        .split(',')
        .map((d) => d.trim().toLowerCase())
        .filter(Boolean)
        .map(normalizeDomain)
    : [];

  const allowedDomains = Array.from(new Set([primaryDomain, ...devDomains]));

  return {
    primaryDomain,
    devOverrideEnabled,
    allowedDomains,
  };
}

export function isEmailDomainAllowed(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  const { allowedDomains } = getAllowedEmailConfig();
  return allowedDomains.some((domain) => normalized.endsWith(domain));
}

export function getAdminEmailAllowlist(): string[] {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return getAdminEmailAllowlist().includes(email.trim().toLowerCase());
}

export function getAppUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (raw) return raw.replace(/\/+$/, '');
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return 'http://localhost:3000';
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      anonKey &&
      !url.includes('YOUR_PROJECT_REF') &&
      !anonKey.includes('YOUR_SUPABASE_ANON_KEY')
  );
}
