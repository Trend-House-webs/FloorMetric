import fs from 'fs';
import path from 'path';
import { renderRouteHtml } from '../src/entry-server';
import { STATIC_PAGES, getReleasedTools } from '../src/lib/registry';
import { ToolDefinition } from '../src/lib/types';
import { validatePublicSiteUrl } from './siteUrl';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const OG_DIR = path.join(DIST_DIR, 'og');

function escapeHtmlAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function renderSocialPreviewSvg(opts: {
  title: string;
  subtitle: string;
  badge: string;
  stats: { label: string; value: string }[];
}): string {
  const statsSlice = opts.stats.slice(0, 4);
  const cardW = 250;
  const gap = 24;
  const startX = 72;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  <rect width="1200" height="630" fill="#F5F7F9"/>
  <rect x="36" y="36" width="1128" height="558" rx="16" fill="#FFFFFF" stroke="#DCE3E8" stroke-width="2"/>

  <!-- Header Brand -->
  <g transform="translate(72, 76)">
    <path d="M22 30L4 21L22 12L40 21L22 30Z" fill="#087B72" fill-opacity="0.22" stroke="#087B72" stroke-width="2"/>
    <path d="M22 38L4 29L22 20L40 29L22 38Z" fill="#5CA49B" fill-opacity="0.45" stroke="#087B72" stroke-width="2"/>
    <path d="M22 24L7 16.5L22 9L37 16.5L22 24Z" fill="#087B72" stroke="#06635C" stroke-width="2"/>
    <text x="56" y="29" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="26" font-weight="700" fill="#101828">FloorMetric</text>
  </g>

  <text x="1128" y="104" text-anchor="end" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="20" font-weight="600" fill="#087B72">${escapeXml(opts.badge)}</text>
  <line x1="72" y1="142" x2="1128" y2="142" stroke="#DCE3E8" stroke-width="2"/>

  <text x="72" y="218" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="52" font-weight="700" fill="#101828">${escapeXml(opts.title.slice(0, 42))}</text>
  <text x="72" y="268" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="24" font-weight="400" fill="#475467">${escapeXml(opts.subtitle.slice(0, 82))}</text>

  <!-- Worked summary boxes -->
  <g transform="translate(0, 340)">
    ${statsSlice
      .map((s, idx) => {
        const bx = startX + idx * (cardW + gap);
        return `
    <rect x="${bx}" y="0" width="${cardW}" height="156" rx="12" fill="#F8FAFC" stroke="#DCE3E8" stroke-width="2"/>
    <text x="${bx + 20}" y="42" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="18" font-weight="500" fill="#475467">${escapeXml(s.label.slice(0, 24))}</text>
    <text x="${bx + 20}" y="102" font-family="Plus Jakarta Sans, Inter, system-ui, sans-serif" font-size="30" font-weight="700" fill="#087B72">${escapeXml(s.value.slice(0, 18))}</text>`;
      })
      .join('')}
  </g>
</svg>`;
}

function buildJsonLd(opts: {
  routePath: string;
  origin: string | null;
  tool?: ToolDefinition;
  staticTitle?: string;
}): string {
  const base = opts.origin || '';
  if (opts.tool) {
    const t = opts.tool;
    const data = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${base}/` },
            { '@type': 'ListItem', position: 2, name: 'Tools', item: `${base}/tools/` },
            { '@type': 'ListItem', position: 3, name: t.shortName, item: `${base}${t.path}` },
          ],
        },
        {
          '@type': 'WebApplication',
          name: t.shortName,
          url: `${base}${t.path}`,
          description: t.metaDescription,
          applicationCategory: 'UtilityApplication',
          operatingSystem: 'Any',
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
          },
        },
      ],
    };
    return JSON.stringify(data);
  }

  if (opts.routePath === '/') {
    return JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'FloorMetric',
      url: `${base}/`,
      description: STATIC_PAGES['/'].description,
    });
  }

  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${base}/` },
      { '@type': 'ListItem', position: 2, name: opts.staticTitle || 'FloorMetric', item: `${base}${opts.routePath}` },
    ],
  });
}

function buildPageHtml(opts: {
  templateHtml: string;
  routePath: string;
  title: string;
  description: string;
  ogImageFile: string;
  origin: string | null;
  jsonLd?: string;
  noindex?: boolean;
}): string {
  const appHtml = renderRouteHtml(opts.routePath);
  const ogImageUrl = opts.origin ? `${opts.origin}/og/${opts.ogImageFile}` : `/og/${opts.ogImageFile}`;

  const extraHeadTags = [
    opts.noindex
      ? `<meta name="robots" content="noindex, follow" />`
      : `<meta name="robots" content="index, follow" />`,
    opts.origin && !opts.noindex
      ? `<link rel="canonical" href="${escapeHtmlAttr(`${opts.origin}${opts.routePath}`)}" />`
      : '',
    opts.origin && !opts.noindex
      ? `<meta property="og:url" content="${escapeHtmlAttr(`${opts.origin}${opts.routePath}`)}" />`
      : '',
    `<meta property="og:image" content="${escapeHtmlAttr(ogImageUrl)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(ogImageUrl)}" />`,
    opts.jsonLd ? `<script type="application/ld+json">${opts.jsonLd}</script>` : '',
  ]
    .filter(Boolean)
    .join('\n    ');

  let html = opts.templateHtml;
  html = html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeHtmlAttr(opts.title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta name="description" content="${escapeHtmlAttr(opts.description)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta property="og:title" content="${escapeHtmlAttr(opts.title)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    () => `<meta property="og:description" content="${escapeHtmlAttr(opts.description)}" />`
  );
  html = html.replace('</head>', () => `    ${extraHeadTags}\n  </head>`);
  html = html.replace('<div id="root"></div>', () => `<div id="root">${appHtml}</div>`);
  return html;
}

function writeRouteFile(routePath: string, html: string) {
  if (routePath === '/') {
    fs.writeFileSync(path.join(DIST_DIR, 'index.html'), html, 'utf8');
    return;
  }
  const clean = routePath.replace(/^\/+|\/+$/g, '');
  const dir = path.join(DIST_DIR, clean);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
}

function main() {
  const templatePath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(templatePath)) {
    console.error('Error: dist/index.html not found. Run vite build first.');
    process.exit(1);
  }
  const templateHtml = fs.readFileSync(templatePath, 'utf8');
  if (!templateHtml.includes('<div id="root"></div>')) {
    console.error('Error: dist/index.html does not contain an empty <div id="root"></div>. Run vite build before prerender.');
    process.exit(1);
  }
  fs.mkdirSync(OG_DIR, { recursive: true });

  const siteUrlStatus = validatePublicSiteUrl(process.env.PUBLIC_SITE_URL);
  if (siteUrlStatus.configured && !siteUrlStatus.valid) {
    console.error(`Invalid PUBLIC_SITE_URL: ${siteUrlStatus.reason}`);
    process.exit(1);
  }
  const origin = siteUrlStatus.valid ? siteUrlStatus.origin : null;

  const releasedTools = getReleasedTools();
  const canonicalRoutes: string[] = [];

  // 1. Static pages
  const staticEntries: {
    path: '/' | '/tools/' | '/guides/' | '/about/';
    ogName: string;
    label: string;
    stats: { label: string; value: string }[];
  }[] = [
    {
      path: '/',
      ogName: 'home',
      label: 'Flooring & Tile Tools',
      stats: [
        { label: 'Released tools', value: `${releasedTools.length} calculators` },
        { label: 'Scale diagrams', value: 'Live SVG + PDF' },
        { label: 'Units', value: 'ft/in & Metric' },
        { label: 'Data processing', value: '100% in browser' },
      ],
    },
    {
      path: '/tools/',
      ogName: 'tools',
      label: 'Tool Directory',
      stats: [
        { label: 'Plank & Waste', value: '2 planners' },
        { label: 'Flooring Orders', value: '6 calculators' },
        { label: 'Tile & Grout', value: '10 planners' },
        { label: 'Carpet & Trim', value: '6 tools' },
      ],
    },
    {
      path: '/guides/',
      ogName: 'guides',
      label: 'Estimating Guides',
      stats: [
        { label: 'Expansion gaps', value: 'Perimeter rules' },
        { label: 'Edge sliver checks', value: 'Center vs Wall' },
        { label: 'Grout & thinset', value: 'Datasheet yields' },
        { label: 'Roll & seam math', value: 'Pattern repeats' },
      ],
    },
    {
      path: '/about/',
      ogName: 'about',
      label: 'Methodology',
      stats: [
        { label: 'Inch standard', value: '25.4 mm exact' },
        { label: 'Carton rounding', value: 'Decimal-safe' },
        { label: 'Device saves', value: 'Local only' },
        { label: 'Verification', value: 'Worked examples' },
      ],
    },
  ];

  for (const s of staticEntries) {
    const meta = STATIC_PAGES[s.path];
    const ogSvg = renderSocialPreviewSvg({
      title: meta.h1,
      subtitle: meta.description,
      badge: s.label,
      stats: s.stats,
    });
    fs.writeFileSync(path.join(OG_DIR, `${s.ogName}.svg`), ogSvg, 'utf8');

    const pageHtml = buildPageHtml({
      templateHtml,
      routePath: s.path,
      title: meta.title,
      description: meta.description,
      ogImageFile: `${s.ogName}.svg`,
      origin,
      jsonLd: buildJsonLd({
        routePath: s.path,
        origin,
        staticTitle: s.label,
      }),
    });
    writeRouteFile(s.path, pageHtml);
    canonicalRoutes.push(s.path);
  }

  // 2. All 24 released tool pages
  for (const tool of releasedTools) {
    const ogSvg = renderSocialPreviewSvg({
      title: tool.h1,
      subtitle: tool.intro,
      badge: tool.categoryLabel,
      stats: tool.workedExample.outputs.slice(0, 4),
    });
    fs.writeFileSync(path.join(OG_DIR, `${tool.slug}.svg`), ogSvg, 'utf8');

    const pageHtml = buildPageHtml({
      templateHtml,
      routePath: tool.path,
      title: tool.htmlTitle,
      description: tool.metaDescription,
      ogImageFile: `${tool.slug}.svg`,
      origin,
      jsonLd: buildJsonLd({
        routePath: tool.path,
        origin,
        tool,
      }),
    });
    writeRouteFile(tool.path, pageHtml);
    canonicalRoutes.push(tool.path);
  }

  // 3. Dedicated 404.html (never listed in sitemap.xml)
  const html404 = buildPageHtml({
    templateHtml,
    routePath: '/404-not-found/',
    title: 'Page Not Found | FloorMetric',
    description: 'The requested FloorMetric page could not be found.',
    ogImageFile: 'home.svg',
    origin,
    noindex: true,
  });
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), html404, 'utf8');

  // 4. sitemap.xml (canonical released URLs only)
  const today = new Date().toISOString().slice(0, 10);
  const sitemapUrls = canonicalRoutes
    .map((p) => {
      const loc = origin ? `${origin}${p}` : p;
      return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`;
    })
    .join('\n');
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls}\n</urlset>\n`;
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');

  // 5. robots.txt
  const robotsLines = ['User-agent: *', 'Allow: /'];
  if (origin) {
    robotsLines.push(`Sitemap: ${origin}/sitemap.xml`);
  } else {
    robotsLines.push('# Set PUBLIC_SITE_URL=https://your-domain.example during production build to include full Sitemap URL');
  }
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robotsLines.join('\n') + '\n', 'utf8');

  console.log(
    `Pre-rendered ${canonicalRoutes.length} canonical routes + 404.html + ${canonicalRoutes.length} social previews.`
  );
  if (!origin) {
    console.warn(
      'Notice: PUBLIC_SITE_URL was not set; omitted production canonical/og:url tags for safe local staging.'
    );
  }
}

main();
