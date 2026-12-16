import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Eye,
  Home,
  Ruler,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { GUIDE_ARTICLES } from '../lib/editorialRegistry';
import {
  ALL_TOOLS,
  CLUSTER_META,
  getReleasedTools,
  getReleasedToolsByCluster,
} from '../lib/registry';
import { ToolCluster, ToolDefinition } from '../lib/types';
import {
  GuideDiagramSvg,
  HeroLRoomDiagramSvg,
  TaskThumbnailSvg,
  WorkedBoxExampleSvg,
} from '../components/HomeIllustrations';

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

const TOOL_SYNONYMS: Record<string, string> = {
  'flooring-layout-planner': 'lvp plank laminate hardwood direction stagger L-shape cuts',
  'flooring-calculator': 'boxes cartons square footage sq ft waste lvp laminate engineered',
  'tile-calculator': 'ceramic porcelain mosaic stone boxes square feet wall floor',
  'grout-calculator': 'bags kg lb joint width depth epoxy cementitious',
  'tile-layout-planner': 'center grid edge cut sliver symmetry bathroom shower',
  'carpet-calculator': 'broadloom roll seams pile drops bedroom',
  'stair-carpet-calculator': 'runner treads risers bullnose landing steps',
  'backsplash-calculator': 'kitchen wall subway mosaic window cutout outlets',
  'tile-adhesive-calculator': 'thinset mortar mastic trowel notch bags',
  'herringbone-tile-planner': '45 degree angle parquet chevron diagonal border cuts',
  'hexagon-tile-planner': 'honeycomb hex flat top point top',
  'subway-tile-planner': 'running bond brick 1/2 1/3 offset wall',
  'laminate-flooring-calculator': 'underlayment foam vapor barrier packs',
  'vinyl-flooring-calculator': 'lvp vinyl plank vs sheet vinyl comparison',
  'hardwood-flooring-calculator': 'mixed width boards solid oak maple bundles',
  'flooring-cost-calculator': 'labor material removal prep delivery tax quote',
  'tile-cost-calculator': 'tiler labor membrane trim grout adhesive budget',
  'floor-leveling-calculator': 'self leveling compound screed depth liters bags primer',
  'skirting-board-calculator': 'baseboard trim molding miter kerf doors',
  'carpet-roll-calculator': 'remaining roll diameter core thickness length',
  'flooring-waste-optimizer': 'offcuts remnants reuse bin packing cuts',
  'sheet-vinyl-planner': 'linoleum seam repeat roll cuts drop',
  'tile-pattern-generator': 'checkerboard color repeat grid motif',
  'multi-room-flooring-planner': 'house whole home sku batch dye lot pooling boxes',
};

const HOME_DIRECTORY_CATEGORIES: {
  id: string;
  label: string;
  slugs: string[];
}[] = [
  {
    id: 'flooring-layouts',
    label: 'Flooring layouts',
    slugs: ['flooring-layout-planner', 'flooring-waste-optimizer'],
  },
  {
    id: 'flooring-orders',
    label: 'Flooring orders & costs',
    slugs: [
      'flooring-calculator',
      'laminate-flooring-calculator',
      'vinyl-flooring-calculator',
      'hardwood-flooring-calculator',
      'flooring-cost-calculator',
      'multi-room-flooring-planner',
    ],
  },
  {
    id: 'tile-grout',
    label: 'Tile & grout',
    slugs: [
      'tile-calculator',
      'tile-layout-planner',
      'grout-calculator',
      'tile-adhesive-calculator',
      'backsplash-calculator',
      'herringbone-tile-planner',
      'hexagon-tile-planner',
      'subway-tile-planner',
      'tile-cost-calculator',
      'tile-pattern-generator',
    ],
  },
  {
    id: 'carpet-rolls',
    label: 'Carpet & sheet rolls',
    slugs: [
      'carpet-calculator',
      'stair-carpet-calculator',
      'carpet-roll-calculator',
      'sheet-vinyl-planner',
    ],
  },
  {
    id: 'subfloor-trim',
    label: 'Subfloor & trim',
    slugs: ['floor-leveling-calculator', 'skirting-board-calculator'],
  },
];

const FEATURED_TASKS: { slug: string; subtitle: string }[] = [
  { slug: 'flooring-layout-planner', subtitle: 'Compare plank directions' },
  { slug: 'flooring-calculator', subtitle: 'Count boxes and coverage' },
  { slug: 'tile-calculator', subtitle: 'Estimate tiles and boxes' },
  { slug: 'tile-layout-planner', subtitle: 'Check edge cuts' },
  { slug: 'grout-calculator', subtitle: 'Estimate bags by joint size' },
  { slug: 'carpet-calculator', subtitle: 'Plan roll lengths & seams' },
];

const HOME_FAQS = [
  {
    q: 'How much waste allowance should I add when ordering flooring or tile?',
    a: 'Add 7% to 10% for straight plank or square tile layouts in rectangular rooms, 10% to 12% for closets or L-shaped spaces, and 15% to 20% for 45-degree diagonal or herringbone installations. Always apply waste before rounding up to whole cartons.',
  },
  {
    q: 'Can I switch between feet/inches and metric mid-calculation?',
    a: 'Yes. Every FloorMetric calculator converts existing room, plank, tile, and joint measurements in place using exact SI standards (1 inch = 25.4 mm, 1 foot = 304.8 mm) without resetting your layout.',
  },
  {
    q: 'Should I pool leftover boxes across multiple rooms?',
    a: 'Only pool square footage across rooms that use the exact same product SKU and factory dye lot. Leftover half-cartons from a bedroom can often finish an adjoining hallway, while mismatched batches risk visible shade differences.',
  },
  {
    q: 'How do I avoid thin edge slivers when planning tile layouts?',
    a: 'Compare wall-start, centered-tile, and centered-grout baselines inside the Tile Layout Planner before mixing adhesive. Shifting the layout axis by half a tile width typically replaces narrow border slivers with wide, balanced cuts on both walls.',
  },
  {
    q: 'Are my room measurements or saved projects uploaded anywhere?',
    a: 'No. Every calculation, SVG preview, PDF report, and CSV cut list is generated locally inside your browser. Using Save on device stores inputs strictly in your browser localStorage.',
  },
];

export const HomePage: React.FC<PageProps> = ({ onNavigate }) => {
  const handleLink = makeLinkHandler(onNavigate);
  const [searchQuery, setSearchQuery] = useState('');
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({
    'flooring-layouts': true,
    'flooring-orders': false,
    'tile-grout': false,
    'carpet-rolls': false,
    'subfloor-trim': false,
  });

  const releasedTools = useMemo(() => getReleasedTools(), []);
  const toolBySlug = useMemo(() => {
    const map = new Map<string, ToolDefinition>();
    for (const t of ALL_TOOLS) map.set(t.slug, t);
    return map;
  }, []);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchingTools = useMemo(() => {
    if (!normalizedQuery) return [];
    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    return releasedTools.filter((tool) => {
      const haystack = `${tool.shortName} ${tool.categoryLabel} ${tool.intro} ${TOOL_SYNONYMS[tool.slug] || ''}`.toLowerCase();
      return tokens.every((tk) => haystack.includes(tk));
    });
  }, [normalizedQuery, releasedTools]);

  const filteredDirectory = useMemo(() => {
    const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
    return HOME_DIRECTORY_CATEGORIES.map((cat) => {
      const catTools = cat.slugs
        .map((s) => toolBySlug.get(s))
        .filter((t): t is ToolDefinition => Boolean(t && t.status === 'released'))
        .filter((tool) => {
          if (tokens.length === 0) return true;
          const haystack = `${cat.label} ${tool.shortName} ${tool.categoryLabel} ${tool.intro} ${TOOL_SYNONYMS[tool.slug] || ''}`.toLowerCase();
          return tokens.every((tk) => haystack.includes(tk));
        });
      return { ...cat, tools: catTools };
    }).filter((cat) => cat.tools.length > 0);
  }, [normalizedQuery, toolBySlug]);

  const allExpanded = HOME_DIRECTORY_CATEGORIES.every((c) => openCategories[c.id]);

  const toggleAllCategories = () => {
    const nextState = !allExpanded;
    const updated: Record<string, boolean> = {};
    for (const c of HOME_DIRECTORY_CATEGORIES) updated[c.id] = nextState;
    setOpenCategories(updated);
  };

  return (
    <main id="main-content" className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-8 sm:space-y-10">
      {/* 1. Hero Section */}
      <section className="grid grid-cols-1 min-[900px]:grid-cols-[1.05fr_0.95fr] gap-6 lg:gap-8 items-center">
        <div className="min-w-0 space-y-4">
          <h1 className="text-[30px] sm:text-[38px] lg:text-[42px] font-bold text-[#101828] leading-[1.14] tracking-tight text-balance">
            Flooring, Tile &amp; Carpet Calculators
          </h1>
          <p className="text-[16px] sm:text-[17px] text-[#475467] leading-relaxed max-w-xl">
            Estimate materials, compare costs, and plan cuts before you order.
          </p>

          {/* Search + Primary CTA */}
          <div className="space-y-3 pt-1">
            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Search 24 calculators and planners"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search 24 tools, e.g. tile, grout, LVP..."
                  className="w-full h-11 pl-10 pr-10 rounded-[8px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[15px] text-[#101828] placeholder:text-[#667085] focus:outline-none focus:ring-2 focus:ring-[#087B72]/25 focus:border-[#087B72]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear tool search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-md inline-flex items-center justify-center text-[#667085] hover:text-[#101828] hover:bg-[#F5F7F9] cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <a
                href="/flooring-layout-planner/"
                onClick={(e) => handleLink(e, '/flooring-layout-planner/')}
                className="h-11 px-5 rounded-[8px] bg-[#087B72] hover:bg-[#06635C] text-white font-semibold text-[15px] inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
              >
                <span>Open Flooring Layout Planner</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
            </div>

            {normalizedQuery && (
              <div className="bg-white border border-[#DCE3E8] rounded-[8px] p-3 space-y-2 shadow-sm">
                <div className="flex items-center justify-between text-[12px] font-semibold text-[#475467]">
                  <span>
                    {matchingTools.length} {matchingTools.length === 1 ? 'match' : 'matches'} for &ldquo;{searchQuery.trim()}&rdquo;
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-[#087B72] hover:underline cursor-pointer"
                  >
                    Clear search
                  </button>
                </div>
                {matchingTools.length === 0 ? (
                  <p className="text-[13px] text-[#475467]">
                    No calculators matched that term. Try searching &ldquo;tile&rdquo;, &ldquo;grout&rdquo;, &ldquo;vinyl&rdquo;, &ldquo;carpet&rdquo;, or &ldquo;boxes&rdquo;.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#F0F4F8] max-h-56 overflow-y-auto">
                    {matchingTools.slice(0, 6).map((tool) => (
                      <li key={tool.slug}>
                        <a
                          href={tool.path}
                          onClick={(e) => handleLink(e, tool.path)}
                          className="py-2 flex items-center justify-between gap-2 text-[14px] text-[#101828] hover:text-[#087B72]"
                        >
                          <span className="font-medium">{tool.shortName}</span>
                          <span className="text-[12px] text-[#475467] shrink-0">{tool.categoryLabel} →</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] font-semibold text-[#087B72]">
              <a href="#all-tools" className="inline-flex items-center gap-1 py-1 hover:underline">
                <span>Browse all {releasedTools.length} tools ↓</span>
              </a>
              <a
                href="/tools/"
                onClick={(e) => handleLink(e, '/tools/')}
                className="inline-flex items-center gap-1 py-1 text-[#344054] hover:text-[#087B72] hover:underline"
              >
                <span>Open full directory</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* Desktop Visual Hero Diagram */}
        <div className="hidden min-[900px]:block bg-white border border-[#DCE3E8] rounded-[12px] p-2.5 shadow-[0_1px_3px_rgba(16,24,40,0.05)]">
          <HeroLRoomDiagramSvg />
        </div>
      </section>

      {/* 2. Start with a task (6 featured cards) */}
      <section aria-labelledby="start-task-heading" className="space-y-3.5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="start-task-heading" className="text-[22px] sm:text-[24px] font-bold text-[#101828]">
            Start with a task
          </h2>
          <a
            href="/tools/"
            onClick={(e) => handleLink(e, '/tools/')}
            className="text-[14px] font-semibold text-[#087B72] hover:underline whitespace-nowrap"
          >
            All {releasedTools.length} tools →
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {FEATURED_TASKS.map((item) => {
            const tool = toolBySlug.get(item.slug);
            if (!tool) return null;
            return (
              <a
                key={tool.slug}
                href={tool.path}
                onClick={(e) => handleLink(e, tool.path)}
                className="group bg-white border border-[#DCE3E8] rounded-[10px] p-3.5 sm:p-4 hover:border-[#087B72] transition-colors flex items-center gap-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.03)] min-h-[76px]"
              >
                <div className="w-[88px] h-[58px] sm:w-[104px] sm:h-[68px] shrink-0 rounded-[6px] overflow-hidden border border-[#E6ECF1] bg-[#FAFBFD]">
                  <TaskThumbnailSvg slug={tool.slug} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-[16px] sm:text-[17px] font-semibold text-[#101828] group-hover:text-[#087B72] leading-snug">
                    {tool.shortName}
                  </h3>
                  <p className="text-[13px] sm:text-[14px] text-[#475467] mt-0.5 leading-snug">
                    {item.subtitle}
                  </p>
                </div>
                <ChevronRight
                  className="w-4 h-4 text-[#087B72] shrink-0 group-hover:translate-x-0.5 transition-transform"
                  aria-hidden="true"
                />
              </a>
            );
          })}
        </div>
      </section>

      {/* 3. All 24 flooring calculators and planners */}
      <section id="all-tools" aria-labelledby="all-tools-heading" className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="all-tools-heading" className="text-[22px] sm:text-[24px] font-bold text-[#101828]">
            All {releasedTools.length} flooring calculators and planners
          </h2>
          {!normalizedQuery && (
            <button
              type="button"
              onClick={toggleAllCategories}
              className="min-h-[44px] px-3 rounded-[8px] text-[13px] font-semibold text-[#087B72] hover:bg-[#E6F4F3] cursor-pointer"
            >
              {allExpanded ? 'Collapse all categories' : 'Expand all categories'}
            </button>
          )}
        </div>

        {filteredDirectory.length === 0 ? (
          <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-6 text-center text-[#475467]">
            No calculators matched &ldquo;{searchQuery.trim()}&rdquo;.{' '}
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-[#087B72] font-semibold hover:underline cursor-pointer"
            >
              Reset search
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredDirectory.map((cat) => {
              const isOpen = normalizedQuery ? true : Boolean(openCategories[cat.id]);
              return (
                <details
                  key={cat.id}
                  open={isOpen}
                  onToggle={(e) => {
                    if (normalizedQuery) return;
                    const nextOpen = (e.currentTarget as HTMLDetailsElement).open;
                    setOpenCategories((prev) => ({ ...prev, [cat.id]: nextOpen }));
                  }}
                  className="fm-faq bg-white border border-[#DCE3E8] rounded-[10px] overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.03)]"
                >
                  <summary className="px-4 sm:px-5 py-3.5 min-h-[52px] cursor-pointer flex items-center justify-between gap-3 hover:bg-[#FAFBFD] select-none">
                    <span className="text-[16px] sm:text-[17px] font-semibold text-[#101828]">
                      {cat.label}{' '}
                      <span className="font-normal text-[#475467]">({cat.tools.length})</span>
                    </span>
                    <ChevronDown
                      className="fm-chevron w-4 h-4 text-[#475467] shrink-0 transition-transform"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="border-t border-[#DCE3E8] px-4 sm:px-5 py-3">
                    <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {cat.tools.map((tool) => (
                        <li key={tool.slug}>
                          <a
                            href={tool.path}
                            onClick={(e) => handleLink(e, tool.path)}
                            className="group flex items-start justify-between gap-2.5 rounded-[8px] border border-[#E6ECF1] bg-[#FAFBFD] hover:border-[#087B72] hover:bg-white p-3 transition-colors min-h-[56px]"
                          >
                            <div className="min-w-0">
                              <div className="text-[14px] font-semibold text-[#101828] group-hover:text-[#087B72]">
                                {tool.shortName}
                              </div>
                              <p className="text-[12px] text-[#475467] leading-snug mt-0.5 line-clamp-2">
                                {tool.intro}
                              </p>
                            </div>
                            <ChevronRight
                              className="w-4 h-4 text-[#667085] group-hover:text-[#087B72] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </details>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Worked Example Section */}
      <section
        aria-labelledby="home-worked-heading"
        className="bg-white border border-[#DCE3E8] rounded-[12px] p-5 sm:p-7 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
      >
        <div className="grid grid-cols-1 min-[850px]:grid-cols-[1.15fr_0.85fr] gap-6 items-center">
          <div className="space-y-3 min-w-0">
            <div className="text-[12px] font-semibold uppercase tracking-wider text-[#087B72]">
              Worked example
            </div>
            <h2 id="home-worked-heading" className="text-[22px] sm:text-[26px] font-bold text-[#101828] leading-snug">
              How many flooring boxes do I need for a 12 × 10 ft room?
            </h2>
            <dl className="space-y-1.5 text-[15px] text-[#344054]">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <dt className="font-semibold text-[#101828]">Net area:</dt>
                <dd className="tabular-nums">12 ft × 10 ft = 120 sq ft</dd>
              </div>
              <div className="flex flex-wrap items-baseline gap-x-2">
                <dt className="font-semibold text-[#101828]">With 10% waste:</dt>
                <dd className="tabular-nums">120 sq ft + 10% = 132 sq ft target coverage</dd>
              </div>
              <div className="flex flex-wrap items-baseline gap-x-2">
                <dt className="font-semibold text-[#101828]">Order total:</dt>
                <dd className="tabular-nums">
                  132 sq ft ÷ 22 sq ft per box ={' '}
                  <span className="font-bold text-[#087B72]">6 boxes</span>
                </dd>
              </div>
            </dl>
            <div className="pt-2">
              <a
                href="/flooring-calculator/?l=12&w=10&cov=22&waste=10"
                onClick={(e) => handleLink(e, '/flooring-calculator/?l=12&w=10&cov=22&waste=10')}
                className="min-h-[44px] px-4 py-2 rounded-[8px] border border-[#087B72] text-[#087B72] hover:bg-[#E6F4F3] font-semibold text-[14px] inline-flex items-center gap-2 transition-colors"
              >
                <span>Open 12 × 10 ft example in Flooring Calculator</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="flex justify-center min-w-0">
            <WorkedBoxExampleSvg />
          </div>
        </div>
      </section>

      {/* 5. Guides Section */}
      <section aria-labelledby="home-guides-heading" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="home-guides-heading" className="text-[22px] sm:text-[24px] font-bold text-[#101828]">
            Flooring measurement and installation guides
          </h2>
          <a
            href="/guides/"
            onClick={(e) => handleLink(e, '/guides/')}
            className="text-[14px] font-semibold text-[#087B72] hover:underline whitespace-nowrap"
          >
            All {GUIDE_ARTICLES.length} guides →
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {GUIDE_ARTICLES.slice(0, 3).map((guide) => (
            <a
              key={guide.slug}
              href={guide.path}
              onClick={(e) => handleLink(e, guide.path)}
              className="group bg-white border border-[#DCE3E8] rounded-[10px] p-4 hover:border-[#087B72] transition-colors flex flex-col justify-between shadow-[0_1px_2px_rgba(16,24,40,0.03)]"
            >
              <div className="space-y-3">
                <div className="rounded-[8px] overflow-hidden border border-[#E6ECF1]">
                  <GuideDiagramSvg type={guide.diagramType} />
                </div>
                <div>
                  <div className="text-[12px] font-semibold text-[#087B72] mb-1">
                    {guide.category} · {guide.readTime}
                  </div>
                  <h3 className="text-[17px] font-semibold text-[#101828] group-hover:text-[#087B72] leading-snug">
                    {guide.title}
                  </h3>
                  <p className="text-[14px] text-[#475467] mt-1 leading-relaxed">
                    {guide.summary}
                  </p>
                </div>
              </div>
              <div className="mt-4 pt-2.5 border-t border-[#F0F4F8] flex items-center justify-between text-[13px] font-semibold text-[#087B72]">
                <span>Read guide</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* 6. Trust Section: How FloorMetric works */}
      <section aria-labelledby="trust-heading" className="space-y-4">
        <h2 id="trust-heading" className="text-[22px] sm:text-[24px] font-bold text-[#101828]">
          How FloorMetric works
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 space-y-2">
            <Ruler className="w-5 h-5 text-[#087B72]" aria-hidden="true" />
            <h3 className="text-[17px] font-semibold text-[#101828]">
              Switch between measurement units
            </h3>
            <p className="text-[14px] text-[#475467] leading-relaxed">
              Toggle between ft / in and Metric at any point. Room, tile, and plank inputs convert in place using exact 25.4 mm/in constants and support fractional entries like 12 1/2.
            </p>
          </div>
          <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 space-y-2">
            <Eye className="w-5 h-5 text-[#087B72]" aria-hidden="true" />
            <h3 className="text-[17px] font-semibold text-[#101828]">
              Understand every estimate
            </h3>
            <p className="text-[14px] text-[#475467] leading-relaxed">
              Inspect worked numerical examples, exact formulas, edge-cut alerts, and scale SVG diagrams before ordering cartons or cutting stock.
            </p>
          </div>
          <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 space-y-2">
            <ShieldCheck className="w-5 h-5 text-[#087B72]" aria-hidden="true" />
            <h3 className="text-[17px] font-semibold text-[#101828]">
              Plan privately in your browser
            </h3>
            <p className="text-[14px] text-[#475467] leading-relaxed">
              Calculations run client-side on your device with no account required. Download printable PDFs, SVGs, or CSV cut lists directly from your browser.
            </p>
          </div>
        </div>
      </section>

      {/* 7. Frequently Asked Questions */}
      <section aria-labelledby="home-faq-heading" className="bg-white border border-[#DCE3E8] rounded-[12px] p-5 sm:p-7 space-y-4">
        <h2 id="home-faq-heading" className="text-[22px] sm:text-[24px] font-bold text-[#101828]">
          Frequently asked questions
        </h2>
        <div className="space-y-2.5">
          {HOME_FAQS.map((faq, idx) => (
            <details
              key={idx}
              open={idx === 0}
              className="fm-faq border border-[#DCE3E8] rounded-[8px] bg-white overflow-hidden"
            >
              <summary className="px-4 py-3.5 text-[15px] font-semibold text-[#101828] cursor-pointer flex items-center justify-between gap-3 hover:bg-[#FAFBFD] min-h-[48px]">
                <span>{faq.q}</span>
                <ChevronDown className="fm-chevron w-4 h-4 text-[#475467] shrink-0 transition-transform" aria-hidden="true" />
              </summary>
              <div className="px-4 pb-4 pt-1 text-[14px] text-[#344054] leading-relaxed border-t border-[#F0F4F8]">
                {faq.a}
              </div>
            </details>
          ))}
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
          t.categoryLabel.toLowerCase().includes(q) ||
          (TOOL_SYNONYMS[t.slug] || '').toLowerCase().includes(q)
      );
      if (list.length > 0) out.push({ cluster: c, tools: list });
    }
    return out;
  }, [query, selectedCluster]);

  return (
    <main id="main-content" className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-[#475467]">
        <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#087B72] inline-flex items-center gap-1" aria-label="Home">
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
            className="w-full h-11 pl-9 pr-3 rounded-[8px] border border-[#DCE3E8] text-[16px] sm:text-[14px] text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#087B72]/25 focus:border-[#087B72]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by category">
          <button
            type="button"
            onClick={() => setSelectedCluster('all')}
            aria-pressed={selectedCluster === 'all'}
            className={`min-h-[44px] px-3.5 rounded-[8px] text-[13px] font-medium border cursor-pointer ${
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
              className={`min-h-[44px] px-3.5 rounded-[8px] text-[13px] font-medium border cursor-pointer ${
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
            No calculators matched &ldquo;{query}&rdquo;.{' '}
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

  return (
    <main id="main-content" className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-[#475467]">
        <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#087B72] inline-flex items-center gap-1" aria-label="Home">
          <Home className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="sr-only">Home</span>
        </a>
        <span aria-hidden="true">/</span>
        <span className="text-[#101828] font-medium" aria-current="page">Guides</span>
      </nav>

      <div>
        <h1 className="text-[28px] min-[850px]:text-[34px] font-bold text-[#101828] leading-[1.2] mb-1.5">
          Measurement &amp; Estimating Guides
        </h1>
        <p className="text-[16px] text-[#475467] max-w-3xl">
          Worked measuring rules, waste benchmarks, edge-cut checks, and multi-room pooling workflows behind FloorMetric calculators.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {GUIDE_ARTICLES.map((g) => (
          <article key={g.slug} className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(16,24,40,0.03)]">
            <div className="space-y-3">
              <div className="rounded-[8px] overflow-hidden border border-[#E6ECF1]">
                <GuideDiagramSvg type={g.diagramType} />
              </div>
              <div>
                <div className="text-[12px] font-semibold text-[#087B72] mb-1">
                  {g.category} · {g.readTime}
                </div>
                <h2 className="text-[19px] font-bold text-[#101828] mb-1.5">
                  <a href={g.path} onClick={(e) => handleLink(e, g.path)} className="hover:text-[#087B72]">
                    {g.title}
                  </a>
                </h2>
                <p className="text-[14px] text-[#475467] leading-relaxed">{g.summary}</p>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[#F0F4F8] space-y-2">
              <a
                href={g.path}
                onClick={(e) => handleLink(e, g.path)}
                className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#087B72] hover:underline"
              >
                <span>Read full guide</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {g.relatedTools.slice(0, 2).map((lnk) => (
                  <a
                    key={lnk.slug}
                    href={`/${lnk.slug}/`}
                    onClick={(e) => handleLink(e, `/${lnk.slug}/`)}
                    className="inline-flex items-center px-2.5 py-1 rounded-[6px] border border-[#DCE3E8] text-[12px] font-medium text-[#344054] hover:border-[#087B72] hover:text-[#087B72]"
                  >
                    {lnk.label}
                  </a>
                ))}
              </div>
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
    <main id="main-content" className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-[#475467]">
        <a href="/" onClick={(e) => handleLink(e, '/')} className="hover:text-[#087B72] inline-flex items-center gap-1" aria-label="Home">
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
          <h2 className="text-[19px] font-bold text-[#101828]">Exact math &amp; unit conversions</h2>
          <p className="text-[14px] text-[#344054] leading-relaxed">
            Calculations use exact SI metric bases internally (1 inch = 25.4 mm, 1 foot = 304.8 mm, 1 sq ft = 0.09290304 m²). Decimal-safe ceiling helpers ensure exact boundaries like 120 ÷ 20 = 6.00 never round up falsely due to floating-point representation drift.
          </p>
          <p className="text-[14px] text-[#344054] leading-relaxed">
            Switching between ft / in and Metric converts existing numbers in place rather than reinterpreting meters as feet or inches as millimeters.
          </p>
        </section>

        <section className="bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-6 space-y-2.5">
          <h2 className="text-[19px] font-bold text-[#101828]">Scale diagrams &amp; client-side exports</h2>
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
          <h2 className="text-[19px] font-bold text-[#101828]">Planning scope &amp; documentation</h2>
          <p className="text-[14px] text-[#344054] leading-relaxed">
            FloorMetric estimates help you compare options and prepare shopping lists. Always confirm carton coverage, batch/dye-lot availability, trowel notch ratings, primer requirements, and minimum cut rules against the manufacturer datasheet before cutting or ordering.
          </p>
          <div className="pt-2 flex flex-wrap gap-4 text-[14px] font-semibold text-[#087B72]">
            <a href="/calculation-methodology/" onClick={(e) => handleLink(e, '/calculation-methodology/')} className="hover:underline">
              Calculation methodology →
            </a>
            <a href="/editorial-policy/" onClick={(e) => handleLink(e, '/editorial-policy/')} className="hover:underline">
              Editorial policy →
            </a>
            <a href="/tools/" onClick={(e) => handleLink(e, '/tools/')} className="hover:underline">
              All {getReleasedTools().length} tools →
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
    <main id="main-content" className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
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
