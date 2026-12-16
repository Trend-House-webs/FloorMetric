import { ToolCluster, ToolDefinition } from './types';
import { TOOLS_PART_A } from './registryDataA';
import { TOOLS_PART_B } from './registryDataB';

export const ALL_TOOLS: ToolDefinition[] = [...TOOLS_PART_A, ...TOOLS_PART_B];

export const CLUSTER_META: Record<
  ToolCluster,
  { label: string; description: string; order: number }
> = {
  'plank-layouts': {
    label: 'Plank Layouts & Optimization',
    description: 'Row-by-row plank mapping, stagger seam checks, and offcut reuse allocation.',
    order: 1,
  },
  'flooring-orders': {
    label: 'Flooring Orders & Budgets',
    description: 'Carton rounding, laminate underlay, vinyl comparison, hardwood widths, multi-room pooling, and total cost.',
    order: 2,
  },
  tiles: {
    label: 'Tile, Grout & Pattern Planners',
    description: 'Tile box counts, grout and adhesive bags, wall/floor edge cuts, herringbone, hexagon, subway, and color motifs.',
    order: 3,
  },
  'carpet-rolls': {
    label: 'Carpet & Sheet Rolls',
    description: 'Broadloom seam planning, stair runners, roll diameter length estimation, and sheet vinyl seams.',
    order: 4,
  },
  finishing: {
    label: 'Subfloor & Finishing',
    description: 'Floor leveling compound depth zones and doorway-aware skirting board cut schedules.',
    order: 5,
  },
};

export function getReleasedTools(): ToolDefinition[] {
  return ALL_TOOLS.filter((t) => t.status === 'released');
}

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return ALL_TOOLS.find((t) => t.slug === slug);
}

export function getToolByPath(pathname: string): ToolDefinition | undefined {
  const normalized = normalizePath(pathname);
  return ALL_TOOLS.find((t) => t.path === normalized);
}

export function getReleasedToolsByCluster(): Record<ToolCluster, ToolDefinition[]> {
  const grouped: Record<ToolCluster, ToolDefinition[]> = {
    'plank-layouts': [],
    'flooring-orders': [],
    tiles: [],
    'carpet-rolls': [],
    finishing: [],
  };
  for (const tool of getReleasedTools()) {
    grouped[tool.cluster].push(tool);
  }
  return grouped;
}

export function normalizePath(pathname: string): string {
  const clean = pathname.split('?')[0].split('#')[0] || '/';
  if (clean === '/' || clean === '/index.html') return '/';
  const withoutIndex = clean.replace(/\/index\.html$/, '/');
  return withoutIndex.endsWith('/') ? withoutIndex : `${withoutIndex}/`;
}

export interface StaticRouteMeta {
  path: string;
  title: string;
  description: string;
  h1: string;
}

export const STATIC_PAGES: Record<'/' | '/tools/' | '/guides/' | '/about/', StaticRouteMeta> = {
  '/': {
    path: '/',
    title: 'FloorMetric — Flooring, Tile & Carpet Calculators and Layout Planners',
    description:
      'Calculate flooring boxes, tile layouts, grout, adhesive, carpet rolls, and finishing materials with scale-correct diagrams and printable cut schedules.',
    h1: 'Flooring, Tile & Carpet Calculators',
  },
  '/tools/': {
    path: '/tools/',
    title: 'All Flooring & Tile Calculators and Planners | FloorMetric',
    description:
      'Browse all 24 FloorMetric calculators and visual planners for plank flooring, tiles, grout, adhesive, carpet rolls, stair runners, and baseboards.',
    h1: 'All FloorMetric Tools',
  },
  '/guides/': {
    path: '/guides/',
    title: 'Measurement & Estimating Guides for Flooring and Tile | FloorMetric',
    description:
      'Practical rules for expansion gaps, carton rounding, grout consumption factors, pattern repeats, and board-by-board cut optimization.',
    h1: 'Measurement & Estimating Guides',
  },
  '/about/': {
    path: '/about/',
    title: 'About FloorMetric — Methodology, Units & Limitations',
    description:
      'Learn how FloorMetric calculates flooring, tile, carpet, and finishing quantities using decimal-safe rounding, scale-correct geometry, and manufacturer data.',
    h1: 'About FloorMetric',
  },
};
