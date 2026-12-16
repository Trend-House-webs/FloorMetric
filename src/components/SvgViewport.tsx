import React, { useState } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';

interface SvgViewportProps {
  title: string;
  hasZoomControls?: boolean;
  children: React.ReactNode;
  legend?: React.ReactNode;
  textEquivalent: string;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

export const SvgViewport: React.FC<SvgViewportProps> = ({
  title,
  hasZoomControls = true,
  children,
  legend,
  textEquivalent,
}) => {
  const [zoom, setZoom] = useState(100);

  const handleFit = () => setZoom(100);
  const handleOut = () => setZoom((z) => Math.max(60, z - 20));
  const handleIn = () => setZoom((z) => Math.min(200, z + 20));

  return (
    <div className="min-w-0 max-w-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <h3 className="text-[17px] font-semibold text-[#101828] min-w-0">{title}</h3>
        {hasZoomControls && (
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={handleFit}
              className="min-h-[44px] px-3 rounded-[8px] border border-[#DCE3E8] bg-white hover:bg-[#F5F7F9] text-[13px] font-medium text-[#344054] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Fit</span>
            </button>
            <div className="inline-flex items-center h-11 rounded-[8px] border border-[#DCE3E8] bg-white overflow-hidden">
              <button
                type="button"
                aria-label="Zoom out diagram"
                onClick={handleOut}
                className="w-11 h-full inline-flex items-center justify-center text-[#344054] hover:bg-[#F5F7F9] border-r border-[#DCE3E8] cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <span className="px-2.5 text-[13px] font-medium text-[#101828] tabular-nums min-w-[52px] text-center">
                {zoom}%
              </span>
              <button
                type="button"
                aria-label="Zoom in diagram"
                onClick={handleIn}
                className="w-11 h-full inline-flex items-center justify-center text-[#344054] hover:bg-[#F5F7F9] border-l border-[#DCE3E8] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col md:flex-row items-center gap-4 bg-[#FAFBFD] border border-[#DCE3E8] rounded-[8px] p-3 overflow-hidden max-w-full">
        <div
          className="flex-1 w-full min-w-0 flex items-center justify-center min-h-[220px] overflow-auto"
          tabIndex={0}
          role="region"
          aria-label={`${title} viewport`}
        >
          <div
            style={hasZoomControls && zoom !== 100 ? { width: `${zoom}%`, maxWidth: 'none' } : undefined}
            className="transition-[width] duration-150 w-full flex justify-center"
          >
            {children}
          </div>
        </div>
        {legend && <div className="shrink-0 w-full md:w-auto md:min-w-[140px] flex flex-wrap md:block gap-x-4 gap-y-2">{legend}</div>}
      </div>

      <p className="sr-only">{textEquivalent}</p>
    </div>
  );
};
