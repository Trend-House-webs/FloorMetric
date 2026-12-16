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
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-2.5">
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className="inline-flex items-center gap-2 font-bold text-[17px] text-[#101828] whitespace-nowrap"
            >
              <FloorMetricMark className="w-6 h-6" />
              <span>FloorMetric</span>
            </a>
            <p className="text-[13px] text-[#475467] leading-relaxed max-w-xs">
              Browser-only flooring, tile, grout, carpet, and trim calculators with scale SVG diagrams and printable schedules.
            </p>
          </div>

          <div>
            <h2 className="text-[13px] font-semibold uppercase tracking-wide text-[#101828] mb-2.5">
              Calculators
            </h2>
            <ul className="space-y-1.5 text-[14px] text-[#475467]">
              <li><a href="/tools/" onClick={(e) => handleLinkClick(e, '/tools/')} className="hover:text-[#087B72]">All 24 Tools</a></li>
              <li><a href="/flooring-layout-planner/" onClick={(e) => handleLinkClick(e, '/flooring-layout-planner/')} className="hover:text-[#087B72]">Flooring Layout Planner</a></li>
              <li><a href="/flooring-calculator/" onClick={(e) => handleLinkClick(e, '/flooring-calculator/')} className="hover:text-[#087B72]">Flooring Calculator</a></li>
              <li><a href="/tile-calculator/" onClick={(e) => handleLinkClick(e, '/tile-calculator/')} className="hover:text-[#087B72]">Tile Calculator</a></li>
              <li><a href="/tile-layout-planner/" onClick={(e) => handleLinkClick(e, '/tile-layout-planner/')} className="hover:text-[#087B72]">Tile Layout Planner</a></li>
              <li><a href="/carpet-calculator/" onClick={(e) => handleLinkClick(e, '/carpet-calculator/')} className="hover:text-[#087B72]">Carpet Calculator</a></li>
            </ul>
          </div>

          <div>
            <h2 className="text-[13px] font-semibold uppercase tracking-wide text-[#101828] mb-2.5">
              Guides &amp; Method
            </h2>
            <ul className="space-y-1.5 text-[14px] text-[#475467]">
              <li><a href="/guides/" onClick={(e) => handleLinkClick(e, '/guides/')} className="hover:text-[#087B72]">All Estimating Guides</a></li>
              <li><a href="/guides/how-to-measure-a-room-for-flooring/" onClick={(e) => handleLinkClick(e, '/guides/how-to-measure-a-room-for-flooring/')} className="hover:text-[#087B72]">How to Measure a Room</a></li>
              <li><a href="/guides/flooring-waste-allowance/" onClick={(e) => handleLinkClick(e, '/guides/flooring-waste-allowance/')} className="hover:text-[#087B72]">Flooring Waste Allowance</a></li>
              <li><a href="/guides/avoid-small-tile-cuts/" onClick={(e) => handleLinkClick(e, '/guides/avoid-small-tile-cuts/')} className="hover:text-[#087B72]">Avoid Small Tile Cuts</a></li>
              <li><a href="/calculation-methodology/" onClick={(e) => handleLinkClick(e, '/calculation-methodology/')} className="hover:text-[#087B72]">Calculation Methodology</a></li>
            </ul>
          </div>

          <div>
            <h2 className="text-[13px] font-semibold uppercase tracking-wide text-[#101828] mb-2.5">
              Company &amp; Policies
            </h2>
            <ul className="space-y-1.5 text-[14px] text-[#475467]">
              <li><a href="/about/" onClick={(e) => handleLinkClick(e, '/about/')} className="hover:text-[#087B72]">About FloorMetric</a></li>
              <li><a href="/editorial-policy/" onClick={(e) => handleLinkClick(e, '/editorial-policy/')} className="hover:text-[#087B72]">Editorial Policy</a></li>
              <li><a href="/contact/" onClick={(e) => handleLinkClick(e, '/contact/')} className="hover:text-[#087B72]">Contact</a></li>
              <li><a href="/privacy-policy/" onClick={(e) => handleLinkClick(e, '/privacy-policy/')} className="hover:text-[#087B72]">Privacy Policy</a></li>
              <li><a href="/terms-of-use/" onClick={(e) => handleLinkClick(e, '/terms-of-use/')} className="hover:text-[#087B72]">Terms of Use</a></li>
              <li><a href="/disclaimer/" onClick={(e) => handleLinkClick(e, '/disclaimer/')} className="hover:text-[#087B72]">Disclaimer</a></li>
            </ul>
          </div>
        </div>

        <div className="pt-5 border-t border-[#E6ECF1] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px] text-[#475467]">
          <p>© 2026 FloorMetric. Estimates are planning aids; verify manufacturer datasheets before cutting or ordering.</p>
          <p>Runs locally in your browser.</p>
        </div>
      </div>
    </footer>
  );
};
