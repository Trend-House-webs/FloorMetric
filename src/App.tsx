/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { STATIC_PAGES, getToolByPath, normalizePath } from './lib/registry';
import { ToolDefinition } from './lib/types';
import { AboutPage, GuidesPage, HomePage, NotFoundPage, ToolsIndexPage } from './pages/SitePages';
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

export interface AppProps {
  initialPath?: string;
}

function renderToolComponent(tool: ToolDefinition, onNavigate: (path: string) => void): React.ReactNode {
  switch (tool.slug) {
    case 'flooring-layout-planner':
      return <FlooringLayoutPlannerTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'flooring-calculator':
      return <FlooringCalculatorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'tile-calculator':
      return <TileCalculatorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'grout-calculator':
      return <GroutCalculatorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'tile-layout-planner':
      return <TileLayoutPlannerTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'carpet-calculator':
      return <CarpetCalculatorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'stair-carpet-calculator':
      return <StairCarpetTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'backsplash-calculator':
      return <BacksplashCalculatorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'tile-adhesive-calculator':
      return <TileAdhesiveTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'herringbone-tile-planner':
      return <HerringbonePlannerTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'hexagon-tile-planner':
      return <HexagonPlannerTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'subway-tile-planner':
      return <SubwayPlannerTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'laminate-flooring-calculator':
      return <LaminateCalculatorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'vinyl-flooring-calculator':
      return <VinylCalculatorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'hardwood-flooring-calculator':
      return <HardwoodCalculatorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'flooring-cost-calculator':
      return <FlooringCostTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'tile-cost-calculator':
      return <TileCostTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'floor-leveling-calculator':
      return <FloorLevelingTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'skirting-board-calculator':
      return <SkirtingBoardTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'carpet-roll-calculator':
      return <CarpetRollTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'flooring-waste-optimizer':
      return <FlooringWasteOptimizerTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'sheet-vinyl-planner':
      return <SheetVinylPlannerTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'tile-pattern-generator':
      return <TilePatternGeneratorTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    case 'multi-room-flooring-planner':
      return <MultiRoomPlannerTool key={tool.slug} tool={tool} onNavigate={onNavigate} />;
    default:
      return <NotFoundPage onNavigate={onNavigate} />;
  }
}

export function getRouteMeta(path: string): { title: string; description: string; is404: boolean } {
  const norm = normalizePath(path);
  if (norm === '/' || norm === '/tools/' || norm === '/guides/' || norm === '/about/') {
    const m = STATIC_PAGES[norm];
    return { title: m.title, description: m.description, is404: false };
  }
  const tool = getToolByPath(norm);
  if (tool && tool.status === 'released') {
    return { title: tool.htmlTitle, description: tool.metaDescription, is404: false };
  }
  return {
    title: 'Page Not Found | FloorMetric',
    description: 'The requested FloorMetric page could not be found.',
    is404: true,
  };
}

export default function App({ initialPath }: AppProps) {
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (initialPath) return normalizePath(initialPath);
    if (typeof window !== 'undefined') return normalizePath(window.location.pathname);
    return '/';
  });

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const meta = getRouteMeta(currentPath);
    document.title = meta.title;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute('content', meta.description);
  }, [currentPath]);

  const navigate = (targetPath: string) => {
    const [pathPart, hashPart] = targetPath.split('#');
    const normalized = normalizePath(pathPart || '/');
    if (typeof window !== 'undefined') {
      const nextUrl = hashPart ? `${normalized}#${hashPart}` : normalized;
      if (window.location.pathname !== normalized || hashPart) {
        window.history.pushState({}, '', nextUrl);
      }
      setCurrentPath(normalized);
      if (hashPart) {
        requestAnimationFrame(() => {
          document.getElementById(hashPart)?.scrollIntoView({ behavior: 'smooth' });
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
  };

  const matchedTool = getToolByPath(currentPath);
  let pageContent: React.ReactNode;
  if (currentPath === '/') {
    pageContent = <HomePage onNavigate={navigate} />;
  } else if (currentPath === '/tools/') {
    pageContent = <ToolsIndexPage onNavigate={navigate} />;
  } else if (currentPath === '/guides/') {
    pageContent = <GuidesPage onNavigate={navigate} />;
  } else if (currentPath === '/about/') {
    pageContent = <AboutPage onNavigate={navigate} />;
  } else if (matchedTool && matchedTool.status === 'released') {
    pageContent = renderToolComponent(matchedTool, navigate);
  } else {
    pageContent = <NotFoundPage onNavigate={navigate} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7F9] text-[#101828]">
      <Header currentPath={currentPath} onNavigate={navigate} />
      <div className="flex-1">{pageContent}</div>
      <Footer onNavigate={navigate} />
    </div>
  );
}
