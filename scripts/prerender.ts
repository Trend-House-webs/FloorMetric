import fs from 'fs';
import path from 'path';
import { Resvg } from '@resvg/resvg-js';
import { renderRouteHtml } from '../src/entry-server';
import { GUIDE_ARTICLES, TRUST_LEGAL_PAGES, getGuideByPath } from '../src/lib/editorialRegistry';
import { STATIC_PAGES, getReleasedTools } from '../src/lib/registry';
import {
  getAllIndexablePaths,
  getRouteSeoMeta,
  resolveSiteOrigin,
  RouteSeoMeta,
} from '../src/lib/siteConfig';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const OG_DIR = path.join(DIST_DIR, 'og');

const NOTO_FONT_FILES = [
  '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf',
  '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf',
].filter((p) => fs.existsSync(p));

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

function wrapTextLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if ((current + ' ' + w).length <= maxChars) {
      current += ' ' + w;
    } else {
      lines.push(current);
      current = w;
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = lines[maxLines - 1].slice(0, Math.max(0, maxChars - 3)).trimEnd() + '...';
  }
  return lines;
}

function renderSocialPreviewSvg(opts: {
  title: string;
  subtitle: string;
  badge: string;
  stats: { label: string; value: string }[];
}): string {
  const fontFamily = NOTO_FONT_FILES.length > 0 ? 'Noto Sans, sans-serif' : 'sans-serif';
  const titleLines = wrapTextLines(opts.title, 34, 2);
  const subLines = wrapTextLines(opts.subtitle, 68, 2);
  const statsSlice = opts.stats.slice(0, 4);
  const cardW = 250;
  const gap = 24;
  const startX = 72;

  const titleStartY = titleLines.length > 1 ? 202 : 218;
  const subStartY = titleLines.length > 1 ? 302 : 272;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  <rect width="1200" height="630" fill="#F5F7F9"/>
  <rect x="36" y="36" width="1128" height="558" rx="16" fill="#FFFFFF" stroke="#DCE3E8" stroke-width="2"/>

  <!-- Header Brand -->
  <g transform="translate(72, 74)">
    <path d="M22 30L4 21L22 12L40 21L22 30Z" fill="#087B72" fill-opacity="0.22" stroke="#087B72" stroke-width="2"/>
    <path d="M22 38L4 29L22 20L40 29L22 38Z" fill="#5CA49B" fill-opacity="0.45" stroke="#087B72" stroke-width="2"/>
    <path d="M22 24L7 16.5L22 9L37 16.5L22 24Z" fill="#087B72" stroke="#06635C" stroke-width="2"/>
    <text x="56" y="31" font-family="${fontFamily}" font-size="28" font-weight="700" fill="#101828">FloorMetric</text>
  </g>

  <text x="1128" y="106" text-anchor="end" font-family="${fontFamily}" font-size="20" font-weight="700" fill="#087B72">${escapeXml(opts.badge)}</text>
  <line x1="72" y1="142" x2="1128" y2="142" stroke="#DCE3E8" stroke-width="2"/>

  ${titleLines
    .map(
      (line, idx) =>
        `<text x="72" y="${titleStartY + idx * 54}" font-family="${fontFamily}" font-size="46" font-weight="700" fill="#101828">${escapeXml(line)}</text>`
    )
    .join('\n  ')}
  ${subLines
    .map(
      (line, idx) =>
        `<text x="72" y="${subStartY + idx * 32}" font-family="${fontFamily}" font-size="23" font-weight="400" fill="#475467">${escapeXml(line)}</text>`
    )
    .join('\n  ')}

  <!-- Worked summary boxes -->
  <g transform="translate(0, 392)">
    ${statsSlice
      .map((s, idx) => {
        const bx = startX + idx * (cardW + gap);
        return `
    <rect x="${bx}" y="0" width="${cardW}" height="148" rx="12" fill="#F8FAFC" stroke="#DCE3E8" stroke-width="2"/>
    <text x="${bx + 20}" y="44" font-family="${fontFamily}" font-size="18" font-weight="400" fill="#475467">${escapeXml(s.label.slice(0, 22))}</text>
    <text x="${bx + 20}" y="104" font-family="${fontFamily}" font-size="28" font-weight="700" fill="#087B72">${escapeXml(s.value.slice(0, 16))}</text>`;
      })
      .join('')}
  </g>
</svg>`;
}

function writeSocialPng(ogSlug: string, svgMarkup: string) {
  const resvg = new Resvg(svgMarkup, {
    fitTo: { mode: 'width', value: 1200 },
    font: {
      fontFiles: NOTO_FONT_FILES,
      loadSystemFonts: NOTO_FONT_FILES.length === 0,
      defaultFontFamily: NOTO_FONT_FILES.length > 0 ? 'Noto Sans' : 'sans-serif',
    },
  });
  const rendered = resvg.render();
  const pngBuffer = rendered.asPng();
  fs.writeFileSync(path.join(OG_DIR, `${ogSlug}.png`), pngBuffer);
}

function getPreviewSpecForRoute(routePath: string): {
  title: string;
  subtitle: string;
  badge: string;
  stats: { label: string; value: string }[];
} {
  if (routePath === '/') {
    const releasedCount = getReleasedTools().length;
    return {
      title: STATIC_PAGES['/'].h1,
      subtitle: STATIC_PAGES['/'].description,
      badge: 'Flooring & Tile Tools',
      stats: [
        { label: 'Released tools', value: `${releasedCount} calculators` },
        { label: 'Scale diagrams', value: 'Live SVG + PDF' },
        { label: 'Units', value: 'ft/in & Metric' },
        { label: 'Data processing', value: '100% in browser' },
      ],
    };
  }
  if (routePath === '/tools/') {
    return {
      title: STATIC_PAGES['/tools/'].h1,
      subtitle: STATIC_PAGES['/tools/'].description,
      badge: 'Tool Directory',
      stats: [
        { label: 'Flooring layouts', value: '2 planners' },
        { label: 'Orders & costs', value: '6 calculators' },
        { label: 'Tile & grout', value: '10 planners' },
        { label: 'Carpet & trim', value: '6 tools' },
      ],
    };
  }
  if (routePath === '/guides/') {
    return {
      title: STATIC_PAGES['/guides/'].h1,
      subtitle: STATIC_PAGES['/guides/'].description,
      badge: 'Estimating Guides',
      stats: [
        { label: 'Measuring', value: 'L-rooms & cutouts' },
        { label: 'Waste allowance', value: '5% to 20% rules' },
        { label: 'Tile edge cuts', value: 'Sliver prevention' },
        { label: 'Stair runners', value: 'Tread & riser math' },
      ],
    };
  }
  if (routePath === '/about/') {
    return {
      title: STATIC_PAGES['/about/'].h1,
      subtitle: STATIC_PAGES['/about/'].description,
      badge: 'About & Standards',
      stats: [
        { label: 'Inch standard', value: '25.4 mm exact' },
        { label: 'Carton rounding', value: 'Decimal-safe' },
        { label: 'Privacy', value: 'Browser-local' },
        { label: 'Verification', value: 'Worked examples' },
      ],
    };
  }

  const guide = getGuideByPath(routePath);
  if (guide) {
    return {
      title: guide.title,
      subtitle: guide.summary,
      badge: `${guide.category} Guide`,
      stats: [
        { label: 'Reading time', value: guide.readTime },
        { label: 'Category', value: guide.category },
        { label: 'Updated', value: guide.updatedAt },
        { label: 'Tools linked', value: `${guide.relatedTools.length} calculators` },
      ],
    };
  }

  const trust = TRUST_LEGAL_PAGES[routePath as keyof typeof TRUST_LEGAL_PAGES];
  if (trust) {
    return {
      title: trust.h1,
      subtitle: trust.intro,
      badge: 'Site Standards',
      stats: [
        { label: 'Execution', value: 'Client-side' },
        { label: 'Accounts', value: 'None required' },
        { label: 'Unit standard', value: '25.4 mm = 1 in' },
        { label: 'Output', value: 'Print & CSV/PDF' },
      ],
    };
  }

  const tool = getReleasedTools().find((t) => t.path === routePath);
  if (tool) {
    return {
      title: tool.h1,
      subtitle: tool.intro,
      badge: tool.categoryLabel,
      stats: tool.workedExample.outputs.slice(0, 4),
    };
  }

  return {
    title: 'FloorMetric Calculators',
    subtitle: 'Flooring, tile, grout, carpet, and trim estimating tools.',
    badge: 'FloorMetric',
    stats: [],
  };
}

function buildHeadTags(meta: RouteSeoMeta): string {
  const tags: string[] = [
    `<title>${escapeHtmlAttr(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="robots" content="${meta.robots}" />`,
  ];

  if (!meta.is404 && meta.canonicalUrl) {
    tags.push(`<link rel="canonical" href="${escapeHtmlAttr(meta.canonicalUrl)}" />`);
  }

  tags.push(
    `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta property="og:type" content="${meta.ogType}" />`,
    `<meta property="og:site_name" content="FloorMetric" />`
  );

  if (!meta.is404 && meta.canonicalUrl) {
    tags.push(`<meta property="og:url" content="${escapeHtmlAttr(meta.canonicalUrl)}" />`);
  }

  tags.push(
    `<meta property="og:image" content="${escapeHtmlAttr(meta.ogImageUrl)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(meta.ogImageUrl)}" />`
  );

  if (meta.publishedTime) {
    tags.push(`<meta property="article:published_time" content="${escapeHtmlAttr(meta.publishedTime)}" />`);
  }
  if (meta.modifiedTime) {
    tags.push(`<meta property="article:modified_time" content="${escapeHtmlAttr(meta.modifiedTime)}" />`);
  }
  if (meta.jsonLd) {
    tags.push(`<script id="fm-jsonld" type="application/ld+json">${JSON.stringify(meta.jsonLd)}</script>`);
  }

  return tags.join('\n    ');
}

function stripBaseSeoHeadTags(templateHtml: string): string {
  let clean = templateHtml;
  clean = clean.replace(/<title>[\s\S]*?<\/title>\s*/gi, '');
  clean = clean.replace(/<link\b[^>]*rel=["']canonical["'][^>]*\/?>\s*/gi, '');
  clean = clean.replace(/<meta\b[^>]*name=["'](?:description|robots|twitter:[^"']+)["'][\s\S]*?\/?>\s*/gi, '');
  clean = clean.replace(/<meta\b[^>]*property=["'](?:og:[^"']+|article:[^"']+)["'][\s\S]*?\/?>\s*/gi, '');
  clean = clean.replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>\s*/gi, '');
  return clean;
}

function buildPageHtml(opts: {
  cleanTemplateHtml: string;
  routePath: string;
  meta: RouteSeoMeta;
}): string {
  const appHtml = renderRouteHtml(opts.routePath);
  const headTags = buildHeadTags(opts.meta);

  let html = opts.cleanTemplateHtml;
  html = html.replace('</head>', () => `    ${headTags}\n  </head>`);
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
  const rawTemplateHtml = fs.readFileSync(templatePath, 'utf8');
  if (!rawTemplateHtml.includes('<div id="root"></div>')) {
    console.error('Error: dist/index.html does not contain an empty <div id="root"></div>. Run vite build before prerender.');
    process.exit(1);
  }

  const origin = resolveSiteOrigin(process.env.PUBLIC_SITE_URL);
  const cleanTemplateHtml = stripBaseSeoHeadTags(rawTemplateHtml);

  // Clean old SVG previews if present and recreate dist/og for PNGs
  fs.rmSync(OG_DIR, { recursive: true, force: true });
  fs.mkdirSync(OG_DIR, { recursive: true });

  const allRoutes = getAllIndexablePaths();
  const renderedOgSlugs = new Set<string>();

  for (const routePath of allRoutes) {
    const meta = getRouteSeoMeta(routePath, origin);
    if (!renderedOgSlugs.has(meta.ogSlug)) {
      const spec = getPreviewSpecForRoute(routePath);
      const svg = renderSocialPreviewSvg(spec);
      writeSocialPng(meta.ogSlug, svg);
      renderedOgSlugs.add(meta.ogSlug);
    }

    const pageHtml = buildPageHtml({
      cleanTemplateHtml,
      routePath,
      meta,
    });
    writeRouteFile(routePath, pageHtml);
  }

  // Dedicated 404.html (noindex, zero canonical/og:url/JSON-LD, never listed in sitemap.xml)
  const meta404 = getRouteSeoMeta('/404-not-found/', origin);
  const html404 = buildPageHtml({
    cleanTemplateHtml,
    routePath: '/404-not-found/',
    meta: meta404,
  });
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), html404, 'utf8');

  // Valid XML sitemap with absolute HTTPS URLs only (authentic updatedAt only on guide articles)
  const sitemapEntries = allRoutes
    .map((p) => {
      const loc = `${origin}${p}`;
      const guide = getGuideByPath(p);
      if (guide?.updatedAt) {
        return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${escapeXml(guide.updatedAt)}</lastmod>\n  </url>`;
      }
      return `  <url>\n    <loc>${escapeXml(loc)}</loc>\n  </url>`;
    })
    .join('\n');
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries}\n</urlset>\n`;
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');

  // Clean production robots.txt
  const robotsTxt = `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`;
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robotsTxt, 'utf8');

  console.log(
    `Pre-rendered ${allRoutes.length} canonical routes + 404.html + ${renderedOgSlugs.size} PNG social previews (1200x630) for origin ${origin}.`
  );
  console.log(
    `Breakdown: 4 core static, ${GUIDE_ARTICLES.length} guides, ${Object.keys(TRUST_LEGAL_PAGES).length} trust/policy, ${getReleasedTools().length} tools.`
  );
}

main();
