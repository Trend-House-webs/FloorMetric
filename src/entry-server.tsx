import React from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';
import { getGuideByPath, getTrustPageByPath } from './lib/editorialRegistry';
import { getToolByPath, normalizePath } from './lib/registry';
import { RouteRenderer } from './lib/routeChunks';
import { AboutPage, GuidesPage, HomePage, NotFoundPage, ToolsIndexPage } from './pages/SitePages';
import { GuideDetailPage, TrustPolicyPage } from './pages/EditorialPages';
import { FlooringLayoutPlannerTool, FlooringWasteOptimizerTool } from './tools/PlankTools';
import {
  FlooringCalculatorTool,
  FlooringCostTool,
  HardwoodCalculatorTool,
  LaminateCalculatorTool,
  MultiRoomPlannerTool,
  VinylCalculatorTool,
} from './tools/FlooringOrderTools';
import {
  BacksplashCalculatorTool,
  GroutCalculatorTool,
  TileAdhesiveTool,
  TileCalculatorTool,
  TileCostTool,
} from './tools/TileCalcTools';
import {
  HerringbonePlannerTool,
  HexagonPlannerTool,
  SubwayPlannerTool,
  TileLayoutPlannerTool,
  TilePatternGeneratorTool,
} from './tools/TileGeometryTools';
import {
  CarpetCalculatorTool,
  CarpetRollTool,
  FloorLevelingTool,
  SheetVinylPlannerTool,
  SkirtingBoardTool,
  StairCarpetTool,
} from './tools/CarpetFinishingTools';

function resolveServerRenderer(routePath: string): RouteRenderer {
  const norm = normalizePath(routePath);
  if (norm === '/') return (onNavigate) => <HomePage onNavigate={onNavigate} />;
  if (norm === '/tools/') return (onNavigate) => <ToolsIndexPage onNavigate={onNavigate} />;
  if (norm === '/guides/') return (onNavigate) => <GuidesPage onNavigate={onNavigate} />;
  if (norm === '/about/') return (onNavigate) => <AboutPage onNavigate={onNavigate} />;

  const guide = getGuideByPath(norm);
  if (guide) return (onNavigate) => <GuideDetailPage guide={guide} onNavigate={onNavigate} />;

  const trust = getTrustPageByPath(norm);
  if (trust) return (onNavigate) => <TrustPolicyPage meta={trust} onNavigate={onNavigate} />;

  const tool = getToolByPath(norm);
  if (tool && tool.status === 'released') {
    switch (tool.slug) {
      case 'flooring-layout-planner':
        return (onNavigate) => <FlooringLayoutPlannerTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'flooring-calculator':
        return (onNavigate) => <FlooringCalculatorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'tile-calculator':
        return (onNavigate) => <TileCalculatorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'grout-calculator':
        return (onNavigate) => <GroutCalculatorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'tile-layout-planner':
        return (onNavigate) => <TileLayoutPlannerTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'carpet-calculator':
        return (onNavigate) => <CarpetCalculatorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'stair-carpet-calculator':
        return (onNavigate) => <StairCarpetTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'backsplash-calculator':
        return (onNavigate) => <BacksplashCalculatorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'tile-adhesive-calculator':
        return (onNavigate) => <TileAdhesiveTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'herringbone-tile-planner':
        return (onNavigate) => <HerringbonePlannerTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'hexagon-tile-planner':
        return (onNavigate) => <HexagonPlannerTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'subway-tile-planner':
        return (onNavigate) => <SubwayPlannerTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'laminate-flooring-calculator':
        return (onNavigate) => <LaminateCalculatorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'vinyl-flooring-calculator':
        return (onNavigate) => <VinylCalculatorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'hardwood-flooring-calculator':
        return (onNavigate) => <HardwoodCalculatorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'flooring-cost-calculator':
        return (onNavigate) => <FlooringCostTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'tile-cost-calculator':
        return (onNavigate) => <TileCostTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'floor-leveling-calculator':
        return (onNavigate) => <FloorLevelingTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'skirting-board-calculator':
        return (onNavigate) => <SkirtingBoardTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'carpet-roll-calculator':
        return (onNavigate) => <CarpetRollTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'flooring-waste-optimizer':
        return (onNavigate) => <FlooringWasteOptimizerTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'sheet-vinyl-planner':
        return (onNavigate) => <SheetVinylPlannerTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'tile-pattern-generator':
        return (onNavigate) => <TilePatternGeneratorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
      case 'multi-room-flooring-planner':
        return (onNavigate) => <MultiRoomPlannerTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    }
  }
  return (onNavigate) => <NotFoundPage onNavigate={onNavigate} />;
}

export function renderRouteHtml(routePath: string): string {
  const initialRenderer = resolveServerRenderer(routePath);
  return renderToString(React.createElement(App, { initialPath: routePath, initialRenderer }));
}
