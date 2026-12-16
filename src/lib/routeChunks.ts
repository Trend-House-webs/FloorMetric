import React from 'react';
import { getGuideByPath, getTrustPageByPath } from './editorialRegistry';
import { getToolByPath, normalizePath } from './registry';

export type RouteRenderer = (onNavigate: (path: string) => void) => React.ReactNode;

const loadedRenderers = new Map<string, RouteRenderer>();

export function getCachedRouteRenderer(pathname: string): RouteRenderer | undefined {
  return loadedRenderers.get(normalizePath(pathname));
}

export async function loadRouteRenderer(pathname: string): Promise<RouteRenderer> {
  const norm = normalizePath(pathname);
  const cached = loadedRenderers.get(norm);
  if (cached) return cached;

  let renderer: RouteRenderer;

  if (norm === '/') {
    const mod = await import('../pages/SitePages');
    renderer = (onNavigate) => React.createElement(mod.HomePage, { onNavigate });
  } else if (norm === '/tools/') {
    const mod = await import('../pages/SitePages');
    renderer = (onNavigate) => React.createElement(mod.ToolsIndexPage, { onNavigate });
  } else if (norm === '/guides/') {
    const mod = await import('../pages/SitePages');
    renderer = (onNavigate) => React.createElement(mod.GuidesPage, { onNavigate });
  } else if (norm === '/about/') {
    const mod = await import('../pages/SitePages');
    renderer = (onNavigate) => React.createElement(mod.AboutPage, { onNavigate });
  } else {
    const guide = getGuideByPath(norm);
    const trust = getTrustPageByPath(norm);
    const tool = getToolByPath(norm);

    if (guide) {
      const mod = await import('../pages/EditorialPages');
      renderer = (onNavigate) => React.createElement(mod.GuideDetailPage, { guide, onNavigate });
    } else if (trust) {
      const mod = await import('../pages/EditorialPages');
      renderer = (onNavigate) => React.createElement(mod.TrustPolicyPage, { meta: trust, onNavigate });
    } else if (tool && tool.status === 'released') {
      switch (tool.slug) {
        case 'flooring-layout-planner': {
          const mod = await import('../tools/PlankTools');
          renderer = (onNavigate) =>
            React.createElement(mod.FlooringLayoutPlannerTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'flooring-waste-optimizer': {
          const mod = await import('../tools/PlankTools');
          renderer = (onNavigate) =>
            React.createElement(mod.FlooringWasteOptimizerTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'flooring-calculator': {
          const mod = await import('../tools/FlooringOrderTools');
          renderer = (onNavigate) =>
            React.createElement(mod.FlooringCalculatorTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'laminate-flooring-calculator': {
          const mod = await import('../tools/FlooringOrderTools');
          renderer = (onNavigate) =>
            React.createElement(mod.LaminateCalculatorTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'vinyl-flooring-calculator': {
          const mod = await import('../tools/FlooringOrderTools');
          renderer = (onNavigate) =>
            React.createElement(mod.VinylCalculatorTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'hardwood-flooring-calculator': {
          const mod = await import('../tools/FlooringOrderTools');
          renderer = (onNavigate) =>
            React.createElement(mod.HardwoodCalculatorTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'flooring-cost-calculator': {
          const mod = await import('../tools/FlooringOrderTools');
          renderer = (onNavigate) =>
            React.createElement(mod.FlooringCostTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'multi-room-flooring-planner': {
          const mod = await import('../tools/FlooringOrderTools');
          renderer = (onNavigate) =>
            React.createElement(mod.MultiRoomPlannerTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'tile-calculator': {
          const mod = await import('../tools/TileCalcTools');
          renderer = (onNavigate) =>
            React.createElement(mod.TileCalculatorTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'grout-calculator': {
          const mod = await import('../tools/TileCalcTools');
          renderer = (onNavigate) =>
            React.createElement(mod.GroutCalculatorTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'backsplash-calculator': {
          const mod = await import('../tools/TileCalcTools');
          renderer = (onNavigate) =>
            React.createElement(mod.BacksplashCalculatorTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'tile-adhesive-calculator': {
          const mod = await import('../tools/TileCalcTools');
          renderer = (onNavigate) =>
            React.createElement(mod.TileAdhesiveTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'tile-cost-calculator': {
          const mod = await import('../tools/TileCalcTools');
          renderer = (onNavigate) =>
            React.createElement(mod.TileCostTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'tile-layout-planner': {
          const mod = await import('../tools/TileGeometryTools');
          renderer = (onNavigate) =>
            React.createElement(mod.TileLayoutPlannerTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'herringbone-tile-planner': {
          const mod = await import('../tools/TileGeometryTools');
          renderer = (onNavigate) =>
            React.createElement(mod.HerringbonePlannerTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'hexagon-tile-planner': {
          const mod = await import('../tools/TileGeometryTools');
          renderer = (onNavigate) =>
            React.createElement(mod.HexagonPlannerTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'subway-tile-planner': {
          const mod = await import('../tools/TileGeometryTools');
          renderer = (onNavigate) =>
            React.createElement(mod.SubwayPlannerTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'tile-pattern-generator': {
          const mod = await import('../tools/TileGeometryTools');
          renderer = (onNavigate) =>
            React.createElement(mod.TilePatternGeneratorTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'carpet-calculator': {
          const mod = await import('../tools/CarpetFinishingTools');
          renderer = (onNavigate) =>
            React.createElement(mod.CarpetCalculatorTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'stair-carpet-calculator': {
          const mod = await import('../tools/CarpetFinishingTools');
          renderer = (onNavigate) =>
            React.createElement(mod.StairCarpetTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'floor-leveling-calculator': {
          const mod = await import('../tools/CarpetFinishingTools');
          renderer = (onNavigate) =>
            React.createElement(mod.FloorLevelingTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'skirting-board-calculator': {
          const mod = await import('../tools/CarpetFinishingTools');
          renderer = (onNavigate) =>
            React.createElement(mod.SkirtingBoardTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'carpet-roll-calculator': {
          const mod = await import('../tools/CarpetFinishingTools');
          renderer = (onNavigate) =>
            React.createElement(mod.CarpetRollTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        case 'sheet-vinyl-planner': {
          const mod = await import('../tools/CarpetFinishingTools');
          renderer = (onNavigate) =>
            React.createElement(mod.SheetVinylPlannerTool, { key: tool.slug, tool, onNavigate });
          break;
        }
        default: {
          const mod = await import('../pages/SitePages');
          renderer = (onNavigate) => React.createElement(mod.NotFoundPage, { onNavigate });
        }
      }
    } else {
      const mod = await import('../pages/SitePages');
      renderer = (onNavigate) => React.createElement(mod.NotFoundPage, { onNavigate });
    }
  }

  loadedRenderers.set(norm, renderer);
  return renderer;
}
