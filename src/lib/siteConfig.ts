import { GUIDE_ARTICLES, TRUST_LEGAL_PAGES, getGuideByPath, getTrustPageByPath } from './editorialRegistry';
import { STATIC_PAGES, getReleasedTools, getToolByPath, normalizePath } from './registry';
import { ToolDefinition } from './types';

export const DEFAULT_PRODUCTION_ORIGIN = 'https://floormetric.vercel.app';

export function validatePublicSiteUrl(
  raw: string | undefined,
  options: { allowFallback?: boolean } = {}
): {
  configured: boolean;
  valid: boolean;
  origin: string | null;
  usedFallback?: boolean;
  reason?: string;
} {
  const trimmed = (raw || '').trim().replace(/\/+$/, '');
  if (!trimmed) {
    if (options.allowFallback) {
      return {
        configured: false,
        valid: true,
        origin: DEFAULT_PRODUCTION_ORIGIN,
        usedFallback: true,
      };
    }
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
    // Reject localhost, placeholders, or ephemeral Vercel preview URLs
    const isEphemeralVercelPreview =
      host.endsWith('.vercel.app') && host !== 'floormetric.vercel.app';
    if (blockedHosts.has(host) || host.endsWith('.local') || isEphemeralVercelPreview) {
      return {
        configured: true,
        valid: false,
        origin: null,
        reason: `PUBLIC_SITE_URL cannot use localhost, placeholder, or preview host (${host}).`,
      };
    }
    return { configured: true, valid: true, origin: parsed.origin };
  } catch {
    return {
      configured: true,
      valid: false,
      origin: null,
      reason: `PUBLIC_SITE_URL is not a valid URL (${trimmed}).`,
    };
  }
}

export function resolveSiteOrigin(raw?: string): string {
  const checked = validatePublicSiteUrl(raw, { allowFallback: true });
  if (checked.valid && checked.origin) {
    return checked.origin;
  }
  throw new Error(checked.reason || 'Invalid PUBLIC_SITE_URL');
}

export function getAllIndexablePaths(): string[] {
  const core = Object.keys(STATIC_PAGES);
  const guides = GUIDE_ARTICLES.map((g) => g.path);
  const trust = Object.keys(TRUST_LEGAL_PAGES);
  const tools = getReleasedTools().map((t) => t.path);
  return [...core, ...guides, ...trust, ...tools];
}

export interface RouteSeoMeta {
  path: string;
  canonicalUrl: string;
  title: string;
  description: string;
  robots: 'index, follow' | 'noindex, follow';
  ogType: 'website' | 'article';
  ogImageUrl: string;
  ogSlug: string;
  is404: boolean;
  publishedTime?: string;
  modifiedTime?: string;
  jsonLd: Record<string, unknown> | null;
}

function buildToolJsonLd(tool: ToolDefinition, origin: string): Record<string, unknown> {
  const url = `${origin}${tool.path}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: tool.htmlTitle,
        description: tool.metaDescription,
        isPartOf: { '@id': `${origin}/#website` },
        breadcrumb: { '@id': `${url}#breadcrumb` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: 'Tools', item: `${origin}/tools/` },
          { '@type': 'ListItem', position: 3, name: tool.shortName, item: url },
        ],
      },
      {
        '@type': 'WebApplication',
        '@id': `${url}#app`,
        name: tool.shortName,
        url,
        description: tool.metaDescription,
        applicationCategory: 'UtilityApplication',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      },
    ],
  };
}

export function getRouteSeoMeta(rawPath: string, origin: string = DEFAULT_PRODUCTION_ORIGIN): RouteSeoMeta {
  const normOrigin = origin.replace(/\/+$/, '') || DEFAULT_PRODUCTION_ORIGIN;
  const path = normalizePath(rawPath || '/');

  if (path === '/') {
    const meta = STATIC_PAGES['/'];
    return {
      path,
      canonicalUrl: `${normOrigin}/`,
      title: meta.title,
      description: meta.description,
      robots: 'index, follow',
      ogType: 'website',
      ogSlug: 'home',
      ogImageUrl: `${normOrigin}/og/home.png`,
      is404: false,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebSite',
            '@id': `${normOrigin}/#website`,
            name: 'FloorMetric',
            url: `${normOrigin}/`,
            description: meta.description,
          },
          {
            '@type': 'Organization',
            '@id': `${normOrigin}/#organization`,
            name: 'FloorMetric',
            url: `${normOrigin}/`,
          },
        ],
      },
    };
  }

  if (path === '/tools/') {
    const meta = STATIC_PAGES['/tools/'];
    const tools = getReleasedTools();
    const url = `${normOrigin}/tools/`;
    return {
      path,
      canonicalUrl: url,
      title: meta.title,
      description: meta.description,
      robots: 'index, follow',
      ogType: 'website',
      ogSlug: 'tools',
      ogImageUrl: `${normOrigin}/og/tools.png`,
      is404: false,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            '@id': `${url}#webpage`,
            url,
            name: meta.title,
            description: meta.description,
            isPartOf: { '@id': `${normOrigin}/#website` },
          },
          {
            '@type': 'ItemList',
            numberOfItems: tools.length,
            itemListElement: tools.map((t, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: t.shortName,
              url: `${normOrigin}${t.path}`,
            })),
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${normOrigin}/` },
              { '@type': 'ListItem', position: 2, name: 'Tools', item: url },
            ],
          },
        ],
      },
    };
  }

  if (path === '/guides/') {
    const meta = STATIC_PAGES['/guides/'];
    const url = `${normOrigin}/guides/`;
    return {
      path,
      canonicalUrl: url,
      title: meta.title,
      description: meta.description,
      robots: 'index, follow',
      ogType: 'website',
      ogSlug: 'guides',
      ogImageUrl: `${normOrigin}/og/guides.png`,
      is404: false,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            '@id': `${url}#webpage`,
            url,
            name: meta.title,
            description: meta.description,
            isPartOf: { '@id': `${normOrigin}/#website` },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${normOrigin}/` },
              { '@type': 'ListItem', position: 2, name: 'Guides', item: url },
            ],
          },
        ],
      },
    };
  }

  if (path === '/about/') {
    const meta = STATIC_PAGES['/about/'];
    const url = `${normOrigin}/about/`;
    return {
      path,
      canonicalUrl: url,
      title: meta.title,
      description: meta.description,
      robots: 'index, follow',
      ogType: 'website',
      ogSlug: 'about',
      ogImageUrl: `${normOrigin}/og/about.png`,
      is404: false,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'AboutPage',
            '@id': `${url}#webpage`,
            url,
            name: meta.title,
            description: meta.description,
            isPartOf: { '@id': `${normOrigin}/#website` },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${normOrigin}/` },
              { '@type': 'ListItem', position: 2, name: 'About', item: url },
            ],
          },
        ],
      },
    };
  }

  const guide = getGuideByPath(path);
  if (guide) {
    const url = `${normOrigin}${guide.path}`;
    return {
      path,
      canonicalUrl: url,
      title: guide.htmlTitle,
      description: guide.metaDescription,
      robots: 'index, follow',
      ogType: 'article',
      ogSlug: `guide-${guide.slug}`,
      ogImageUrl: `${normOrigin}/og/guide-${guide.slug}.png`,
      is404: false,
      publishedTime: guide.publishedAt,
      modifiedTime: guide.updatedAt,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'Article',
            '@id': `${url}#article`,
            headline: guide.title,
            description: guide.metaDescription,
            datePublished: guide.publishedAt,
            dateModified: guide.updatedAt,
            author: { '@type': 'Organization', name: 'FloorMetric' },
            publisher: { '@type': 'Organization', name: 'FloorMetric' },
            mainEntityOfPage: { '@type': 'WebPage', '@id': url },
            image: `${normOrigin}/og/guide-${guide.slug}.png`,
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${normOrigin}/` },
              { '@type': 'ListItem', position: 2, name: 'Guides', item: `${normOrigin}/guides/` },
              { '@type': 'ListItem', position: 3, name: guide.title, item: url },
            ],
          },
        ],
      },
    };
  }

  const trust = getTrustPageByPath(path);
  if (trust) {
    const url = `${normOrigin}${trust.path}`;
    const pageType = trust.path === '/contact/' ? 'ContactPage' : 'WebPage';
    return {
      path,
      canonicalUrl: url,
      title: trust.htmlTitle,
      description: trust.metaDescription,
      robots: 'index, follow',
      ogType: 'website',
      ogSlug: trust.ogSlug,
      ogImageUrl: `${normOrigin}/og/${trust.ogSlug}.png`,
      is404: false,
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': pageType,
            '@id': `${url}#webpage`,
            url,
            name: trust.htmlTitle,
            description: trust.metaDescription,
            isPartOf: { '@id': `${normOrigin}/#website` },
          },
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${normOrigin}/` },
              { '@type': 'ListItem', position: 2, name: trust.title, item: url },
            ],
          },
        ],
      },
    };
  }

  const tool = getToolByPath(path);
  if (tool && tool.status === 'released') {
    return {
      path: tool.path,
      canonicalUrl: `${normOrigin}${tool.path}`,
      title: tool.htmlTitle,
      description: tool.metaDescription,
      robots: 'index, follow',
      ogType: 'website',
      ogSlug: tool.slug,
      ogImageUrl: `${normOrigin}/og/${tool.slug}.png`,
      is404: false,
      jsonLd: buildToolJsonLd(tool, normOrigin),
    };
  }

  return {
    path,
    canonicalUrl: '',
    title: 'Page Not Found | FloorMetric',
    description: 'The requested FloorMetric page could not be found.',
    robots: 'noindex, follow',
    ogType: 'website',
    ogSlug: 'home',
    ogImageUrl: `${normOrigin}/og/home.png`,
    is404: true,
    jsonLd: null,
  };
}
