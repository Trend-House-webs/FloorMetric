import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  FolderOpen,
  Home,
  Printer,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { BreakdownTable, KpiMetric, ToolDefinition } from '../lib/types';
import { UnitSystem } from '../lib/units';
import { downloadCsv, downloadPdfReport, downloadSvg } from '../lib/export';
import { getToolBySlug } from '../lib/registry';
import { SvgViewport } from './SvgViewport';

interface ToolShellProps {
  tool: ToolDefinition;
  unitSystem: UnitSystem;
  onToggleUnitSystem: (next: UnitSystem) => void;
  fieldsetLegend: string;
  formContent: React.ReactNode;
  onSubmit: () => void;
  onLoadExample: () => void;
  onReset: () => void;
  onSaveDevice?: () => void;
  onClearDevice?: () => void;
  hasSavedDevice?: boolean;
  deviceStatusMsg?: string | null;

  // Results state (preserved valid results even when stale)
  isStale: boolean;
  hasValidationError: boolean;
  liveAnnouncement: string;
  diagramTitle: string;
  diagramSvg: React.ReactNode;
  diagramLegend?: React.ReactNode;
  diagramTextEquivalent: string;
  kpis: KpiMetric[];
  warnings?: string[];
  assumptions: string[];
  breakdownTable?: BreakdownTable;
  extraCsvFilename?: string;
  onDownloadCustomCsv?: () => void;
  onDownloadJson?: () => void;
  pdfInputs: { label: string; value: string }[];
  workedExampleDiagram: React.ReactNode;
  onNavigate?: (path: string) => void;
  svgRef: React.RefObject<SVGSVGElement | null>;
}

export const ToolShell: React.FC<ToolShellProps> = ({
  tool,
  unitSystem,
  onToggleUnitSystem,
  fieldsetLegend,
  formContent,
  onSubmit,
  onLoadExample,
  onReset,
  onSaveDevice,
  onClearDevice,
  hasSavedDevice,
  deviceStatusMsg,
  isStale,
  hasValidationError,
  liveAnnouncement,
  diagramTitle,
  diagramSvg,
  diagramLegend,
  diagramTextEquivalent,
  kpis,
  warnings = [],
  assumptions,
  breakdownTable,
  extraCsvFilename,
  onDownloadCustomCsv,
  onDownloadJson,
  pdfInputs,
  workedExampleDiagram,
  onNavigate,
  svgRef,
}) => {
  const resultsRef = useRef<HTMLDivElement>(null);
  const [pdfBusy, setPdfBusy] = useState(false);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (onNavigate && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      onNavigate(path);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
    if (typeof window !== 'undefined' && window.innerWidth < 850 && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleLoadExampleClick = () => {
    onLoadExample();
    const el = document.getElementById('tool-workspace');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDownloadPdf = async () => {
    if (isStale || hasValidationError) return;
    setPdfBusy(true);
    try {
      await downloadPdfReport({
        title: tool.h1,
        subtitle: tool.intro,
        unitLabel: unitSystem === 'imperial' ? 'Imperial (ft / in)' : 'Metric (m / cm / mm)',
        inputs: pdfInputs,
        kpis: kpis.map((k) => ({ label: k.label, value: k.value })),
        tableHeaders: breakdownTable?.headers,
        tableRows: breakdownTable?.rows,
        assumptions,
        svgElement: svgRef.current,
        filename: `${tool.slug}-report.pdf`,
      });
    } finally {
      setPdfBusy(false);
    }
  };

  const handleDownloadCsv = () => {
    if (isStale || hasValidationError) return;
    if (onDownloadCustomCsv) {
      onDownloadCustomCsv();
      return;
    }
    if (breakdownTable && breakdownTable.rows.length > 0) {
      downloadCsv(breakdownTable.headers, breakdownTable.rows, extraCsvFilename || `${tool.slug}-schedule.csv`);
    }
  };

  const handleDownloadSvg = () => {
    if (isStale || hasValidationError) return;
    downloadSvg(svgRef.current, `${tool.slug}-diagram.svg`);
  };

  const relatedTools = tool.related
    .map((rel) => ({ ...rel, def: getToolBySlug(rel.slug) }))
    .filter((item): item is { slug: string; reason: string; def: ToolDefinition } => Boolean(item.def && item.def.status === 'released'));

  const exportsDisabled = isStale || hasValidationError;

  return (
    <main id="main-content" className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-1.5 text-[13px] text-[#475467] mb-3">
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="inline-flex items-center gap-1 hover:text-[#087B72] rounded min-h-[28px] focus-visible:outline-2 focus-visible:outline-[#087B72]"
          aria-label="FloorMetric home"
        >
          <Home className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="sr-only">Home</span>
        </a>
        <span aria-hidden="true">/</span>
        <a
          href="/tools/"
          onClick={(e) => handleLinkClick(e, '/tools/')}
          className="hover:text-[#087B72] rounded py-1"
        >
          Tools
        </a>
        <span aria-hidden="true">/</span>
        <span className="text-[#101828] font-medium" aria-current="page">
          {tool.shortName}
        </span>
      </nav>

      {/* Page Header */}
      <div className="mb-5">
        <h1 className="text-[28px] min-[850px]:text-[34px] font-bold text-[#101828] leading-[1.2] tracking-tight mb-1.5 text-balance">
          {tool.h1}
        </h1>
        <p className="text-[16px] text-[#475467] max-w-3xl mb-2.5">{tool.intro}</p>
        <div className="fm-jump-links flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px] font-medium text-[#087B72] no-print">
          <a href="#tool-workspace" className="hover:underline inline-flex items-center min-h-[44px] px-1">
            Tool
          </a>
          <span aria-hidden="true" className="text-[#98A2B3]">·</span>
          <a href="#how-to-use" className="hover:underline inline-flex items-center min-h-[44px] px-1">
            How to use
          </a>
          <span aria-hidden="true" className="text-[#98A2B3]">·</span>
          <a href="#worked-example" className="hover:underline inline-flex items-center min-h-[44px] px-1">
            Worked example
          </a>
          <span aria-hidden="true" className="text-[#98A2B3]">·</span>
          <a href="#faq" className="hover:underline inline-flex items-center min-h-[44px] px-1">
            FAQ
          </a>
        </div>
      </div>

      {/* Main 40:60 Workspace */}
      <section id="tool-workspace" aria-labelledby="workspace-heading" className="mb-6">
        <h2 id="workspace-heading" className="sr-only">
          {tool.workspaceHeading}
        </h2>

        <div className="fm-workspace-grid grid grid-cols-1 min-[850px]:grid-cols-[40fr_60fr] gap-[18px] items-start">
          {/* Left Card: Inputs */}
          <div className="fm-inputs-card min-w-0 bg-white border border-[#DCE3E8] rounded-[10px] p-4 sm:p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] no-print">
            <form onSubmit={handleFormSubmit} noValidate>
              <fieldset className="space-y-3.5 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                  <legend className="text-[18px] font-semibold text-[#101828]">{fieldsetLegend}</legend>
                  <div
                    className="inline-flex rounded-[8px] border border-[#DCE3E8] bg-[#F5F7F9] p-0.5"
                    role="group"
                    aria-label="Measurement unit system"
                  >
                    <button
                      type="button"
                      aria-pressed={unitSystem === 'imperial'}
                      onClick={() => onToggleUnitSystem('imperial')}
                      className={`min-h-[40px] px-3 py-1.5 text-[13px] font-medium rounded-[6px] whitespace-nowrap transition-colors cursor-pointer ${
                        unitSystem === 'imperial'
                          ? 'bg-[#087B72] text-white'
                          : 'text-[#344054] hover:text-[#101828]'
                      }`}
                    >
                      ft / in
                    </button>
                    <button
                      type="button"
                      aria-pressed={unitSystem === 'metric'}
                      onClick={() => onToggleUnitSystem('metric')}
                      className={`min-h-[40px] px-3 py-1.5 text-[13px] font-medium rounded-[6px] whitespace-nowrap transition-colors cursor-pointer ${
                        unitSystem === 'metric'
                          ? 'bg-[#087B72] text-white'
                          : 'text-[#344054] hover:text-[#101828]'
                      }`}
                    >
                      Metric
                    </button>
                  </div>
                </div>

                <div className="space-y-3 min-w-0">{formContent}</div>
              </fieldset>

              <div className="mt-5 space-y-2.5">
                <button
                  type="submit"
                  className="w-full h-11 px-4 rounded-[8px] bg-[#087B72] hover:bg-[#06635C] text-white font-semibold text-[15px] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{tool.actionLabel}</span>
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleLoadExampleClick}
                    className="h-11 px-3 rounded-[8px] border border-[#DCE3E8] bg-white hover:bg-[#F5F7F9] text-[#344054] font-medium text-[14px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <FolderOpen className="w-4 h-4 text-[#475467] shrink-0" aria-hidden="true" />
                    <span>Load example</span>
                  </button>
                  <button
                    type="button"
                    onClick={onReset}
                    className="h-11 px-3 rounded-[8px] border border-[#DCE3E8] bg-white hover:bg-[#F5F7F9] text-[#344054] font-medium text-[14px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4 text-[#475467] shrink-0" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                </div>

                {(onSaveDevice || onClearDevice) && (
                  <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#475467]">
                    <div className="flex items-center gap-3">
                      {onSaveDevice && (
                        <button
                          type="button"
                          onClick={onSaveDevice}
                          className="inline-flex items-center gap-1 hover:text-[#087B72] min-h-[44px] px-1 cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Save on device</span>
                        </button>
                      )}
                      {onClearDevice && hasSavedDevice && (
                        <button
                          type="button"
                          onClick={onClearDevice}
                          className="inline-flex items-center gap-1 hover:text-[#B42318] min-h-[44px] px-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Clear saved</span>
                        </button>
                      )}
                    </div>
                    {deviceStatusMsg && <span className="text-[#087B72] font-medium">{deviceStatusMsg}</span>}
                  </div>
                )}
              </div>
            </form>
          </div>

          {/* Right Card: Diagram & Results */}
          <div
            ref={resultsRef}
            className="fm-results-card min-w-0 bg-white border border-[#DCE3E8] rounded-[10px] p-4 sm:p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-4"
          >
            <div aria-live="polite" className="sr-only">
              {liveAnnouncement}
            </div>

            {(isStale || hasValidationError) && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-[8px] border border-[#F79009] bg-[#FFFAEB] px-3.5 py-2.5 text-[13px] text-[#B54708]"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="font-semibold">
                    {hasValidationError ? 'Inputs need attention:' : 'Results out of date:'}
                  </span>{' '}
                  {hasValidationError
                    ? 'Showing last valid estimate. Fix highlighted inputs and press ' + tool.actionLabel + '.'
                    : 'Inputs have changed. Press ' + tool.actionLabel + ' to update results and enable exports.'}
                </div>
              </div>
            )}

            <SvgViewport
              title={diagramTitle}
              hasZoomControls={tool.hasSpatialDiagram}
              legend={diagramLegend}
              textEquivalent={diagramTextEquivalent}
              svgRef={svgRef}
            >
              {diagramSvg}
            </SvgViewport>

            {/* 4 Key KPI Boxes */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {kpis.slice(0, 4).map((kpi, idx) => (
                <div
                  key={idx}
                  className="min-w-0 bg-[#F8FAFC] border border-[#DCE3E8] rounded-[8px] p-3 text-center flex flex-col justify-center"
                >
                  <div className="text-[18px] sm:text-[19px] font-bold text-[#101828] tabular-nums leading-tight break-words">
                    {kpi.value}
                  </div>
                  <div className="text-[12px] text-[#475467] mt-1 leading-snug">{kpi.label}</div>
                  {kpi.sublabel && <div className="text-[11px] text-[#667085] mt-0.5">{kpi.sublabel}</div>}
                </div>
              ))}
            </div>

            {/* Warnings */}
            {warnings.length > 0 && (
              <div className="space-y-1.5">
                {warnings.map((w, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 rounded-[8px] border border-[#FEC84B] bg-[#FFFAEB] px-3 py-2 text-[13px] text-[#7A2E0E]"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" aria-hidden="true" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Detailed Breakdown Table */}
            {breakdownTable && breakdownTable.rows.length > 0 && (
              <details className="border border-[#DCE3E8] rounded-[8px] overflow-hidden" open>
                <summary className="px-3.5 py-2.5 min-h-[44px] bg-[#F8FAFC] text-[14px] font-semibold text-[#101828] cursor-pointer flex items-center justify-between select-none">
                  <span>Detailed breakdown &amp; schedule</span>
                  <ChevronDown className="w-4 h-4 text-[#475467] shrink-0" aria-hidden="true" />
                </summary>
                <div
                  className="overflow-x-auto max-h-[260px] overflow-y-auto"
                  tabIndex={0}
                  role="region"
                  aria-label="Detailed breakdown and schedule"
                >
                  <table className="w-full text-left text-[13px] border-collapse">
                    <thead className="bg-[#F8FAFC] border-y border-[#DCE3E8] text-[#475467]">
                      <tr>
                        {breakdownTable.headers.map((h, i) => (
                          <th key={i} scope="col" className="px-3 py-2 font-semibold whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCE3E8]">
                      {breakdownTable.rows.map((row, ri) => (
                        <tr key={ri} className="hover:bg-[#FAFBFD]">
                          {row.map((cell, ci) => (
                            <td key={ci} className="px-3 py-2 text-[#101828] tabular-nums whitespace-nowrap">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            )}

            {/* Assumptions near results */}
            {assumptions.length > 0 && (
              <div className="text-[12px] text-[#475467] bg-[#F8FAFC] border border-[#DCE3E8] rounded-[8px] px-3.5 py-2.5">
                <span className="font-semibold text-[#344054]">Assumptions: </span>
                {assumptions.join(' · ')}
              </div>
            )}

            {/* Export Action Bar */}
            <div className="fm-export-bar pt-2 border-t border-[#DCE3E8] flex flex-wrap items-center justify-end gap-2.5 no-print">
              <button
                type="button"
                disabled={exportsDisabled}
                onClick={() => window.print()}
                className="min-h-[44px] px-3.5 rounded-[8px] border border-[#DCE3E8] bg-white hover:bg-[#F5F7F9] disabled:opacity-45 disabled:cursor-not-allowed text-[13px] font-medium text-[#344054] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>Print plan</span>
              </button>

              {tool.hasSvgExport && (
                <button
                  type="button"
                  disabled={exportsDisabled}
                  onClick={handleDownloadSvg}
                  className="min-h-[44px] px-3.5 rounded-[8px] border border-[#DCE3E8] bg-white hover:bg-[#F5F7F9] disabled:opacity-45 disabled:cursor-not-allowed text-[13px] font-medium text-[#344054] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <FileText className="w-4 h-4" aria-hidden="true" />
                  <span>Download SVG</span>
                </button>
              )}

              {tool.hasCsvExport && breakdownTable && breakdownTable.rows.length > 0 && (
                <button
                  type="button"
                  disabled={exportsDisabled}
                  onClick={handleDownloadCsv}
                  className="min-h-[44px] px-3.5 rounded-[8px] border border-[#DCE3E8] bg-white hover:bg-[#F5F7F9] disabled:opacity-45 disabled:cursor-not-allowed text-[13px] font-medium text-[#344054] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download CSV</span>
                </button>
              )}

              {onDownloadJson && (
                <button
                  type="button"
                  disabled={exportsDisabled}
                  onClick={onDownloadJson}
                  className="min-h-[44px] px-3.5 rounded-[8px] border border-[#DCE3E8] bg-white hover:bg-[#F5F7F9] disabled:opacity-45 disabled:cursor-not-allowed text-[13px] font-medium text-[#344054] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download JSON</span>
                </button>
              )}

              <button
                type="button"
                disabled={exportsDisabled || pdfBusy}
                onClick={handleDownloadPdf}
                className="min-h-[44px] px-4 rounded-[8px] bg-[#087B72] hover:bg-[#06635C] disabled:opacity-45 disabled:cursor-not-allowed text-white text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{pdfBusy ? 'Building PDF...' : 'Download PDF'}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile collapsed Table of Contents (<850px) */}
      <div className="min-[850px]:hidden mb-5 no-print">
        <details className="bg-white border border-[#DCE3E8] rounded-[10px] p-4">
          <summary className="text-[15px] font-semibold text-[#101828] cursor-pointer flex items-center justify-between min-h-[44px]">
            <span>Table of contents &amp; related tools</span>
            <ChevronDown className="w-4 h-4 text-[#475467]" aria-hidden="true" />
          </summary>
          <div className="mt-3 pt-3 border-t border-[#DCE3E8] space-y-3 text-[14px]">
            <ul className="space-y-1.5 text-[#344054]">
              <li><a href="#how-to-use" className="block py-1 hover:text-[#087B72]">How to use</a></li>
              <li><a href="#worked-example" className="block py-1 hover:text-[#087B72]">Worked example</a></li>
              <li><a href="#method" className="block py-1 hover:text-[#087B72]">Method &amp; limitations</a></li>
              <li><a href="#faq" className="block py-1 hover:text-[#087B72]">Frequently asked questions</a></li>
              <li><a href="#related-tools" className="block py-1 hover:text-[#087B72]">Related tools</a></li>
            </ul>
            {relatedTools.length > 0 && (
              <div className="pt-2 border-t border-[#DCE3E8]">
                <div className="text-[12px] font-semibold text-[#475467] mb-1.5">Related calculators</div>
                <ul className="space-y-1.5">
                  {relatedTools.map((rel) => (
                    <li key={rel.slug}>
                      <a
                        href={rel.def.path}
                        onClick={(e) => handleLinkClick(e, rel.def.path)}
                        className="block py-1 text-[#087B72] hover:underline"
                      >
                        {rel.def.shortName}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </details>
      </div>

      {/* Below Tool 74:26 Grid */}
      <div className="fm-below-grid grid grid-cols-1 min-[850px]:grid-cols-[74fr_26fr] gap-5 items-start">
        {/* Main Editorial Column */}
        <div className="space-y-5 min-w-0">
          {/* How to use (3 H3 steps) */}
          <section id="how-to-use" className="fm-section-card bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-6">
            <h2 className="text-[22px] sm:text-[24px] font-bold text-[#101828] mb-4">{tool.stepsHeading}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {tool.steps.map((step, idx) => (
                <div key={idx} className="relative flex flex-col min-w-0">
                  <div className="flex items-start gap-2.5">
                    <span className="w-7 h-7 rounded-full bg-[#087B72] text-white text-[13px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[17px] font-semibold text-[#101828] mb-1">{step.title}</h3>
                      <p className="text-[14px] text-[#475467] leading-relaxed">{step.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Fixed Worked Example */}
          <section id="worked-example" className="fm-section-card bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-6">
            <h2 className="text-[22px] sm:text-[24px] font-bold text-[#101828] mb-1.5">{tool.workedExample.heading}</h2>
            <p className="text-[15px] text-[#475467] mb-4">{tool.workedExample.intro}</p>

            <div className="grid grid-cols-1 md:grid-cols-[1fr_1.1fr_1fr] gap-4 items-center mb-4">
              {/* Inputs Table */}
              <div className="min-w-0 border border-[#DCE3E8] rounded-[8px] overflow-x-auto">
                <table className="w-full text-[13px] border-collapse">
                  <thead>
                    <tr className="bg-[#EEF2F6] border-b border-[#DCE3E8]">
                      <th colSpan={2} scope="colgroup" className="px-3 py-2 text-left font-semibold text-[#101828]">
                        Example inputs
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE3E8]">
                    {tool.workedExample.inputs.map((row, idx) => (
                      <tr key={idx}>
                        <th scope="row" className="px-3 py-1.5 text-left font-normal text-[#475467]">
                          {row.label}
                        </th>
                        <td className="px-3 py-1.5 text-right font-medium text-[#101828] tabular-nums">
                          {row.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Fixed Mini Diagram */}
              <div className="min-w-0 bg-[#FAFBFD] border border-[#DCE3E8] rounded-[8px] p-2.5 flex items-center justify-center">
                {workedExampleDiagram}
              </div>

              {/* Outputs Table */}
              <div className="min-w-0 border border-[#DCE3E8] rounded-[8px] overflow-x-auto">
                <table className="w-full text-[13px] border-collapse">
                  <thead>
                    <tr className="bg-[#EEF2F6] border-b border-[#DCE3E8]">
                      <th colSpan={2} scope="colgroup" className="px-3 py-2 text-left font-semibold text-[#101828]">
                        Example results
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE3E8]">
                    {tool.workedExample.outputs.map((row, idx) => (
                      <tr key={idx}>
                        <th scope="row" className="px-3 py-1.5 text-left font-normal text-[#475467]">
                          {row.label}
                        </th>
                        <td className="px-3 py-1.5 text-right font-semibold text-[#101828] tabular-nums">
                          {row.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-[#F8FAFC] border border-[#DCE3E8] rounded-[8px] p-4 space-y-1.5 text-[14px] text-[#344054]">
              {tool.workedExample.walkthrough.map((line, idx) => (
                <p key={idx}>{line}</p>
              ))}
              {tool.workedExample.disclaimer && (
                <p className="text-[13px] text-[#475467] pt-1 font-medium">{tool.workedExample.disclaimer}</p>
              )}
            </div>
          </section>

          {/* Method & Limitations */}
          <section id="method" className="fm-section-card bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-6 space-y-4">
            <h2 className="text-[22px] sm:text-[24px] font-bold text-[#101828]">{tool.methodHeading}</h2>
            <div className="space-y-2">
              <h3 className="text-[18px] font-semibold text-[#101828]">{tool.formulaHeading}</h3>
              {tool.formulaBody.map((p, idx) => (
                <p key={idx} className="text-[15px] text-[#344054] leading-relaxed">
                  {p}
                </p>
              ))}
            </div>
            <div className="pt-3 border-t border-[#DCE3E8] space-y-2">
              <h3 className="text-[18px] font-semibold text-[#101828]">{tool.limitationHeading}</h3>
              {tool.limitationBody.map((p, idx) => (
                <p key={idx} className="text-[15px] text-[#344054] leading-relaxed">
                  {p}
                </p>
              ))}
            </div>
          </section>

          {/* Accessible FAQ Disclosures (answers rendered in initial HTML) */}
          <section id="faq" className="fm-section-card bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-6">
            <h2 className="text-[22px] sm:text-[24px] font-bold text-[#101828] mb-4">{tool.faqHeading}</h2>
            <div className="space-y-2.5">
              {tool.faqs.map((faq, idx) => (
                <details
                  key={idx}
                  open={idx === 0}
                  className="fm-faq border border-[#DCE3E8] rounded-[8px] bg-white overflow-hidden"
                >
                  <summary className="px-4 py-3.5 text-[15px] font-semibold text-[#101828] cursor-pointer flex items-center justify-between gap-3 hover:bg-[#FAFBFD] min-h-[48px]">
                    <span>{faq.question}</span>
                    <ChevronDown className="fm-chevron w-4 h-4 text-[#475467] shrink-0 transition-transform" aria-hidden="true" />
                  </summary>
                  <div className="px-4 pb-4 pt-1 text-[14px] text-[#344054] leading-relaxed border-t border-[#F0F4F8]">
                    {faq.answer}
                  </div>
                </details>
              ))}
            </div>
          </section>

          {/* Related Tools */}
          {relatedTools.length > 0 && (
            <section id="related-tools" className="fm-section-card bg-white border border-[#DCE3E8] rounded-[10px] p-5 sm:p-6 no-print">
              <h2 className="text-[22px] sm:text-[24px] font-bold text-[#101828] mb-1">Related tools</h2>
              <p className="text-[14px] text-[#475467] mb-4">Continue planning your flooring or tile project with a companion calculator.</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {relatedTools.map((rel) => (
                  <a
                    key={rel.slug}
                    href={rel.def.path}
                    onClick={(e) => handleLinkClick(e, rel.def.path)}
                    className="group border border-[#DCE3E8] rounded-[8px] p-4 hover:border-[#087B72] hover:bg-[#FAFBFD] transition-colors flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold text-[#101828] group-hover:text-[#087B72] mb-1">
                        {rel.def.shortName}
                      </div>
                      <p className="text-[13px] text-[#475467] leading-snug">{rel.reason}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#667085] group-hover:text-[#087B72] shrink-0 mt-1" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Sidebar (26%) */}
        <aside className="hidden min-[850px]:block min-w-0 space-y-4 sticky top-5 no-print" aria-label="Page tools and contents">
          {relatedTools.length > 0 && (
            <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-4">
              <h2 className="text-[16px] font-semibold text-[#101828] pb-2.5 border-b border-[#DCE3E8] mb-2">
                Related calculators
              </h2>
              <ul className="divide-y divide-[#F0F4F8]">
                {relatedTools.map((rel) => (
                  <li key={rel.slug}>
                    <a
                      href={rel.def.path}
                      onClick={(e) => handleLinkClick(e, rel.def.path)}
                      className="py-2.5 flex items-center justify-between gap-2 text-[14px] font-medium text-[#087B72] hover:text-[#06635C]"
                    >
                      <span>{rel.def.shortName}</span>
                      <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="bg-white border border-[#DCE3E8] rounded-[10px] p-4">
            <h2 className="text-[16px] font-semibold text-[#101828] pb-2.5 border-b border-[#DCE3E8] mb-2">
              Table of contents
            </h2>
            <nav aria-label="On this page">
              <ul className="space-y-2 text-[14px] text-[#344054]">
                <li>
                  <a href="#how-to-use" className="block py-0.5 hover:text-[#087B72]">
                    How to use the tool
                  </a>
                </li>
                <li>
                  <a href="#worked-example" className="block py-0.5 hover:text-[#087B72]">
                    Worked example
                  </a>
                </li>
                <li>
                  <a href="#method" className="block py-0.5 hover:text-[#087B72]">
                    How calculations work
                  </a>
                </li>
                <li>
                  <a href="#faq" className="block py-0.5 hover:text-[#087B72]">
                    Frequently asked questions
                  </a>
                </li>
                <li>
                  <a href="#related-tools" className="block py-0.5 hover:text-[#087B72]">
                    Related tools
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </aside>
      </div>
    </main>
  );
};
