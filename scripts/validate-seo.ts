import fs from 'fs';
import path from 'path';
import { GUIDE_ARTICLES, TRUST_LEGAL_PAGES, getGuideByPath } from '../src/lib/editorialRegistry';
import { STATIC_PAGES, getReleasedTools } from '../src/lib/registry';
import {
  DEFAULT_PRODUCTION_ORIGIN,
  getAllIndexablePaths,
  validatePublicSiteUrl,
} from '../src/lib/siteConfig';

const DIST_DIR = path.resolve(process.cwd(), 'dist');

function routeToFile(routePath: string): string {
  if (routePath === '/') return path.join(DIST_DIR, 'index.html');
  const clean = routePath.replace(/^\/+|\/+$/g, '');
  return path.join(DIST_DIR, clean, 'index.html');
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;|&apos;/g, "'");
}

function readPngDimensions(filePath: string): { valid: boolean; width: number; height: number; bytes: number } {
  const buf = fs.readFileSync(filePath);
  const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buf.length < 24 || pngSig.some((b, i) => buf[i] !== b)) {
    return { valid: false, width: 0, height: 0, bytes: buf.length };
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { valid: true, width, height, bytes: buf.length };
}

function collectJsonUrls(node: unknown, out: string[] = []): string[] {
  if (typeof node === 'string') {
    if (/^https?:\/\//i.test(node) || node.startsWith('/')) {
      out.push(node);
    }
    return out;
  }
  if (Array.isArray(node)) {
    for (const item of node) collectJsonUrls(item, out);
    return out;
  }
  if (node && typeof node === 'object') {
    for (const [key, val] of Object.entries(node as Record<string, unknown>)) {
      if (key === '@context') continue;
      collectJsonUrls(val, out);
    }
  }
  return out;
}

function runAudit() {
  const errors: string[] = [];

  if (!fs.existsSync(DIST_DIR)) {
    console.error('dist/ folder missing. Run npm run build first.');
    process.exit(1);
  }

  // 1. Validate origin configuration (uses approved fallback when env var is omitted)
  const siteCheck = validatePublicSiteUrl(process.env.PUBLIC_SITE_URL, { allowFallback: true });
  if (!siteCheck.valid || !siteCheck.origin) {
    errors.push(`Origin invalid: ${siteCheck.reason}`);
  }
  const origin = siteCheck.origin || DEFAULT_PRODUCTION_ORIGIN;

  // 2. Validate vercel.json routing rules
  const vercelPath = path.resolve(process.cwd(), 'vercel.json');
  if (!fs.existsSync(vercelPath)) {
    errors.push('Missing vercel.json');
  } else {
    try {
      const vercelCfg = JSON.parse(fs.readFileSync(vercelPath, 'utf8'));
      if (vercelCfg.trailingSlash !== true) {
        errors.push('vercel.json must enforce "trailingSlash": true');
      }
      const rewrites = JSON.stringify(vercelCfg.rewrites || []);
      if (/index\.html/.test(rewrites)) {
        errors.push('vercel.json must NOT contain wildcard catch-all rewrites to index.html');
      }
    } catch {
      errors.push('vercel.json is not valid JSON');
    }
  }

  const tools = getReleasedTools();
  const expectedRoutes = getAllIndexablePaths();
  const expectedSet = new Set(expectedRoutes);

  const seenTitles = new Map<string, string>();
  const seenDescs = new Map<string, string>();
  const seenH1s = new Map<string, string>();

  // 3. Audit every canonical route
  for (const route of expectedRoutes) {
    const htmlFile = routeToFile(route);
    if (!fs.existsSync(htmlFile)) {
      errors.push(`Missing static HTML document for ${route}: ${htmlFile}`);
      continue;
    }

    const html = fs.readFileSync(htmlFile, 'utf8');
    const decodedHtml = decodeHtmlEntities(html);

    if (!/<html[^>]+lang="en"/i.test(html)) errors.push(`${route}: missing lang="en"`);
    if (!/<main\b/i.test(html)) errors.push(`${route}: missing <main> landmark`);
    if (!/<header\b/i.test(html)) errors.push(`${route}: missing <header> landmark`);
    if (!/<footer\b/i.test(html)) errors.push(`${route}: missing <footer> landmark`);

    // Exact title count & uniqueness
    const titleMatches = [...html.matchAll(/<title>([^<]+)<\/title>/gi)];
    if (titleMatches.length !== 1) {
      errors.push(`${route}: expected 1 <title>, found ${titleMatches.length}`);
    } else {
      const title = decodeHtmlEntities(titleMatches[0][1].trim());
      if (!title) errors.push(`${route}: empty <title>`);
      else if (seenTitles.has(title)) {
        errors.push(`${route}: duplicate <title> with ${seenTitles.get(title)} ("${title}")`);
      } else {
        seenTitles.set(title, route);
      }
    }

    // Exact meta description count & uniqueness
    const descMatches = [...html.matchAll(/<meta\s+name="description"\s+content="([^"]*)"/gi)];
    if (descMatches.length !== 1) {
      errors.push(`${route}: expected 1 <meta name="description">, found ${descMatches.length}`);
    } else {
      const desc = decodeHtmlEntities(descMatches[0][1].trim());
      if (!desc) errors.push(`${route}: empty meta description`);
      else if (seenDescs.has(desc)) {
        errors.push(`${route}: duplicate meta description with ${seenDescs.get(desc)}`);
      } else {
        seenDescs.set(desc, route);
      }
    }

    // Canonical URL uniqueness & exact self-referencing value
    const canonicalMatches = [...html.matchAll(/<link\s+rel="canonical"\s+href="([^"]*)"/gi)];
    const expectedCanonical = `${origin}${route}`;
    if (canonicalMatches.length !== 1) {
      errors.push(`${route}: expected 1 canonical link, found ${canonicalMatches.length}`);
    } else if (canonicalMatches[0][1] !== expectedCanonical) {
      errors.push(`${route}: canonical "${canonicalMatches[0][1]}" !== expected "${expectedCanonical}"`);
    }

    // Robots tag
    const robotsMatches = [...html.matchAll(/<meta\s+name="robots"\s+content="([^"]*)"/gi)];
    if (robotsMatches.length !== 1 || robotsMatches[0][1] !== 'index, follow') {
      errors.push(`${route}: expected single <meta name="robots" content="index, follow">`);
    }

    // og:url check
    const ogUrlMatches = [...html.matchAll(/<meta\s+property="og:url"\s+content="([^"]*)"/gi)];
    if (ogUrlMatches.length !== 1 || ogUrlMatches[0][1] !== expectedCanonical) {
      errors.push(`${route}: expected single og:url="${expectedCanonical}"`);
    }

    // Single H1 check
    const h1Matches = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
    if (h1Matches.length !== 1) {
      errors.push(`${route}: expected exactly 1 <h1>, found ${h1Matches.length}`);
    } else {
      const h1Text = decodeHtmlEntities(h1Matches[0][1].replace(/<[^>]+>/g, '').trim());
      if (!h1Text) errors.push(`${route}: empty <h1>`);
      else if (seenH1s.has(h1Text)) errors.push(`${route}: duplicate <h1> "${h1Text}"`);
      else seenH1s.set(h1Text, route);
    }

    // No placeholders, localhost, or ad scripts
    if (/localhost|127\.0\.0\.1|example\.com|yourdomain\.com|MY_APP_URL/i.test(html)) {
      errors.push(`${route}: placeholder or localhost URL leaked into rendered HTML`);
    }
    if (/adsbygoogle|ca-pub-|pagead2\.googlesyndication/i.test(html)) {
      errors.push(`${route}: unauthorized AdSense script or slot found`);
    }

    // JSON-LD strict validation
    const ldMatches = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
    if (ldMatches.length !== 1) {
      errors.push(`${route}: expected exactly 1 JSON-LD script, found ${ldMatches.length}`);
    } else {
      try {
        const parsed = JSON.parse(ldMatches[0][1]);
        if (parsed['@context'] !== 'https://schema.org') {
          errors.push(`${route}: JSON-LD missing https://schema.org @context`);
        }
        const urls = collectJsonUrls(parsed);
        for (const u of urls) {
          if (!u.startsWith(origin)) {
            errors.push(`${route}: JSON-LD URL "${u}" does not start with "${origin}"`);
          }
        }
      } catch {
        errors.push(`${route}: invalid JSON-LD JSON`);
      }
    }

    // OG image must exist as real 1200x630 PNG
    const ogMatches = [...html.matchAll(/<meta\s+property="og:image"\s+content="([^"]+)"/gi)];
    if (ogMatches.length !== 1) {
      errors.push(`${route}: expected 1 og:image, found ${ogMatches.length}`);
    } else {
      const ogUrl = ogMatches[0][1];
      if (!ogUrl.startsWith(`${origin}/og/`) || !ogUrl.endsWith('.png')) {
        errors.push(`${route}: og:image "${ogUrl}" must be an absolute .png under ${origin}/og/`);
      } else {
        const ogDisk = path.join(DIST_DIR, ogUrl.slice(origin.length + 1));
        if (!fs.existsSync(ogDisk)) {
          errors.push(`${route}: og:image missing on disk (${ogDisk})`);
        } else {
          const info = readPngDimensions(ogDisk);
          if (!info.valid || info.width !== 1200 || info.height !== 630 || info.bytes < 3000) {
            errors.push(
              `${route}: og:image ${ogDisk} invalid PNG (valid=${info.valid}, ${info.width}x${info.height}, ${info.bytes} bytes)`
            );
          }
        }
      }
    }

    // Check internal links resolve to real routes
    const hrefMatches = [...html.matchAll(/<a\b[^>]*href="(\/[^"#?]*)(?:[#?][^"]*)?"/gi)];
    for (const m of hrefMatches) {
      const target = m[1];
      if (target.startsWith('/assets/') || target.startsWith('/og/')) continue;
      const norm = target === '/' ? '/' : target.endsWith('/') ? target : `${target}/`;
      if (!expectedSet.has(norm)) {
        errors.push(`${route}: internal link points to non-existent route "${target}"`);
      }
    }

    // Tool pages must pre-render worked-example values and FAQs
    const matchedTool = tools.find((t) => t.path === route);
    if (matchedTool) {
      for (const out of matchedTool.workedExample.outputs) {
        if (!decodedHtml.includes(out.value)) {
          errors.push(`${route}: pre-rendered HTML missing worked-example output "${out.value}"`);
        }
      }
      for (const faq of matchedTool.faqs) {
        if (!decodedHtml.includes(faq.question)) {
          errors.push(`${route}: pre-rendered HTML missing FAQ question "${faq.question}"`);
        }
      }
    }
  }

  // 4. Verify 0 orphan tools, 0 orphan guides, 0 orphan trust pages
  const homeHtml = fs.readFileSync(routeToFile('/'), 'utf8');
  const toolsHtml = fs.readFileSync(routeToFile('/tools/'), 'utf8');
  const guidesHtml = fs.readFileSync(routeToFile('/guides/'), 'utf8');

  for (const t of tools) {
    if (!homeHtml.includes(`href="${t.path}"`)) {
      errors.push(`Orphan check: ${t.path} is not linked from /`);
    }
    if (!toolsHtml.includes(`href="${t.path}"`)) {
      errors.push(`Orphan check: ${t.path} is not linked from /tools/`);
    }
  }
  for (const g of GUIDE_ARTICLES) {
    if (!guidesHtml.includes(`href="${g.path}"`)) {
      errors.push(`Orphan check: guide ${g.path} is not linked from /guides/`);
    }
  }
  for (const tp of Object.keys(TRUST_LEGAL_PAGES)) {
    if (!homeHtml.includes(`href="${tp}"`)) {
      errors.push(`Orphan check: trust page ${tp} is not linked in Footer on /`);
    }
  }

  // 5. Verify 404.html: noindex, ZERO canonical, ZERO og:url, ZERO JSON-LD
  const path404 = path.join(DIST_DIR, '404.html');
  if (!fs.existsSync(path404)) {
    errors.push('Missing dist/404.html');
  } else {
    const h404 = fs.readFileSync(path404, 'utf8');
    if (!/content="noindex, follow"/i.test(h404)) errors.push('dist/404.html must include robots noindex, follow');
    if (/rel="canonical"/i.test(h404)) errors.push('dist/404.html must NOT have a canonical tag');
    if (/property="og:url"/i.test(h404)) errors.push('dist/404.html must NOT have an og:url tag');
    if (/application\/ld\+json/i.test(h404)) errors.push('dist/404.html must NOT include JSON-LD');
  }

  // 6. Verify sitemap.xml strictly
  const sitemapPath = path.join(DIST_DIR, 'sitemap.xml');
  if (!fs.existsSync(sitemapPath)) {
    errors.push('Missing dist/sitemap.xml');
  } else {
    const sm = fs.readFileSync(sitemapPath, 'utf8');
    if (!sm.startsWith('<?xml version="1.0" encoding="UTF-8"?>') || !sm.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')) {
      errors.push('sitemap.xml has invalid XML header or <urlset> namespace');
    }
    if (/<priority>|<changefreq>/i.test(sm)) {
      errors.push('sitemap.xml must omit <priority> and <changefreq>');
    }
    const urlBlocks = [...sm.matchAll(/<url>([\s\S]*?)<\/url>/g)];
    const seenLocs = new Set<string>();
    const today = new Date().toISOString().slice(0, 10);

    for (const block of urlBlocks) {
      const locMatch = block[1].match(/<loc>([^<]+)<\/loc>/);
      if (!locMatch) {
        errors.push('sitemap.xml contains <url> block without <loc>');
        continue;
      }
      const loc = locMatch[1].trim();
      if (!loc.startsWith(`${origin}/`) || !loc.endsWith('/')) {
        errors.push(`sitemap.xml invalid <loc>: "${loc}"`);
      }
      if (loc.includes('?') || loc.includes('#') || loc.includes('404')) {
        errors.push(`sitemap.xml excluded URL leaked into <loc>: "${loc}"`);
      }
      if (seenLocs.has(loc)) {
        errors.push(`sitemap.xml duplicate <loc>: "${loc}"`);
      }
      seenLocs.add(loc);

      const routePart = loc.slice(origin.length);
      if (!expectedSet.has(routePart)) {
        errors.push(`sitemap.xml contains unexpected route "${routePart}"`);
      }

      const lastmodMatch = block[1].match(/<lastmod>([^<]+)<\/lastmod>/);
      if (lastmodMatch) {
        const guide = getGuideByPath(routePart);
        if (!guide || guide.updatedAt !== lastmodMatch[1].trim()) {
          errors.push(`sitemap.xml <lastmod> on ${routePart} (${lastmodMatch[1]}) is not an authentic guide date`);
        }
        if (lastmodMatch[1].trim() === today && !guide) {
          errors.push(`sitemap.xml contains blanket today build date on ${routePart}`);
        }
      }
    }

    if (seenLocs.size !== expectedRoutes.length) {
      errors.push(`sitemap.xml URL count (${seenLocs.size}) !== expected (${expectedRoutes.length})`);
    }
    for (const r of expectedRoutes) {
      if (!seenLocs.has(`${origin}${r}`)) {
        errors.push(`sitemap.xml missing canonical route ${origin}${r}`);
      }
    }
  }

  // 7. Verify clean robots.txt
  const robotsPath = path.join(DIST_DIR, 'robots.txt');
  if (!fs.existsSync(robotsPath)) {
    errors.push('Missing dist/robots.txt');
  } else {
    const robots = fs.readFileSync(robotsPath, 'utf8');
    const expectedRobots = `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`;
    if (robots !== expectedRobots) {
      errors.push(`robots.txt mismatch.\nExpected:\n${expectedRobots}\nGot:\n${robots}`);
    }
  }

  if (errors.length > 0) {
    console.error(`SEO Audit failed with ${errors.length} error(s):`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  console.log(
    `SEO Audit PASSED: ${expectedRoutes.length} canonical routes (${Object.keys(STATIC_PAGES).length} core static, ${GUIDE_ARTICLES.length} guides, ${Object.keys(TRUST_LEGAL_PAGES).length} trust/policy, ${tools.length} tools), 404.html, 1200x630 OG PNGs, JSON-LD, sitemap.xml, and robots.txt verified for ${origin}.`
  );
}

runAudit();
