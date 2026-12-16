/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { normalizePath } from './lib/registry';
import { syncDocumentHead } from './lib/headSync';
import { RouteRenderer, getCachedRouteRenderer, loadRouteRenderer } from './lib/routeChunks';

export interface AppProps {
  initialPath?: string;
  initialRenderer?: RouteRenderer;
}

export default function App({ initialPath, initialRenderer }: AppProps) {
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (initialPath) return normalizePath(initialPath);
    if (typeof window !== 'undefined') return normalizePath(window.location.pathname);
    return '/';
  });

  const [activeRenderer, setActiveRenderer] = useState<RouteRenderer | null>(() => {
    if (initialRenderer) return initialRenderer;
    return getCachedRouteRenderer(currentPath) || null;
  });

  useEffect(() => {
    syncDocumentHead(currentPath);
  }, [currentPath]);

  const navigate = useCallback(async (targetPath: string) => {
    const [withoutHash, hashPart] = targetPath.split('#');
    const [pathPart, searchPart] = withoutHash.split('?');
    const normalized = normalizePath(pathPart || '/');

    const renderer = await loadRouteRenderer(normalized);

    if (typeof window !== 'undefined') {
      const searchStr = searchPart ? `?${searchPart}` : '';
      const hashStr = hashPart ? `#${hashPart}` : '';
      const nextUrl = `${normalized}${searchStr}${hashStr}`;
      if (
        window.location.pathname !== normalized ||
        window.location.search !== searchStr ||
        hashPart
      ) {
        window.history.pushState({}, '', nextUrl);
      }
      setActiveRenderer(() => renderer);
      setCurrentPath(normalized);
      if (hashPart) {
        requestAnimationFrame(() => {
          document.getElementById(hashPart)?.scrollIntoView({ behavior: 'smooth' });
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    const onPopState = async () => {
      const nextPath = normalizePath(window.location.pathname);
      const renderer = await loadRouteRenderer(nextPath);
      if (!active) return;
      setActiveRenderer(() => renderer);
      setCurrentPath(nextPath);
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      active = false;
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  // Fallback load if initialRenderer wasn't passed (e.g. non-standard dev entry)
  useEffect(() => {
    if (activeRenderer) return;
    let active = true;
    loadRouteRenderer(currentPath).then((renderer) => {
      if (active) setActiveRenderer(() => renderer);
    });
    return () => {
      active = false;
    };
  }, [activeRenderer, currentPath]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7F9] text-[#101828]">
      <Header currentPath={currentPath} onNavigate={navigate} />
      <div className="flex-1">
        {activeRenderer ? activeRenderer(navigate) : null}
      </div>
      <Footer onNavigate={navigate} />
    </div>
  );
}
