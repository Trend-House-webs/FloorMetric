export function validatePublicSiteUrl(raw: string | undefined): {
  configured: boolean;
  valid: boolean;
  origin: string | null;
  reason?: string;
} {
  const trimmed = (raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    return { configured: false, valid: false, origin: null, reason: 'PUBLIC_SITE_URL is not set.' };
  }
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const blockedHosts = new Set([
      'localhost',
      '127.0.0.1',
      '0.0.0.0',
      'example.com',
      'www.example.com',
      'example.org',
      'yourdomain.com',
      'my_app_url',
    ]);
    if (parsed.protocol !== 'https:') {
      return {
        configured: true,
        valid: false,
        origin: null,
        reason: `PUBLIC_SITE_URL must use https:// (got ${parsed.protocol}).`,
      };
    }
    if (blockedHosts.has(host) || host.endsWith('.local')) {
      return {
        configured: true,
        valid: false,
        origin: null,
        reason: `PUBLIC_SITE_URL cannot use localhost or placeholder host (${host}).`,
      };
    }
    return { configured: true, valid: true, origin: parsed.origin };
  } catch {
    return { configured: true, valid: false, origin: null, reason: `PUBLIC_SITE_URL is not a valid URL (${trimmed}).` };
  }
}
