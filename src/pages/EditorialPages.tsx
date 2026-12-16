import React from 'react';
import { ChevronRight, Home } from 'lucide-react';
import { GuideArticle, TrustPageMeta } from '../lib/editorialRegistry';
import { getToolBySlug } from '../lib/registry';
import { GuideDiagramSvg } from '../components/HomeIllustrations';

interface EditorialProps {
  onNavigate?: (path: string) => void;
}

function makeLinkHandler(onNavigate?: (path: string) => void) {
  return (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (onNavigate && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      onNavigate(path);
    }
  };
}

export const GuideDetailPage: React.FC<EditorialProps & { guide: GuideArticle }> = ({ guide, onNavigate }) => {
  const handleLink = makeLinkHandler(onNavigate);

  return (
    <main id="main-content" className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 text-[13px] text-[#475467]">
        <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#087B72] inline-flex items-center gap-1" aria-label="Home">
          <Home className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="sr-only">Home</span>
        </a>
        <span aria-hidden="true">/</span>
        <a href="/guides/" onClick={(e) => handleLink(e, '/guides/')} className="hover:text-[#087B72]">
          Guides
        </a>
        <span aria-hidden="true">/</span>
        <span className="text-[#101828] font-medium" aria-current="page">
          {guide.title}
        </span>
      </nav>

      <div className="grid grid-cols-1 min-[850px]:grid-cols-[72fr_28fr] gap-6 items-start">
        <article className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-7 space-y-6">
          <header className="space-y-2 border-b border-[#DCE3E8] pb-5">
            <div className="text-[12px] font-semibold uppercase tracking-wide text-[#087B72]">
              {guide.category} · {guide.readTime}
            </div>
            <h1 className="text-[28px] sm:text-[34px] font-bold text-[#101828] leading-[1.2] tracking-tight">
              {guide.title}
            </h1>
            <p className="text-[16px] text-[#475467] leading-relaxed">{guide.summary}</p>
            <div className="text-[12px] text-[#475467] pt-1">
              Published {guide.publishedAt} · Reviewed {guide.updatedAt}
            </div>
          </header>

          <div className="bg-[#FAFBFD] border border-[#DCE3E8] rounded-[8px] p-4 flex justify-center">
            <div className="w-full max-w-[360px]">
              <GuideDiagramSvg type={guide.diagramType} />
            </div>
          </div>

          <div className="space-y-6">
            {guide.sections.map((sec, idx) => (
              <section key={idx} className="space-y-3">
                <h2 className="text-[20px] font-bold text-[#101828]">{sec.heading}</h2>
                {sec.paragraphs.map((p, pi) => (
                  <p key={pi} className="text-[15px] text-[#344054] leading-relaxed">
                    {p}
                  </p>
                ))}
                {sec.table && (
                  <div
                    className="overflow-x-auto border border-[#DCE3E8] rounded-[8px]"
                    tabIndex={0}
                    role="region"
                    aria-label={sec.heading}
                  >
                    <table className="w-full text-left text-[13px] border-collapse">
                      <thead className="bg-[#F8FAFC] border-b border-[#DCE3E8] text-[#475467]">
                        <tr>
                          {sec.table.headers.map((h, hi) => (
                            <th key={hi} scope="col" className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#DCE3E8]">
                        {sec.table.rows.map((row, ri) => (
                          <tr key={ri}>
                            {row.map((cell, ci) => (
                              <td key={ci} className="px-3.5 py-2.5 text-[#101828] tabular-nums">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {sec.callout && (
                  <div className="bg-[#E6F4F3] border border-[#9ED2C6] rounded-[8px] px-4 py-3 text-[14px] text-[#06635C]">
                    {sec.callout}
                  </div>
                )}
              </section>
            ))}
          </div>
        </article>

        <aside className="space-y-4">
          <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 space-y-3">
            <h2 className="text-[16px] font-semibold text-[#101828] pb-2 border-b border-[#DCE3E8]">
              Calculators for this guide
            </h2>
            <ul className="space-y-3">
              {guide.relatedTools.map((rel) => {
                const def = getToolBySlug(rel.slug);
                const href = def?.path || `/${rel.slug}/`;
                return (
                  <li key={rel.slug}>
                    <a
                      href={href}
                      onClick={(e) => handleLink(e, href)}
                      className="block group rounded-[8px] border border-[#DCE3E8] p-3 hover:border-[#087B72] hover:bg-[#FAFBFD]"
                    >
                      <div className="flex items-center justify-between gap-2 text-[14px] font-semibold text-[#087B72]">
                        <span>{rel.label}</span>
                        <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </div>
                      <p className="text-[13px] text-[#475467] mt-1">{rel.reason}</p>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 space-y-2">
            <h2 className="text-[16px] font-semibold text-[#101828]">More guides</h2>
            <p className="text-[13px] text-[#475467]">
              Compare waste percentages, multi-room box pooling, and subfloor volume rules.
            </p>
            <a
              href="/guides/"
              onClick={(e) => handleLink(e, '/guides/')}
              className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#087B72] hover:underline pt-1"
            >
              <span>All estimating guides</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </aside>
      </div>
    </main>
  );
};

export const TrustPolicyPage: React.FC<EditorialProps & { meta: TrustPageMeta }> = ({ meta, onNavigate }) => {
  const handleLink = makeLinkHandler(onNavigate);

  const renderSections = () => {
    switch (meta.path) {
      case '/contact/':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-6 space-y-3">
              <h2 className="text-[19px] font-bold text-[#101828]">How to verify or audit a calculation</h2>
              <p className="text-[14px] text-[#344054] leading-relaxed">
                Every FloorMetric calculator publishes its exact formula, assumptions, and a fixed worked example right below the workspace. If an answer looks unexpected, compare your inputs against the worked example and review the exact rounding logic in our methodology page.
              </p>
              <a
                href="/calculation-methodology/"
                onClick={(e) => handleLink(e, '/calculation-methodology/')}
                className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#087B72] hover:underline"
              >
                <span>Read Calculation Methodology</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </section>
            <section className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-6 space-y-3">
              <h2 className="text-[19px] font-bold text-[#101828]">Checklist when reporting an issue</h2>
              <ul className="list-disc pl-5 text-[14px] text-[#344054] space-y-1.5">
                <li>Exact calculator URL and active unit mode (ft / in or Metric)</li>
                <li>All room, plank, tile, joint, and packaging coverage values entered</li>
                <li>Expected outcome vs displayed result or exported CSV/PDF value</li>
                <li>Viewport width or browser details if reporting a layout issue</li>
              </ul>
              <p className="text-[13px] text-[#475467]">
                Note: FloorMetric currently operates as a static browser toolset with no user accounts or submission forms. Direct publisher email and business address details are maintained by the site operator prior to commercial verification.
              </p>
            </section>
          </div>
        );

      case '/privacy-policy/':
        return (
          <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-7 space-y-5 max-w-4xl">
            <section className="space-y-2">
              <h2 className="text-[19px] font-bold text-[#101828]">1. Local browser calculations</h2>
              <p className="text-[14px] text-[#344054] leading-relaxed">
                FloorMetric runs all room dimension, tile grid, grout, carpet, cost, and export calculations locally in your browser. Measurements you type are not uploaded to an application backend or stored on remote FloorMetric databases.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-[19px] font-bold text-[#101828]">2. Optional device-only saving</h2>
              <p className="text-[14px] text-[#344054] leading-relaxed">
                When you press <strong>Save on device</strong>, your active inputs and unit preference are stored strictly inside your browser&apos;s <code>localStorage</code> under a tool-specific key. Pressing <strong>Clear saved</strong> or clearing browser site data removes that record immediately.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-[19px] font-bold text-[#101828]">3. Cookies, analytics, and third-party services</h2>
              <p className="text-[14px] text-[#344054] leading-relaxed">
                This site currently sets zero advertising or behavioral tracking cookies and runs zero third-party analytics trackers. Generated PDF reports, CSV cut lists, and SVG files are constructed on your device. Standard static web hosting infrastructure (Vercel) processes routine HTTP request headers (such as IP address and user agent) strictly to deliver static HTML, CSS, JavaScript, and image assets.
              </p>
            </section>
          </div>
        );

      case '/terms-of-use/':
        return (
          <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-7 space-y-5 max-w-4xl">
            <section className="space-y-2">
              <h2 className="text-[19px] font-bold text-[#101828]">1. Permitted use</h2>
              <p className="text-[14px] text-[#344054] leading-relaxed">
                You may use FloorMetric calculators, SVG layout previews, printable PDF reports, CSV schedules, and written estimating guides for personal renovation planning, architectural estimation, and contractor job bidding.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-[19px] font-bold text-[#101828]">2. User verification responsibility</h2>
              <p className="text-[14px] text-[#344054] leading-relaxed">
                Inputs, manufacturer box coverages, trowel notch depths, dye-lot availability, and site waste margins remain solely your responsibility to verify prior to purchasing materials or cutting stock.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-[19px] font-bold text-[#101828]">3. Service availability &amp; warranty</h2>
              <p className="text-[14px] text-[#344054] leading-relaxed">
                FloorMetric tools are provided &ldquo;as is&rdquo; without warranties of fitness for a particular structural, waterproof, or code-regulated installation. We reserve the right to update formulas, worked examples, and documentation as tools are improved.
              </p>
            </section>
          </div>
        );

      case '/disclaimer/':
        return (
          <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-7 space-y-5 max-w-4xl">
            <section className="space-y-2">
              <h2 className="text-[19px] font-bold text-[#101828]">1. Planning estimates vs site conditions</h2>
              <p className="text-[14px] text-[#344054] leading-relaxed">
                FloorMetric calculations assume clean wall geometry, specified joint widths, and the carton or bag yield numbers you provide. Out-of-square walls, bowed framing, heavy surface texture, and wet-area waterproofing details can increase real material consumption.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-[19px] font-bold text-[#101828]">2. Manufacturer datasheets override general defaults</h2>
              <p className="text-[14px] text-[#344054] leading-relaxed">
                Always confirm expansion gap tolerances, carton square-footage labeling, adhesive trowel notch size, self-leveling depth limits, and grout consumption factors directly against the product manufacturer&apos;s technical datasheet and local building codes.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-[19px] font-bold text-[#101828]">3. Dye-lot &amp; batch continuity</h2>
              <p className="text-[14px] text-[#344054] leading-relaxed">
                Purchase all planks, tiles, or broadloom rolls for contiguous areas from the same dye lot / caliber batch, and keep at least one spare partial box for future board or tile repairs.
              </p>
            </section>
          </div>
        );

      case '/calculation-methodology/':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <section className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-6 space-y-2.5">
              <h2 className="text-[19px] font-bold text-[#101828]">1. Exact SI internal base</h2>
              <p className="text-[14px] text-[#344054] leading-relaxed">
                Every dimension converts to exact metric units internally using 1 in = 25.4 mm, 1 ft = 304.8 mm, and 1 sq ft = 0.09290304 m². Switching between ft / in and Metric converts existing fields cleanly in place.
              </p>
            </section>
            <section className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-6 space-y-2.5">
              <h2 className="text-[19px] font-bold text-[#101828]">2. Decimal-safe carton rounding</h2>
              <p className="text-[14px] text-[#344054] leading-relaxed">
                Whole-package outputs apply an epsilon guard (1e-9) before ceiling so exact multiples such as 132 sq ft ÷ 22 sq ft/box equal 6 boxes instead of falsely rounding up to 7 from IEEE-754 float drift.
              </p>
            </section>
            <section className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-6 space-y-2.5">
              <h2 className="text-[19px] font-bold text-[#101828]">3. Grout, adhesive &amp; subfloor formulas</h2>
              <p className="text-[14px] text-[#344054] leading-relaxed">
                Grout estimates follow standard joint geometry: rate (kg/m²) = F × ((A + B) / (A × B)) × width (mm) × depth (mm). Self-leveling volume uses 1 m² × 1 mm depth = 1 liter of mixed compound.
              </p>
            </section>
            <section className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-6 space-y-2.5">
              <h2 className="text-[19px] font-bold text-[#101828]">4. Geometry &amp; stale-result protection</h2>
              <p className="text-[14px] text-[#344054] leading-relaxed">
                Plank staggers, tile edge slivers, herringbone corners, and window-unioned backsplashes are computed directly on millimeter grids. Editing inputs after a run flags the last valid estimate as out of date until recalculated.
              </p>
            </section>
          </div>
        );

      case '/editorial-policy/':
        return (
          <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-7 space-y-5 max-w-4xl">
            <section className="space-y-2">
              <h2 className="text-[19px] font-bold text-[#101828]">1. Formula-first tool writing</h2>
              <p className="text-[14px] text-[#344054] leading-relaxed">
                Each calculator page documents the underlying equation, worked numerical example, and clear edge-case limitations derived directly from the underlying calculation engine.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-[19px] font-bold text-[#101828]">2. Automated mathematical regression tests</h2>
              <p className="text-[14px] text-[#344054] leading-relaxed">
                Every worked example published on FloorMetric is verified against unit tests covering boundary conditions, zero-value handling, and imperial-to-metric conversion consistency before release.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-[19px] font-bold text-[#101828]">3. Honest revision dates &amp; independence</h2>
              <p className="text-[14px] text-[#344054] leading-relaxed">
                Guide modification dates reflect actual content reviews and updates rather than automated build timestamps. FloorMetric calculators do not accept paid placement or alter material estimates for sponsors.
              </p>
            </section>
          </div>
        );
    }
  };

  return (
    <main id="main-content" className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-[#475467]">
        <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#087B72] inline-flex items-center gap-1" aria-label="Home">
          <Home className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="sr-only">Home</span>
        </a>
        <span aria-hidden="true">/</span>
        <span className="text-[#101828] font-medium" aria-current="page">
          {meta.title}
        </span>
      </nav>

      <div>
        <h1 className="text-[28px] min-[850px]:text-[34px] font-bold text-[#101828] leading-[1.2] mb-1.5">
          {meta.h1}
        </h1>
        <p className="text-[16px] text-[#475467] max-w-3xl">{meta.intro}</p>
      </div>

      {renderSections()}
    </main>
  );
};
