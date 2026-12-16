import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { CLUSTER_META, getReleasedToolsByCluster } from '../lib/registry';

interface HeaderProps {
  currentPath: string;
  onNavigate?: (path: string) => void;
}

export const FloorMetricMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path d="M18 22L4 15L18 8L32 15L18 22Z" fill="#087B72" fillOpacity="0.22" stroke="#087B72" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M18 28L4 21L18 14L32 21L18 28Z" fill="#5CA49B" fillOpacity="0.45" stroke="#087B72" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M18 18L6 12L18 6L30 12L18 18Z" fill="#087B72" stroke="#06635C" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M12 9L24 15M18 6V18" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.7" />
  </svg>
);

export const Header: React.FC<HeaderProps> = ({ currentPath, onNavigate }) => {
  const [toolsOpen, setToolsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const toolsBtnRef = useRef<HTMLButtonElement>(null);
  const mobileBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setToolsOpen(false);
    setMobileOpen(false);
  }, [currentPath]);

  useEffect(() => {
    if (!toolsOpen && !mobileOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (toolsOpen) {
          setToolsOpen(false);
          toolsBtnRef.current?.focus();
        }
        if (mobileOpen) {
          setMobileOpen(false);
          mobileBtnRef.current?.focus();
        }
      }
    };

    const handlePointerDown = (e: MouseEvent | FocusEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setToolsOpen(false);
        setMobileOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('focusin', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('focusin', handlePointerDown);
    };
  }, [toolsOpen, mobileOpen]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    setToolsOpen(false);
    setMobileOpen(false);
    if (onNavigate && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      onNavigate(path);
    }
  };

  const clusters = getReleasedToolsByCluster();

  return (
    <header ref={headerRef} className="bg-white border-b border-[#DCE3E8] relative z-30 no-print">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:px-4 focus:py-2.5 focus:rounded-[8px] focus:bg-[#087B72] focus:text-white focus:font-semibold focus:text-[14px]"
      >
        Skip to main content
      </a>

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="flex items-center gap-2.5 text-[#101828] font-bold text-[19px] tracking-tight whitespace-nowrap shrink-0 min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087B72] rounded"
        >
          <FloorMetricMark className="w-7 h-7 shrink-0" />
          <span>FloorMetric</span>
        </a>

        {/* Desktop navigation */}
        <nav aria-label="Primary navigation" className="hidden sm:flex items-center gap-7 text-[15px] font-medium text-[#344054]">
          <div className="relative">
            <div className="flex items-center gap-0.5">
              <a
                href="/tools/"
                onClick={(e) => handleLinkClick(e, '/tools/')}
                className={`py-2.5 px-1 hover:text-[#087B72] transition-colors whitespace-nowrap shrink-0 ${
                  currentPath === '/tools/' ? 'text-[#087B72] font-semibold' : ''
                }`}
              >
                Tools
              </a>
              <button
                ref={toolsBtnRef}
                type="button"
                aria-label="Browse all calculators"
                aria-expanded={toolsOpen}
                aria-controls="desktop-tools-menu"
                onClick={() => setToolsOpen((v) => !v)}
                className="p-2 rounded-[8px] hover:bg-[#F5F7F9] text-[#475467] hover:text-[#101828] min-w-[44px] min-h-[44px] inline-flex items-center justify-center cursor-pointer"
              >
                <ChevronDown className={`w-4 h-4 transition-transform ${toolsOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
            </div>

            {toolsOpen && (
              <div
                id="desktop-tools-menu"
                className="absolute right-0 mt-2 w-[640px] max-w-[92vw] bg-white border border-[#DCE3E8] rounded-[10px] shadow-lg p-5 grid grid-cols-2 md:grid-cols-3 gap-4 z-50"
              >
                {Object.entries(clusters).map(([clusterKey, list]) => {
                  const meta = CLUSTER_META[clusterKey as keyof typeof CLUSTER_META];
                  if (!list.length) return null;
                  return (
                    <div key={clusterKey} className="min-w-0">
                      <div className="text-[12px] font-semibold text-[#475467] mb-1.5 pb-1 border-b border-[#DCE3E8]">
                        {meta.label}
                      </div>
                      <ul className="space-y-1">
                        {list.map((tool) => (
                          <li key={tool.slug}>
                            <a
                              href={tool.path}
                              onClick={(e) => handleLinkClick(e, tool.path)}
                              className={`block text-[13px] py-1 hover:text-[#087B72] transition-colors ${
                                currentPath === tool.path ? 'text-[#087B72] font-semibold' : 'text-[#101828]'
                              }`}
                            >
                              {tool.shortName}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
                <div className="col-span-full pt-2 border-t border-[#DCE3E8] flex justify-end">
                  <a
                    href="/tools/"
                    onClick={(e) => handleLinkClick(e, '/tools/')}
                    className="text-[13px] font-semibold text-[#087B72] hover:underline py-1"
                  >
                    View all {Object.values(clusters).flat().length} tools →
                  </a>
                </div>
              </div>
            )}
          </div>

          <a
            href="/guides/"
            onClick={(e) => handleLinkClick(e, '/guides/')}
            className={`py-2.5 hover:text-[#087B72] transition-colors whitespace-nowrap shrink-0 ${
              currentPath.startsWith('/guides/') ? 'text-[#087B72] font-semibold' : ''
            }`}
          >
            Guides
          </a>
          <a
            href="/about/"
            onClick={(e) => handleLinkClick(e, '/about/')}
            className={`py-2.5 hover:text-[#087B72] transition-colors whitespace-nowrap shrink-0 ${
              currentPath === '/about/' ? 'text-[#087B72] font-semibold' : ''
            }`}
          >
            About
          </a>
        </nav>

        {/* Mobile menu toggle */}
        <button
          ref={mobileBtnRef}
          type="button"
          className="sm:hidden inline-flex items-center justify-center w-11 h-11 rounded-[8px] border border-[#DCE3E8] text-[#101828] hover:bg-[#F5F7F9] cursor-pointer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          aria-controls="mobile-primary-nav"
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
        </button>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-primary-nav"
          aria-label="Mobile navigation"
          className="sm:hidden bg-white border-t border-[#DCE3E8] px-4 py-3 space-y-1 shadow-md"
        >
          <a
            href="/tools/"
            onClick={(e) => handleLinkClick(e, '/tools/')}
            className="flex items-center min-h-[44px] px-3 text-[15px] font-medium text-[#101828] rounded-[8px] hover:bg-[#F5F7F9]"
          >
            All 24 Tools
          </a>
          <a
            href="/guides/"
            onClick={(e) => handleLinkClick(e, '/guides/')}
            className="flex items-center min-h-[44px] px-3 text-[15px] font-medium text-[#101828] rounded-[8px] hover:bg-[#F5F7F9]"
          >
            Estimating Guides
          </a>
          <a
            href="/about/"
            onClick={(e) => handleLinkClick(e, '/about/')}
            className="flex items-center min-h-[44px] px-3 text-[15px] font-medium text-[#101828] rounded-[8px] hover:bg-[#F5F7F9]"
          >
            About FloorMetric
          </a>
          <a
            href="/contact/"
            onClick={(e) => handleLinkClick(e, '/contact/')}
            className="flex items-center min-h-[44px] px-3 text-[15px] font-medium text-[#101828] rounded-[8px] hover:bg-[#F5F7F9]"
          >
            Contact
          </a>
        </nav>
      )}
    </header>
  );
};
