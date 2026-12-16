import React from 'react';
import { FloorMetricMark } from './Header';

interface FooterProps {
  onNavigate?: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (onNavigate && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      onNavigate(path);
    }
  };

  return (
    <footer className="bg-white border-t border-[#DCE3E8] mt-10 no-print">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-8">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="inline-flex items-center gap-2 font-bold text-[16px] text-[#101828] whitespace-nowrap"
          >
            <FloorMetricMark className="w-6 h-6" />
            <span>FloorMetric</span>
          </a>
          <nav aria-label="Footer navigation" className="flex items-center gap-6 text-[14px] text-[#475467]">
            <a href="/tools/" onClick={(e) => handleLinkClick(e, '/tools/')} className="hover:text-[#087B72]">
              Tools
            </a>
            <a href="/guides/" onClick={(e) => handleLinkClick(e, '/guides/')} className="hover:text-[#087B72]">
              Guides
            </a>
            <a href="/about/" onClick={(e) => handleLinkClick(e, '/about/')} className="hover:text-[#087B72]">
              About
            </a>
          </nav>
        </div>
        <div className="text-[13px] text-[#475467]">
          © 2026 FloorMetric. Estimates are planning aids; verify manufacturer sheets before cutting or ordering.
        </div>
      </div>
    </footer>
  );
};
