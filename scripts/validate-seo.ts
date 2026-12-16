import fs from 'fs';
import path from 'path';
import { STATIC_PAGES, getReleasedTools } from '../src/lib/registry';
import { validatePublicSiteUrl } from './siteUrl';

const DIST_DIR = path.resolve(process.cwd(), 'dist');

function routeToFile(routePath: string): string {
  if (routePath === '/') return path.join(DIST_DIR, 'index.html');
  const clean = routePath.replace(/^\/+|\/+$/g, '');
  return path.join(DIST_DIR, clean, 'index.html');
}

function runAudit() {
  const strictOrigin = process.argv.includes('--strict');
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!fs.existsSync(DIST_DIR)) {
    console.error('dist/ folder missing. Run npm run build first.');
    process.exit(1);
  }

  // 1. Check PUBLIC_SITE_URL configuration
  const siteCheck = validatePublicSiteUrl(process.env.PUBLIC_SITE_URL);
  if (siteCheck.configured && !siteCheck.valid) {
    errors.push(`PUBLIC_SITE_URL invalid: ${siteCheck.reason}`);
  } else if (!siteCheck.configured) {
    if (strictOrigin) {
      errors.push('Production strict validation failed: PUBLIC_SITE_URL is required and must be a valid HTTPS origin.');
    } else {
      warnings.push('PUBLIC_SITE_URL not set; canonical/absolute sitemap URLs omitted for local build.');
    }
  }

  const tools = getReleasedTools();
  const expectedRoutes = ['/', '/tools/', '/guides/', '/about/', ...tools.map((t) => t.path)];
  const expectedSet = new Set(expectedRoutes);

  const seenTitles = new Map<string, string>();
  const seenDescs = new Map<string, string>();
  const seenH1s = new Map<string, string>();

  // 2. Audit every canonical route's static HTML
  for (const route of expectedRoutes) {
    const htmlFile = routeToFile(route);
    if (!fs.existsSync(htmlFile)) {
      errors.push(`Missing static HTML document for ${route}: ${htmlFile}`);
      continue;
    }

    const html = fs.readFileSync(htmlFile, 'utf8');

    // Language & basic document checks
    if (!/<html[^>]+lang="en"/i.test(html)) errors.push(`${route}: missing lang="en"`);
    if (!/<main\b/i.test(html)) errors.push(`${route}: missing <main> landmark`);
    if (!/<header\b/i.test(html)) errors.push(`${route}: missing <header> landmark`);
    if (!/<footer\b/i.test(html)) errors.push(`${route}: missing <footer> landmark`);

    // Title uniqueness
    const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
    const title = titleMatch?.[1]?.trim() || '';
    if (!title) {
      errors.push(`${route}: missing or empty <title>`);
    } else if (seenTitles.has(title)) {
      errors.push(`${route}: duplicate <title> with ${seenTitles.get(title)} ("${title}")`);
    } else {
      seenTitles.set(title, route);
    }

    // Meta description uniqueness
    const descMatch = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i);
    const desc = descMatch?.[1]?.trim() || '';
    if (!desc) {
      errors.push(`${route}: missing <meta name="description">`);
    } else if (seenDescs.has(desc)) {
      errors.push(`${route}: duplicate meta description with ${seenDescs.get(desc)}`);
    } else {
      seenDescs.set(desc, route);
    }

    // Single H1 check
    const h1Matches = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
    if (h1Matches.length !== 1) {
      errors.push(`${route}: expected exactly 1 <h1>, found ${h1Matches.length}`);
    } else {
      const h1Text = h1Matches[0][1].replace(/<[^>]+>/g, '').trim();
      if (!h1Text) errors.push(`${route}: empty <h1>`);
      else if (seenH1s.has(h1Text)) errors.push(`${route}: duplicate <h1> "${h1Text}"`);
      else seenH1s.set(h1Text, route);
    }

    // Check no localhost or placeholder domains leaked into HTML
    if (/localhost|127\.0\.0\.1|example\.com|yourdomain\.com/i.test(html)) {
      errors.push(`${route}: placeholder or localhost URL leaked into rendered HTML`);
    }

    // Parse JSON-LD
    const ldMatches = [...html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
    if (ldMatches.length === 0) {
      errors.push(`${route}: missing JSON-LD structured data`);
    } else {
      for (const m of ldMatches) {
        try {
          JSON.parse(m[1]);
        } catch {
          errors.push(`${route}: invalid JSON-LD block`);
        }
      }
    }

    // Verify OG image exists
    const ogMatch = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i);
    if (!ogMatch) {
      errors.push(`${route}: missing og:image`);
    } else {
      const ogHref = ogMatch[1].replace(/^https?:\/\/[^/]+/, '');
      const ogDisk = path.join(DIST_DIR, ogHref.replace(/^\//, ''));
      if (!fs.existsSync(ogDisk)) {
        errors.push(`${route}: og:image missing on disk (${ogDisk})`);
      }
    }

    // Check internal links resolve to real routes
    const hrefMatches = [...html.matchAll(/<a\b[^>]*href="(\/[^"#?]*)(?:[#?][^"]*)?"/gi)];
    for (const m of hrefMatches) {
      const target = m[1];
      const norm = target === '/' ? '/' : target.endsWith('/') ? target : `${target}/`;
      if (!expectedSet.has(norm) && !target.startsWith('/assets/')) {
        errors.push(`${route}: internal link points to non-existent route "${target}"`);
      }
    }

    // For tool pages, verify JS-disabled worked example & FAQ presence
    const matchedTool = tools.find((t) => t.path === route);
    if (matchedTool) {
      for (const out of matchedTool.workedExample.outputs) {
        if (!html.includes(out.value)) {
          errors.push(`${route}: pre-rendered HTML missing worked-example output "${out.value}"`);
        }
      }
      for (const faq of matchedTool.faqs) {
        if (!html.includes(faq.question)) {
          errors.push(`${route}: pre-rendered HTML missing FAQ question "${faq.question}"`);
        }
      }
    }
  }

  // 3. Verify 0 orphan tools (all 24 linked from both / and /tools/)
  const homeHtml = fs.readFileSync(routeToFile('/'), 'utf8');
  const toolsHtml = fs.readFileSync(routeToFile('/tools/'), 'utf8');
  for (const t of tools) {
    if (!homeHtml.includes(`href="${t.path}"`)) {
      errors.push(`Orphan check: ${t.path} is not linked from /`);
    }
    if (!toolsHtml.includes(`href="${t.path}"`)) {
      errors.push(`Orphan check: ${t.path} is not linked from /tools/`);
    }
  }

  // 4. Verify 404.html exists & has noindex
  const path404 = path.join(DIST_DIR, '404.html');
  if (!fs.existsSync(path404)) {
    errors.push('Missing dist/404.html');
  } else {
    const h404 = fs.readFileSync(path404, 'utf8');
    if (!/noindex/i.test(h404)) errors.push('dist/404.html must include robots noindex meta tag');
  }

  // 5. Verify sitemap.xml & robots.txt
  const sitemapPath = path.join(DIST_DIR, 'sitemap.xml');
  if (!fs.existsSync(sitemapPath)) {
    errors.push('Missing dist/sitemap.xml');
  } else {
    const sm = fs.readFileSync(sitemapPath, 'utf8');
    if (sm.includes('404.html')) errors.push('sitemap.xml must not include 404.html');
    for (const r of expectedRoutes) {
      if (!sm.includes(`${r}</loc>`)) {
        errors.push(`sitemap.xml missing canonical route ${r}`);
      }
    }
    if (strictOrigin && siteCheck.valid && !sm.includes(`<loc>${siteCheck.origin}/</loc>`)) {
      errors.push(`sitemap.xml URLs must start with ${siteCheck.origin}`);
    }
  }

  if (!fs.existsSync(path.join(DIST_DIR, 'robots.txt'))) {
    errors.push('Missing dist/robots.txt');
  }

  // Summary output
  for (const w of warnings) console.warn(`WARN: ${w}`);
  if (errors.length > 0) {
    console.error(`SEO Audit failed with ${errors.length} error(s):`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  console.log(
    `SEO Audit PASSED: ${expectedRoutes.length} canonical HTML routes, ${tools.length} tool pages, 404.html, OG SVGs, sitemap.xml, and robots.txt verified.`
  );
  console.log(`Static routes checked: ${Object.keys(STATIC_PAGES).join(', ')} + ${tools.length} calculators.`);
}

runAudit();
