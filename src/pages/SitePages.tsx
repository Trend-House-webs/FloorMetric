import React, { useMemo, useState } from 'react';
import { ArrowRight, Calculator, ChevronRight, Home, Layers, Ruler, Search } from 'lucide-react';
import {
  ALL_TOOLS,
  CLUSTER_META,
  getReleasedTools,
  getReleasedToolsByCluster,
} from '../lib/registry';
import { ToolCluster } from '../lib/types';

interface PageProps {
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

export const HomePage: React.FC<PageProps> = ({ onNavigate }) => {
  const handleLink = makeLinkHandler(onNavigate);
  const grouped = getReleasedToolsByCluster();
  const clusterOrder = (Object.keys(CLUSTER_META) as ToolCluster[]).sort(
    (a, b) => CLUSTER_META[a].order - CLUSTER_META[b].order
  );

  const primarySlugs = [
    'flooring-layout-planner',
    'flooring-calculator',
    'tile-calculator',
    'tile-layout-planner',
    'carpet-calculator',
    'multi-room-flooring-planner',
  ];
  const featured = primarySlugs
    .map((slug) => ALL_TOOLS.find((t) => t.slug === slug))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <main className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-7">
      {/* Compact practical introduction */}
      <section className="bg-white border border-[#DCE3E8] rounded-[10px] p-6 sm:p-7 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="max-w-3xl">
          <h1 className="text-[28px] min-[850px]:text-[34px] font-bold text-[#101828] leading-[1.2] tracking-tight mb-2.5">
            Flooring, Tile & Carpet Calculators
          </h1>
          <p className="text-[16px] text-[#475467] leading-relaxed mb-5">
            Calculate boxes, tile cuts, grout, adhesive, broadloom carpet drops, and finishing stock with scale-accurate diagrams, live unit switching, and printable schedules.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/flooring-layout-planner/"
              onClick={(e) => handleLink(e, '/flooring-layout-planner/')}
              className="h-11 px-5 rounded-[8px] bg-[#087B72] hover:bg-[#06635C] text-white font-semibold text-[15px] inline-flex items-center gap-2 transition-colors"
            >
              <span>Open Flooring Layout Planner</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <a
              href="/tools/"
              onClick={(e) => handleLink(e, '/tools/')}
              className="h-11 px-5 rounded-[8px] border border-[#DCE3E8] bg-white hover:bg-[#F5F7F9] text-[#101828] font-medium text-[15px] inline-flex items-center gap-2 transition-colors"
            >
              <span>Browse all {getReleasedTools().length} tools</span>
            </a>
          </div>
        </div>
      </section>

      {/* Featured calculators */}
      <section aria-labelledby="featured-heading">
        <div className="flex items-baseline justify-between gap-4 mb-3.5">
          <h2 id="featured-heading" className="text-[22px] sm:text-[24px] font-bold text-[#101828]">
            Most-used planners & estimators
          </h2>
          <a
            href="/tools/"
            onClick={(e) => handleLink(e, '/tools/')}
            className="text-[14px] font-semibold text-[#087B72] hover:underline whitespace-nowrap"
          >
            All {getReleasedTools().length} tools →
          </a>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {featured.map((tool) => (
            <a
              key={tool.slug}
              href={tool.path}
              onClick={(e) => handleLink(e, tool.path)}
              className="group bg-white border border-[#DCE3E8] rounded-[10px] p-5 hover:border-[#087B72] transition-colors flex flex-col justify-between shadow-[0_1px_2px_rgba(16,24,40,0.03)]"
            >
              <div>
                <div className="text-[12px] font-semibold text-[#087B72] mb-1">
                  {tool.categoryLabel}
                </div>
                <h3 className="text-[18px] font-semibold text-[#101828] group-hover:text-[#087B72] mb-1.5">
                  {tool.shortName}
                </h3>
                <p className="text-[14px] text-[#475467] leading-relaxed">{tool.intro}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#F0F4F8] flex items-center justify-between text-[13px] font-semibold text-[#087B72]">
                <span>{tool.actionLabel}</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* Full directory by cluster */}
      <section aria-labelledby="directory-heading" className="space-y-4">
        <h2 id="directory-heading" className="text-[22px] sm:text-[24px] font-bold text-[#101828]">
          All calculators by project stage
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {clusterOrder.map((clusterKey) => {
            const meta = CLUSTER_META[clusterKey];
            const tools = grouped[clusterKey];
            if (!tools.length) return null;
            return (
              <div
                key={clusterKey}
                className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 flex flex-col justify-between"
              >
                <div>
                  <h3 className="text-[18px] font-semibold text-[#101828] mb-1">{meta.label}</h3>
                  <p className="text-[14px] text-[#475467] mb-3.5">{meta.description}</p>
                  <ul className="divide-y divide-[#F0F4F8]">
                    {tools.map((t) => (
                      <li key={t.slug}>
                        <a
                          href={t.path}
                          onClick={(e) => handleLink(e, t.path)}
                          className="py-2.5 flex items-center justify-between gap-3 text-[14px] text-[#101828] hover:text-[#087B72] group"
                        >
                          <div>
                            <div className="font-medium group-hover:text-[#087B72]">{t.shortName}</div>
                            <div className="text-[12px] text-[#475467]">{t.intro}</div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-[#667085] group-hover:text-[#087B72] shrink-0" aria-hidden="true" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Guides & Methodology callouts */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-5">
          <Ruler className="w-5 h-5 text-[#087B72] mb-2.5" aria-hidden="true" />
          <h2 className="text-[17px] font-semibold text-[#101828] mb-1">Exact unit switching</h2>
          <p className="text-[14px] text-[#475467] leading-relaxed">
            Toggle between ft / in and Metric at any point. Dimensions convert cleanly in place and support fractions such as 1/4 or 12 1/2.
          </p>
        </div>
        <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-5">
          <Layers className="w-5 h-5 text-[#087B72] mb-2.5" aria-hidden="true" />
          <h2 className="text-[17px] font-semibold text-[#101828] mb-1">Guides & worked examples</h2>
          <p className="text-[14px] text-[#475467] leading-relaxed mb-2.5">
            Every calculator ships with a worked example, formula transparency, and clear limitations.
          </p>
          <a
            href="/guides/"
            onClick={(e) => handleLink(e, '/guides/')}
            className="text-[14px] font-semibold text-[#087B72] hover:underline"
          >
            Read estimating guides →
          </a>
        </div>
        <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-5">
          <Calculator className="w-5 h-5 text-[#087B72] mb-2.5" aria-hidden="true" />
          <h2 className="text-[17px] font-semibold text-[#101828] mb-1">Browser-only & exportable</h2>
          <p className="text-[14px] text-[#475467] leading-relaxed mb-2.5">
            All math runs locally on your device. Download printable PDF reports, scaled SVG drawings, and CSV cut schedules.
          </p>
          <a
            href="/about/"
            onClick={(e) => handleLink(e, '/about/')}
            className="text-[14px] font-semibold text-[#087B72] hover:underline"
          >
            About FloorMetric →
          </a>
        </div>
      </section>
    </main>
  );
};

export const ToolsIndexPage: React.FC<PageProps> = ({ onNavigate }) => {
  const handleLink = makeLinkHandler(onNavigate);
  const [query, setQuery] = useState('');
  const [selectedCluster, setSelectedCluster] = useState<'all' | ToolCluster>('all');

  const clusterOrder = (Object.keys(CLUSTER_META) as ToolCluster[]).sort(
    (a, b) => CLUSTER_META[a].order - CLUSTER_META[b].order
  );

  const filteredByCluster = useMemo(() => {
    const q = query.trim().toLowerCase();
    const grouped = getReleasedToolsByCluster();
    const out: { cluster: ToolCluster; tools: ReturnType<typeof getReleasedTools> }[] = [];
    for (const c of clusterOrder) {
      if (selectedCluster !== 'all' && selectedCluster !== c) continue;
      const list = grouped[c].filter(
        (t) =>
          !q ||
          t.shortName.toLowerCase().includes(q) ||
          t.intro.toLowerCase().includes(q) ||
          t.categoryLabel.toLowerCase().includes(q)
      );
      if (list.length > 0) out.push({ cluster: c, tools: list });
    }
    return out;
  }, [query, selectedCluster]);

  return (
    <main className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-[#475467]">
        <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#087B72] inline-flex items-center gap-1">
          <Home className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="sr-only">Home</span>
        </a>
        <span aria-hidden="true">/</span>
        <span className="text-[#101828] font-medium" aria-current="page">Tools</span>
      </nav>

      <div>
        <h1 className="text-[28px] min-[850px]:text-[34px] font-bold text-[#101828] leading-[1.2] mb-1.5">
          All FloorMetric Tools
        </h1>
        <p className="text-[16px] text-[#475467] max-w-3xl">
          Every flooring, tile, grout, carpet, and trim calculator organized by trade task.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            aria-label="Filter calculators"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter tools by material or task..."
            className="w-full h-11 pl-9 pr-3 rounded-[8px] border border-[#DCE3E8] text-[14px] text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#087B72]/25 focus:border-[#087B72]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by category">
          <button
            type="button"
            onClick={() => setSelectedCluster('all')}
            aria-pressed={selectedCluster === 'all'}
            className={`h-9 px-3 rounded-[8px] text-[13px] font-medium border cursor-pointer ${
              selectedCluster === 'all'
                ? 'bg-[#087B72] text-white border-[#087B72]'
                : 'bg-white text-[#344054] border-[#DCE3E8] hover:bg-[#F5F7F9]'
            }`}
          >
            All ({getReleasedTools().length})
          </button>
          {clusterOrder.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedCluster(c)}
              aria-pressed={selectedCluster === c}
              className={`h-9 px-3 rounded-[8px] text-[13px] font-medium border cursor-pointer ${
                selectedCluster === c
                  ? 'bg-[#087B72] text-white border-[#087B72]'
                  : 'bg-white text-[#344054] border-[#DCE3E8] hover:bg-[#F5F7F9]'
              }`}
            >
              {CLUSTER_META[c].label}
            </button>
          ))}
        </div>
      </div>

      {/* Clusters */}
      <div className="space-y-6">
        {filteredByCluster.length === 0 ? (
          <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-8 text-center text-[#475467]">
            No calculators matched "{query}".{' '}
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCluster('all');
              }}
              className="text-[#087B72] font-semibold hover:underline cursor-pointer"
            >
              Reset filter
            </button>
          </div>
        ) : (
          filteredByCluster.map(({ cluster, tools }) => (
            <section key={cluster} className="space-y-3">
              <div>
                <h2 className="text-[20px] font-bold text-[#101828]">{CLUSTER_META[cluster].label}</h2>
                <p className="text-[14px] text-[#475467]">{CLUSTER_META[cluster].description}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {tools.map((tool) => (
                  <a
                    key={tool.slug}
                    href={tool.path}
                    onClick={(e) => handleLink(e, tool.path)}
                    className="group bg-white border border-[#DCE3E8] rounded-[10px] p-5 hover:border-[#087B72] transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <h3 className="text-[17px] font-semibold text-[#101828] group-hover:text-[#087B72] mb-1">
                        {tool.shortName}
                      </h3>
                      <p className="text-[14px] text-[#475467] leading-relaxed">{tool.intro}</p>
                    </div>
                    <div className="mt-4 pt-2.5 border-t border-[#F0F4F8] flex items-center justify-between text-[13px] font-semibold text-[#087B72]">
                      <span>{tool.actionLabel}</span>
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </div>
                  </a>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </main>
  );
};

export const GuidesPage: React.FC<PageProps> = ({ onNavigate }) => {
  const handleLink = makeLinkHandler(onNavigate);

  const guides = [
    {
      title: '1. Measuring plank rooms, expansion gaps & carton rounding',
      body: 'Floating laminate and engineered click-lock floors need a consistent perimeter expansion gap (commonly 1/4 in to 3/8 in or 6–10 mm) along walls, pipes, and thresholds. Always round cartons up after adding waste reserve so dye-lot color and milling profile match across the room.',
      links: [
        { label: 'Flooring Layout Planner', path: '/flooring-layout-planner/' },
        { label: 'Flooring Calculator', path: '/flooring-calculator/' },
        { label: 'Multi-Room Flooring Planner', path: '/multi-room-flooring-planner/' },
      ],
    },
    {
      title: '2. Avoiding sliver cuts on tiled walls and floors',
      body: 'Starting a tile grid flush against one edge often shifts the opposite border to a narrow sliver cut that is brittle to snap and draws the eye. Test centering a whole tile or centering a grout joint before snapping lines, and check angled layouts such as herringbone or subway offsets separately.',
      links: [
        { label: 'Tile Layout Planner', path: '/tile-layout-planner/' },
        { label: 'Herringbone Tile Planner', path: '/herringbone-tile-planner/' },
        { label: 'Subway Tile Planner', path: '/subway-tile-planner/' },
        { label: 'Hexagon Tile Planner', path: '/hexagon-tile-planner/' },
      ],
    },
    {
      title: '3. Calculating tile grout, thinset adhesive & leveling compound',
      body: 'Grout usage rises quickly with smaller tiles and wider joints or deeper beveled edges. Adhesive bags depend on trowel notch depth and solid-bed wet-area coverage, whereas self-leveling compound scales directly with mixed volume (1 m² × 1 mm depth = 1 liter).',
      links: [
        { label: 'Grout Calculator', path: '/grout-calculator/' },
        { label: 'Tile Adhesive Calculator', path: '/tile-adhesive-calculator/' },
        { label: 'Floor Leveling Calculator', path: '/floor-leveling-calculator/' },
      ],
    },
    {
      title: '4. Planning broadloom carpet, sheet vinyl seams & stair runners',
      body: 'Sheet rolls and broadloom carpet are billed by linear roll length multiplied by full roll width—even if a room only uses part of the final drop. Keep directional pile drops aligned to avoid shading mismatches across seams, and check staircase tread-and-riser sums independently.',
      links: [
        { label: 'Carpet Calculator', path: '/carpet-calculator/' },
        { label: 'Stair Carpet Calculator', path: '/stair-carpet-calculator/' },
        { label: 'Sheet Vinyl Planner', path: '/sheet-vinyl-planner/' },
        { label: 'Carpet Roll Calculator', path: '/carpet-roll-calculator/' },
      ],
    },
    {
      title: '5. Cutting baseboards cleanly & reusing leftover plank offcuts',
      body: 'Saw blade kerf and inside/outside miter allowances turn exact perimeter sums into under-ordered stock lists. Deduct door widths first, split interrupted walls into separate cuts, and compare whether leftover offcuts actually eliminate whole stock planks.',
      links: [
        { label: 'Skirting Board Calculator', path: '/skirting-board-calculator/' },
        { label: 'Flooring Waste Optimizer', path: '/flooring-waste-optimizer/' },
      ],
    },
  ];

  return (
    <main className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-[#475467]">
        <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#087B72] inline-flex items-center gap-1">
          <Home className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="sr-only">Home</span>
        </a>
        <span aria-hidden="true">/</span>
        <span className="text-[#101828] font-medium" aria-current="page">Guides</span>
      </nav>

      <div>
        <h1 className="text-[28px] min-[850px]:text-[34px] font-bold text-[#101828] leading-[1.2] mb-1.5">
          Measurement & Estimating Guides
        </h1>
        <p className="text-[16px] text-[#475467] max-w-3xl">
          Practical measuring rules behind FloorMetric calculators so your material order matches site conditions.
        </p>
      </div>

      <div className="space-y-4">
        {guides.map((g) => (
          <article key={g.title} className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-6">
            <h2 className="text-[20px] font-bold text-[#101828] mb-2">{g.title}</h2>
            <p className="text-[15px] text-[#344054] leading-relaxed mb-4 max-w-4xl">{g.body}</p>
            <div className="flex flex-wrap gap-2.5">
              {g.links.map((lnk) => (
                <a
                  key={lnk.path}
                  href={lnk.path}
                  onClick={(e) => handleLink(e, lnk.path)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-[#DCE3E8] text-[13px] font-semibold text-[#087B72] hover:border-[#087B72] hover:bg-[#FAFBFD]"
                >
                  <span>{lnk.label}</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              ))}
            </div>
          </article>
        ))}
      </div>
    </main>
  );
};

export const AboutPage: React.FC<PageProps> = ({ onNavigate }) => {
  const handleLink = makeLinkHandler(onNavigate);

  return (
    <main className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-[#475467]">
        <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#087B72] inline-flex items-center gap-1">
          <Home className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="sr-only">Home</span>
        </a>
        <span aria-hidden="true">/</span>
        <span className="text-[#101828] font-medium" aria-current="page">About</span>
      </nav>

      <div>
        <h1 className="text-[28px] min-[850px]:text-[34px] font-bold text-[#101828] leading-[1.2] mb-1.5">
          About FloorMetric
        </h1>
        <p className="text-[16px] text-[#475467] max-w-3xl">
          How FloorMetric computes quantities, converts units, handles exports, and frames planning assumptions.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-6 space-y-2.5">
          <h2 className="text-[19px] font-bold text-[#101828]">Exact math & unit conversions</h2>
          <p className="text-[14px] text-[#344054] leading-relaxed">
            Calculations use exact SI metric bases internally (1 inch = 25.4 mm, 1 foot = 304.8 mm, 1 sq ft = 0.09290304 m²). Decimal-safe ceiling helpers ensure exact boundaries like 120 ÷ 20 = 6.00 never round up falsely due to floating-point representation drift.
          </p>
          <p className="text-[14px] text-[#344054] leading-relaxed">
            Switching between ft / in and Metric converts existing numbers in place rather than reinterpreting meters as feet or inches as millimeters.
          </p>
        </section>

        <section className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-6 space-y-2.5">
          <h2 className="text-[19px] font-bold text-[#101828]">Scale diagrams & client-side exports</h2>
          <p className="text-[14px] text-[#344054] leading-relaxed">
            Layout previews render directly from computed geometry in SVG—showing exact plank rows, sliver edge cuts, rotated herringbone cells, or roll seams. Exported PDF reports, SVGs, and CSV schedules generate locally in your browser without sending project measurements to external servers.
          </p>
        </section>

        <section className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-6 space-y-2.5">
          <h2 className="text-[19px] font-bold text-[#101828]">Stale-result protection</h2>
          <p className="text-[14px] text-[#344054] leading-relaxed">
            When you edit a field after computing a plan, FloorMetric preserves your last valid numbers with a clear warning banner and temporarily disables exports until you press the primary calculate action again.
          </p>
        </section>

        <section className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-6 space-y-2.5">
          <h2 className="text-[19px] font-bold text-[#101828]">Planning scope & manufacturer sheets</h2>
          <p className="text-[14px] text-[#344054] leading-relaxed">
            FloorMetric estimates help you compare options and prepare shopping lists. Always confirm carton coverage, batch/dye-lot availability, trowel notch ratings, primer requirements, and minimum cut rules against the manufacturer datasheet before cutting or ordering.
          </p>
          <div className="pt-2">
            <a href="/tools/" onClick={(e) => handleLink(e, '/tools/')} className="text-[14px] font-semibold text-[#087B72] hover:underline">
              Explore all {getReleasedTools().length} tools →
            </a>
          </div>
        </section>
      </div>
    </main>
  );
};

export const NotFoundPage: React.FC<PageProps> = ({ onNavigate }) => {
  const handleLink = makeLinkHandler(onNavigate);

  return (
    <main className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-8 max-w-xl mx-auto text-center space-y-4">
        <h1 className="text-[28px] font-bold text-[#101828]">Page not found</h1>
        <p className="text-[15px] text-[#475467]">
          That FloorMetric calculator or guide address could not be found. Browse our complete directory or return to the homepage.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <a
            href="/"
            onClick={(e) => handleLink(e, '/')}
            className="h-11 px-5 rounded-[8px] bg-[#087B72] hover:bg-[#06635C] text-white font-semibold text-[14px] inline-flex items-center"
          >
            Back to Home
          </a>
          <a
            href="/tools/"
            onClick={(e) => handleLink(e, '/tools/')}
            className="h-11 px-5 rounded-[8px] border border-[#DCE3E8] bg-white hover:bg-[#F5F7F9] text-[#101828] font-medium text-[14px] inline-flex items-center"
          >
            All {getReleasedTools().length} Tools
          </a>
        </div>
      </div>
    </main>
  );
};
