import { DEFAULT_PRODUCTION_ORIGIN, getRouteSeoMeta } from './siteConfig';

function upsertMeta(attrName: 'name' | 'property', attrVal: string, content: string): void {
  let el = document.head.querySelector(`meta[${attrName}="${attrVal}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrVal);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMeta(attrName: 'name' | 'property', attrVal: string): void {
  const el = document.head.querySelector(`meta[${attrName}="${attrVal}"]`);
  if (el) el.remove();
}

export function syncDocumentHead(pathname: string, origin: string = DEFAULT_PRODUCTION_ORIGIN): void {
  if (typeof document === 'undefined') return;
  const meta = getRouteSeoMeta(pathname, origin);

  document.title = meta.title;
  upsertMeta('name', 'description', meta.description);
  upsertMeta('name', 'robots', meta.robots);

  // Canonical link (never set on 404; strip query/hash always)
  const existingCanonicals = document.head.querySelectorAll('link[rel="canonical"]');
  if (meta.is404 || !meta.canonicalUrl) {
    existingCanonicals.forEach((n) => n.remove());
  } else {
    let link = existingCanonicals[0] as HTMLLinkElement | undefined;
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    for (let i = 1; i < existingCanonicals.length; i++) {
      existingCanonicals[i].remove();
    }
    link.setAttribute('href', meta.canonicalUrl);
  }

  // Open Graph & Twitter
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:type', meta.ogType);
  upsertMeta('property', 'og:site_name', 'FloorMetric');
  if (meta.is404 || !meta.canonicalUrl) {
    removeMeta('property', 'og:url');
  } else {
    upsertMeta('property', 'og:url', meta.canonicalUrl);
  }
  upsertMeta('property', 'og:image', meta.ogImageUrl);
  upsertMeta('property', 'og:image:width', '1200');
  upsertMeta('property', 'og:image:height', '630');

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', meta.title);
  upsertMeta('name', 'twitter:description', meta.description);
  upsertMeta('name', 'twitter:image', meta.ogImageUrl);

  // Article dates if applicable
  if (meta.publishedTime) {
    upsertMeta('property', 'article:published_time', meta.publishedTime);
  } else {
    removeMeta('property', 'article:published_time');
  }
  if (meta.modifiedTime) {
    upsertMeta('property', 'article:modified_time', meta.modifiedTime);
  } else {
    removeMeta('property', 'article:modified_time');
  }

  // Sync structured data without creating duplicate scripts
  const existingScripts = document.head.querySelectorAll('script[type="application/ld+json"]');
  if (!meta.jsonLd) {
    existingScripts.forEach((s) => s.remove());
  } else {
    let ld = document.getElementById('fm-jsonld') as HTMLScriptElement | null;
    if (!ld) {
      ld = existingScripts[0] as HTMLScriptElement | null;
    }
    if (!ld) {
      ld = document.createElement('script');
      ld.type = 'application/ld+json';
      ld.id = 'fm-jsonld';
      document.head.appendChild(ld);
    }
    existingScripts.forEach((s) => {
      if (s !== ld) s.remove();
    });
    ld.textContent = JSON.stringify(meta.jsonLd);
  }
}
