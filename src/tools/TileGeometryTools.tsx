import React, { useRef, useState } from 'react';
import { Redo2, Undo2 } from 'lucide-react';
import { ToolDefinition, ValidationMap } from '../lib/types';
import {
  UnitSystem,
  convertLengthString,
  formatCurrency,
  formatNum,
  fromMm,
  parseNumberOrFraction,
  toMm,
} from '../lib/units';
import { useToolState } from '../lib/useToolState';
import { ToolShell } from '../components/ToolShell';
import { PairedInput, SegmentedField, SelectField, UnitInput } from '../components/FormControls';
import {
  HerringboneResult,
  HexMeasureMode,
  HexOrientation,
  HexagonResult,
  PaletteColor,
  SubwayOffsetMode,
  SubwayResult,
  TileLayoutResult,
  TileOriginMode,
  TilePatternResult,
  calculateHerringbone,
  calculateHexagonLayout,
  calculateSubwayLayout,
  calculateTileLayout,
  generateTilePattern,
  validateHerringboneModule,
} from '../engines/tileGeometryEngines';
import { downloadJson } from '../lib/export';

interface CommonToolProps {
  tool: ToolDefinition;
  onNavigate?: (path: string) => void;
}

// ============================================================================
// TOOL 05: Tile Layout Planner
// ============================================================================

interface TileLayoutForm {
  surfaceWidth: string;
  surfaceHeight: string;
  tileWidth: string;
  tileHeight: string;
  joint: string;
  clearance: string;
  originModeX: TileOriginMode;
  originModeY: TileOriginMode;
  customOffsetX: string;
  customOffsetY: string;
  minEdgeCut: string;
  hasOpening: boolean;
  openX: string;
  openY: string;
  openW: string;
  openH: string;
}

const TOOL05_EXAMPLE: TileLayoutForm = {
  surfaceWidth: '310',
  surfaceHeight: '240',
  tileWidth: '30',
  tileHeight: '30',
  joint: '0',
  clearance: '0',
  originModeX: 'centered-tile',
  originModeY: 'wall-start',
  customOffsetX: '0',
  customOffsetY: '0',
  minEdgeCut: '5',
  hasOpening: false,
  openX: '80',
  openY: '60',
  openW: '90',
  openH: '90',
};

const TOOL05_EMPTY: TileLayoutForm = {
  ...TOOL05_EXAMPLE,
  surfaceWidth: '',
  surfaceHeight: '',
  tileWidth: '',
  tileHeight: '',
};

function validateTileLayoutForm(f: TileLayoutForm): ValidationMap {
  const err: ValidationMap = {};
  if (!parseNumberOrFraction(f.surfaceWidth, { label: 'Surface width' }).ok) err.surfaceWidth = 'Valid width required.';
  if (!parseNumberOrFraction(f.surfaceHeight, { label: 'Surface height' }).ok) err.surfaceHeight = 'Valid height required.';
  if (!parseNumberOrFraction(f.tileWidth, { label: 'Tile width' }).ok) err.tileWidth = 'Valid tile width required.';
  if (!parseNumberOrFraction(f.tileHeight, { label: 'Tile height' }).ok) err.tileHeight = 'Valid tile height required.';
  if (!parseNumberOrFraction(f.joint, { label: 'Joint', allowZero: true }).ok) err.joint = 'Invalid joint.';
  if (!parseNumberOrFraction(f.clearance, { label: 'Clearance', allowZero: true }).ok) err.clearance = 'Invalid clearance.';
  if (!parseNumberOrFraction(f.minEdgeCut, { label: 'Min edge cut', allowZero: true }).ok) err.minEdgeCut = 'Invalid threshold.';
  return err;
}

function computeTileLayoutForm(f: TileLayoutForm, unit: UnitSystem): TileLayoutResult {
  const u = unit === 'imperial' ? 'in' : 'cm';
  const jU = unit === 'imperial' ? 'in' : 'cm';
  const n = (s: string) => parseNumberOrFraction(s, { allowZero: true }).value ?? 0;
  return calculateTileLayout({
    surfaceWidthMm: toMm(parseNumberOrFraction(f.surfaceWidth).value!, u),
    surfaceHeightMm: toMm(parseNumberOrFraction(f.surfaceHeight).value!, u),
    tileWidthMm: toMm(parseNumberOrFraction(f.tileWidth).value!, u),
    tileHeightMm: toMm(parseNumberOrFraction(f.tileHeight).value!, u),
    jointMm: toMm(n(f.joint), jU),
    clearanceMm: toMm(n(f.clearance), jU),
    originModeX: f.originModeX,
    originModeY: f.originModeY,
    customOffsetXMm: toMm(n(f.customOffsetX), u),
    customOffsetYMm: toMm(n(f.customOffsetY), u),
    minEdgeCutMm: toMm(n(f.minEdgeCut), u),
    opening: f.hasOpening
      ? {
          x: toMm(n(f.openX), u),
          y: toMm(n(f.openY), u),
          w: toMm(n(f.openW), u),
          h: toMm(n(f.openH), u),
        }
      : undefined,
  });
}

function convertTileLayoutForm(f: TileLayoutForm, from: UnitSystem, to: UnitSystem): TileLayoutForm {
  const uF = from === 'imperial' ? 'in' : 'cm';
  const uT = to === 'imperial' ? 'in' : 'cm';
  return {
    ...f,
    surfaceWidth: convertLengthString(f.surfaceWidth, uF, uT, 2),
    surfaceHeight: convertLengthString(f.surfaceHeight, uF, uT, 2),
    tileWidth: convertLengthString(f.tileWidth, uF, uT, 2),
    tileHeight: convertLengthString(f.tileHeight, uF, uT, 2),
    joint: convertLengthString(f.joint, uF, uT, 2),
    clearance: convertLengthString(f.clearance, uF, uT, 2),
    minEdgeCut: convertLengthString(f.minEdgeCut, uF, uT, 2),
    customOffsetX: convertLengthString(f.customOffsetX, uF, uT, 2),
    customOffsetY: convertLengthString(f.customOffsetY, uF, uT, 2),
    openX: convertLengthString(f.openX, uF, uT, 2),
    openY: convertLengthString(f.openY, uF, uT, 2),
    openW: convertLengthString(f.openW, uF, uT, 2),
    openH: convertLengthString(f.openH, uF, uT, 2),
  };
}

const TileLayoutSvg: React.FC<{
  res: TileLayoutResult;
  unit: UnitSystem;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ res, unit, svgRef, compact = false }) => {
  const u = unit === 'imperial' ? 'in' : 'cm';
  const vbW = compact ? 320 : 540;
  const vbH = compact ? 200 : 320;
  const padL = compact ? 42 : 60;
  const padT = compact ? 26 : 36;
  const availW = vbW - padL - 20;
  const availH = vbH - padT - 20;
  const wMm = Math.max(1, res.usableWidthMm);
  const hMm = Math.max(1, res.usableHeightMm);
  const scale = Math.min(availW / wMm, availH / hMm);
  const rx = padL + (availW - wMm * scale) / 2;
  const ry = padT + (availH - hMm * scale) / 2;
  const sel = res.selected;

  return (
    <svg ref={svgRef} viewBox={`0 0 ${vbW} ${vbH}`} className="w-full max-w-[560px] h-auto" role="img" aria-label={`Tile layout grid with ${sel.fullTiles} full tiles and ${sel.cutPieces} cut pieces`}>
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <text x={rx + (wMm * scale) / 2} y={ry - 10} textAnchor="middle" fontSize={compact ? 10 : 12} fontWeight="600" fill="#101828">
        {formatNum(fromMm(wMm, u), 1)} {u} (L edge: {formatNum(fromMm(sel.leftEdgeMm, u), 1)}, R edge: {formatNum(fromMm(sel.rightEdgeMm, u), 1)} {u})
      </text>
      <text
        x={rx - 14}
        y={ry + (hMm * scale) / 2}
        textAnchor="middle"
        fontSize={compact ? 10 : 12}
        fontWeight="600"
        fill="#101828"
        transform={`rotate(-90 ${rx - 14} ${ry + (hMm * scale) / 2})`}
      >
        {formatNum(fromMm(hMm, u), 1)} {u}
      </text>
      <rect x={rx} y={ry} width={wMm * scale} height={hMm * scale} fill="#F1F5F9" stroke="#344054" strokeWidth="1.2" />
      {sel.cells.slice(0, 600).map((cell, i) => {
        const fill = cell.isFull ? '#9ED2C6' : cell.isNarrow ? '#FDE68A' : '#E2E8F0';
        const cx = rx + cell.xMm * scale;
        const cy = ry + cell.yMm * scale;
        const cw = cell.wMm * scale;
        const ch = cell.hMm * scale;
        return (
          <g key={i}>
            <rect x={cx} y={cy} width={cw} height={ch} fill={fill} stroke="#344054" strokeWidth="0.7" />
            {!compact && !cell.isFull && cw > 24 && ch > 14 && (
              <text x={cx + cw / 2} y={cy + ch / 2 + 3} textAnchor="middle" fontSize="8" fill="#101828">
                {formatNum(fromMm(Math.min(cell.wMm, cell.hMm), u), 1)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};

export const TileLayoutPlannerTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<TileLayoutForm, TileLayoutResult>({
    slug: tool.slug,
    exampleUnit: 'metric',
    exampleForm: TOOL05_EXAMPLE,
    emptyForm: TOOL05_EMPTY,
    validate: validateTileLayoutForm,
    compute: computeTileLayoutForm,
    convertFormUnits: convertTileLayoutForm,
    formatAnnouncement: (res) => `${res.selected.fullTiles} full tiles, ${res.selected.cutPieces} cut pieces, ${res.selected.stockCountNoReuse} stock tiles.`,
  });

  const { form, errors, unitSystem, result, submittedUnit } = state;
  const u = unitSystem === 'imperial' ? 'in' : 'cm';
  const outU = submittedUnit === 'imperial' ? 'in' : 'cm';
  const sel = result.selected;

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Surface & tile origin"
      onSubmit={state.handleSubmit}
      onLoadExample={state.loadExample}
      onReset={state.reset}
      onSaveDevice={state.saveDevice}
      onClearDevice={state.clearDevice}
      hasSavedDevice={state.hasSavedDevice}
      deviceStatusMsg={state.deviceStatusMsg}
      isStale={state.isStale}
      hasValidationError={state.hasValidationError}
      liveAnnouncement={state.liveAnnouncement}
      onNavigate={onNavigate}
      svgRef={svgRef}
      diagramTitle={`Tile grid (${sel.label})`}
      diagramSvg={<TileLayoutSvg res={result} unit={submittedUnit} svgRef={svgRef} />}
      diagramLegend={
        <div className="space-y-2 text-[12px] text-[#344054]">
          <div className="flex items-center gap-2"><span className="w-4 h-3 bg-[#9ED2C6] border border-[#344054]" /><span>Full tile</span></div>
          <div className="flex items-center gap-2"><span className="w-4 h-3 bg-[#E2E8F0] border border-[#344054]" /><span>Cut border piece</span></div>
          <div className="flex items-center gap-2"><span className="w-4 h-3 bg-[#FDE68A] border border-[#344054]" /><span>Narrow cut (&lt; min)</span></div>
        </div>
      }
      diagramTextEquivalent={`Layout has ${sel.fullTiles} full tiles and ${sel.cutPieces} cut pieces (${sel.stockCountNoReuse} total stock tiles without reuse). Left/right edges: ${formatNum(fromMm(sel.leftEdgeMm, outU), 1)} / ${formatNum(fromMm(sel.rightEdgeMm, outU), 1)} ${outU}.`}
      kpis={[
        { label: 'Full tiles', value: String(sel.fullTiles) },
        { label: 'Cut pieces', value: String(sel.cutPieces) },
        { label: 'Narrowest edge', value: `${formatNum(fromMm(sel.minNonzeroEdgeMm, outU), 1)} ${outU}` },
        { label: 'Stock (no reuse)', value: `${sel.stockCountNoReuse} tiles` },
      ]}
      warnings={result.warnings}
      assumptions={[
        'Stock count assumes explicit no-reuse (1 cut piece = 1 whole tile)',
        'Origin comparison ranks largest minimum nonzero edge width first, then fewer cut pieces',
      ]}
      breakdownTable={{
        headers: ['Layout option', 'Left / right', 'Top / bottom', 'Full', 'Cuts', 'Stock'],
        rows: result.comparisons.map((c) => [
          c.label,
          `${formatNum(fromMm(c.leftEdgeMm, outU), 1)} / ${formatNum(fromMm(c.rightEdgeMm, outU), 1)} ${outU}`,
          `${formatNum(fromMm(c.topEdgeMm, outU), 1)} / ${formatNum(fromMm(c.bottomEdgeMm, outU), 1)} ${outU}`,
          String(c.fullTiles),
          String(c.cutPieces),
          String(c.stockCountNoReuse),
        ]),
      }}
      pdfInputs={[
        { label: 'Surface', value: `${form.surfaceWidth} × ${form.surfaceHeight} ${u}` },
        { label: 'Tile / joint', value: `${form.tileWidth} × ${form.tileHeight} ${u} (${form.joint} ${u} joint)` },
        { label: 'Origin X / Y', value: `${form.originModeX} / ${form.originModeY}` },
      ]}
      workedExampleDiagram={<TileLayoutSvg res={computeTileLayoutForm(TOOL05_EXAMPLE, 'metric')} unit="metric" compact />}
      formContent={
        <>
          <PairedInput label="Surface (W × H)" valueA={form.surfaceWidth} valueB={form.surfaceHeight} onChangeA={(v) => state.updateForm((p) => ({ ...p, surfaceWidth: v }))} onChangeB={(v) => state.updateForm((p) => ({ ...p, surfaceHeight: v }))} unitA={u} unitB={u} ariaLabelA="Surface width" ariaLabelB="Surface height" errorA={errors.surfaceWidth} errorB={errors.surfaceHeight} />
          <PairedInput label="Tile (W × H)" valueA={form.tileWidth} valueB={form.tileHeight} onChangeA={(v) => state.updateForm((p) => ({ ...p, tileWidth: v }))} onChangeB={(v) => state.updateForm((p) => ({ ...p, tileHeight: v }))} unitA={u} unitB={u} ariaLabelA="Tile width" ariaLabelB="Tile height" errorA={errors.tileWidth} errorB={errors.tileHeight} />
          <UnitInput label="Grout joint" value={form.joint} onChange={(v) => state.updateForm((p) => ({ ...p, joint: v }))} unit={u} error={errors.joint} />
          <UnitInput label="Perimeter clearance" value={form.clearance} onChange={(v) => state.updateForm((p) => ({ ...p, clearance: v }))} unit={u} error={errors.clearance} />
          <SelectField
            label="Horizontal origin (X)"
            value={form.originModeX}
            onChange={(v) => state.updateForm((p) => ({ ...p, originModeX: v as TileOriginMode }))}
            options={[
              { value: 'centered-tile', label: 'Centered tile' },
              { value: 'centered-joint', label: 'Centered joint' },
              { value: 'wall-start', label: 'Wall start (flush)' },
              { value: 'custom-offset', label: 'Custom offset' },
            ]}
          />
          <SelectField
            label="Vertical origin (Y)"
            value={form.originModeY}
            onChange={(v) => state.updateForm((p) => ({ ...p, originModeY: v as TileOriginMode }))}
            options={[
              { value: 'wall-start', label: 'Wall start (flush)' },
              { value: 'centered-tile', label: 'Centered tile' },
              { value: 'centered-joint', label: 'Centered joint' },
              { value: 'custom-offset', label: 'Custom offset' },
            ]}
          />
          {(form.originModeX === 'custom-offset' || form.originModeY === 'custom-offset') && (
            <PairedInput label="Custom offset (X / Y)" valueA={form.customOffsetX} valueB={form.customOffsetY} onChangeA={(v) => state.updateForm((p) => ({ ...p, customOffsetX: v }))} onChangeB={(v) => state.updateForm((p) => ({ ...p, customOffsetY: v }))} unitA={u} unitB={u} ariaLabelA="Custom offset X" ariaLabelB="Custom offset Y" separator="/" />
          )}
          <UnitInput label="Min edge cut alert" value={form.minEdgeCut} onChange={(v) => state.updateForm((p) => ({ ...p, minEdgeCut: v }))} unit={u} error={errors.minEdgeCut} />
          <details className="border border-[#DCE3E8] rounded-[8px] p-3 bg-[#FAFBFD]">
            <summary className="text-[13px] font-semibold text-[#344054] cursor-pointer">Rectangular opening cutout</summary>
            <div className="mt-2.5 space-y-2">
              <label className="flex items-center gap-2 text-[13px] text-[#344054] cursor-pointer">
                <input type="checkbox" checked={form.hasOpening} onChange={(e) => state.updateForm((p) => ({ ...p, hasOpening: e.target.checked }))} className="w-4 h-4 accent-[#087B72]" />
                <span>Subtract rectangular window/alcove</span>
              </label>
              {form.hasOpening && (
                <>
                  <PairedInput label="Origin (X, Y)" valueA={form.openX} valueB={form.openY} onChangeA={(v) => state.updateForm((p) => ({ ...p, openX: v }))} onChangeB={(v) => state.updateForm((p) => ({ ...p, openY: v }))} unitA={u} unitB={u} ariaLabelA="Opening X" ariaLabelB="Opening Y" separator="," />
                  <PairedInput label="Size (W × H)" valueA={form.openW} valueB={form.openH} onChangeA={(v) => state.updateForm((p) => ({ ...p, openW: v }))} onChangeB={(v) => state.updateForm((p) => ({ ...p, openH: v }))} unitA={u} unitB={u} ariaLabelA="Opening width" ariaLabelB="Opening height" />
                </>
              )}
            </div>
          </details>
        </>
      }
    />
  );
};

// ============================================================================
// TOOL 10: Herringbone Tile Planner
// ============================================================================

interface HerringboneForm {
  roomWidth: string;
  roomHeight: string;
  tileLength: string;
  tileWidth: string;
  joint: string;
  angleDeg: '45' | '0';
  centerlineOffset: string;
  minCutPct: string;
  reservePct: string;
}

const TOOL10_EXAMPLE: HerringboneForm = {
  roomWidth: '4',
  roomHeight: '3',
  tileLength: '400',
  tileWidth: '100',
  joint: '0',
  angleDeg: '45',
  centerlineOffset: '0',
  minCutPct: '25',
  reservePct: '10',
};

const TOOL10_EMPTY: HerringboneForm = {
  ...TOOL10_EXAMPLE,
  roomWidth: '',
  roomHeight: '',
  tileLength: '',
  tileWidth: '',
};

function validateHerringboneForm(f: HerringboneForm, unit: UnitSystem): ValidationMap {
  const err: ValidationMap = {};
  const tU = unit === 'imperial' ? 'in' : 'mm';
  if (!parseNumberOrFraction(f.roomWidth, { label: 'Room width' }).ok) err.roomWidth = 'Valid width required.';
  if (!parseNumberOrFraction(f.roomHeight, { label: 'Room height' }).ok) err.roomHeight = 'Valid height required.';
  const tl = parseNumberOrFraction(f.tileLength, { label: 'Tile length' });
  const tw = parseNumberOrFraction(f.tileWidth, { label: 'Tile width' });
  const j = parseNumberOrFraction(f.joint, { label: 'Joint', allowZero: true });
  if (!tl.ok) err.tileLength = tl.error;
  if (!tw.ok) err.tileWidth = tw.error;
  if (!j.ok) err.joint = j.error;
  if (tl.ok && tw.ok && j.ok) {
    const mod = validateHerringboneModule(toMm(tl.value!, tU), toMm(tw.value!, tU), toMm(j.value!, tU));
    if (!mod.valid) err.tileLength = mod.error;
  }
  return err;
}

function computeHerringboneForm(f: HerringboneForm, unit: UnitSystem): HerringboneResult {
  const rU = unit === 'imperial' ? 'ft' : 'm';
  const tU = unit === 'imperial' ? 'in' : 'mm';
  return calculateHerringbone({
    roomWidthMm: toMm(parseNumberOrFraction(f.roomWidth).value!, rU),
    roomHeightMm: toMm(parseNumberOrFraction(f.roomHeight).value!, rU),
    tileLengthMm: toMm(parseNumberOrFraction(f.tileLength).value!, tU),
    tileWidthMm: toMm(parseNumberOrFraction(f.tileWidth).value!, tU),
    jointMm: toMm(parseNumberOrFraction(f.joint, { allowZero: true }).value ?? 0, tU),
    angleDeg: f.angleDeg === '45' ? 45 : 0,
    centerlineOffsetMm: toMm(parseNumberOrFraction(f.centerlineOffset, { allowZero: true }).value ?? 0, tU),
    minCutRatio: (parseNumberOrFraction(f.minCutPct, { allowZero: true }).value ?? 25) / 100,
    reservePct: parseNumberOrFraction(f.reservePct, { allowZero: true }).value ?? 10,
  });
}

function convertHerringboneForm(f: HerringboneForm, from: UnitSystem, to: UnitSystem): HerringboneForm {
  const rF = from === 'imperial' ? 'ft' : 'm';
  const rT = to === 'imperial' ? 'ft' : 'm';
  const tF = from === 'imperial' ? 'in' : 'mm';
  const tT = to === 'imperial' ? 'in' : 'mm';
  return {
    ...f,
    roomWidth: convertLengthString(f.roomWidth, rF, rT, 2),
    roomHeight: convertLengthString(f.roomHeight, rF, rT, 2),
    tileLength: convertLengthString(f.tileLength, tF, tT, 2),
    tileWidth: convertLengthString(f.tileWidth, tF, tT, 2),
    joint: convertLengthString(f.joint, tF, tT, 2),
    centerlineOffset: convertLengthString(f.centerlineOffset, tF, tT, 1),
  };
}

const HerringboneSvg: React.FC<{
  res: HerringboneResult;
  roomWmm: number;
  roomHmm: number;
  offsetMm: number;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ res, roomWmm, roomHmm, offsetMm, svgRef, compact = false }) => {
  const vbW = compact ? 320 : 540;
  const vbH = compact ? 200 : 320;
  const pad = 28;
  const scale = Math.min((vbW - pad * 2) / Math.max(roomWmm, 1), (vbH - pad * 2) / Math.max(roomHmm, 1));
  const rx = (vbW - roomWmm * scale) / 2;
  const ry = (vbH - roomHmm * scale) / 2;
  const rw = roomWmm * scale;
  const rh = roomHmm * scale;
  const centerX = rx + (roomWmm * 0.5 + offsetMm) * scale;

  return (
    <svg ref={svgRef} viewBox={`0 0 ${vbW} ${vbH}`} className="w-full max-w-[560px] h-auto" role="img" aria-label={`Herringbone layout showing ${res.fullTiles} full tiles and ${res.cutPieces} cut border pieces`}>
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <rect x={rx} y={ry} width={rw} height={rh} fill="#FAFBFD" stroke="#101828" strokeWidth="1.5" />
      {res.polygons.slice(0, 1200).map((poly, idx) => {
        const pts = poly.points.map((p) => `${(rx + p.x * scale).toFixed(2)},${(ry + p.y * scale).toFixed(2)}`).join(' ');
        const fill = poly.isFull ? '#D2A26E' : poly.isSmallCut ? '#FDE68A' : '#EEDDC4';
        return <polygon key={idx} points={pts} fill={fill} stroke="#7A5230" strokeWidth="0.65" />;
      })}
      {/* Centerline */}
      <line x1={centerX} y1={ry - 6} x2={centerX} y2={ry + rh + 6} stroke="#087B72" strokeDasharray="5 3" strokeWidth="1.4" />
    </svg>
  );
};

export const HerringbonePlannerTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<HerringboneForm, HerringboneResult>({
    slug: tool.slug,
    exampleUnit: 'metric',
    exampleForm: TOOL10_EXAMPLE,
    emptyForm: TOOL10_EMPTY,
    validate: validateHerringboneForm,
    compute: computeHerringboneForm,
    convertFormUnits: convertHerringboneForm,
    formatAnnouncement: (res) => `Herringbone layout: ${res.fullTiles} full tiles, ${res.cutPieces} cut border pieces (${res.stockNoReuse} total stock without reuse).`,
  });

  const { form, errors, unitSystem, result, submittedForm, submittedUnit } = state;
  const rU = unitSystem === 'imperial' ? 'ft' : 'm';
  const tU = unitSystem === 'imperial' ? 'in' : 'mm';
  const roomWmm = toMm(parseNumberOrFraction(submittedForm.roomWidth).value ?? 4, submittedUnit === 'imperial' ? 'ft' : 'm');
  const roomHmm = toMm(parseNumberOrFraction(submittedForm.roomHeight).value ?? 3, submittedUnit === 'imperial' ? 'ft' : 'm');
  const offMm = toMm(parseNumberOrFraction(submittedForm.centerlineOffset, { allowZero: true }).value ?? 0, submittedUnit === 'imperial' ? 'in' : 'mm');

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Boundary & herringbone module"
      onSubmit={state.handleSubmit}
      onLoadExample={state.loadExample}
      onReset={state.reset}
      onSaveDevice={state.saveDevice}
      onClearDevice={state.clearDevice}
      hasSavedDevice={state.hasSavedDevice}
      deviceStatusMsg={state.deviceStatusMsg}
      isStale={state.isStale}
      hasValidationError={state.hasValidationError}
      liveAnnouncement={state.liveAnnouncement}
      onNavigate={onNavigate}
      svgRef={svgRef}
      diagramTitle={`Herringbone layout (${result.moduleRatio}:1 module, ${submittedForm.angleDeg}°)`}
      diagramSvg={<HerringboneSvg res={result} roomWmm={roomWmm} roomHmm={roomHmm} offsetMm={offMm} svgRef={svgRef} />}
      diagramLegend={
        <div className="space-y-2 text-[12px] text-[#344054]">
          <div className="flex items-center gap-2"><span className="w-4 h-3 bg-[#D2A26E] border border-[#7A5230]" /><span>Full tile</span></div>
          <div className="flex items-center gap-2"><span className="w-4 h-3 bg-[#EEDDC4] border border-[#7A5230]" /><span>Border cut</span></div>
          <div className="flex items-center gap-2"><span className="w-4 h-3 bg-[#FDE68A] border border-[#7A5230]" /><span>Small corner tip</span></div>
          <div className="flex items-center gap-2"><span className="w-4 border-t-2 border-dashed border-[#087B72]" /><span>Centerline</span></div>
        </div>
      }
      diagramTextEquivalent={`Herringbone field ${formatNum(result.surfaceAreaSqM, 2)} m²: clipped polygon geometry yields ${result.fullTiles} full tiles and ${result.cutPieces} cut pieces (${result.stockNoReuse} stock without reuse); area-only cross-check is ${formatNum(result.areaEquivalents, 0)} equivalents (${result.areaBudgetWithReserve} with reserve).`}
      kpis={[
        { label: 'Full tiles', value: String(result.fullTiles) },
        { label: 'Border cut pieces', value: String(result.cutPieces) },
        { label: 'Clipped stock (no reuse)', value: `${result.stockNoReuse} tiles` },
        { label: 'Area cross-check', value: `${formatNum(result.areaEquivalents, 0)} eqv`, sublabel: `${result.areaBudgetWithReserve} w/ ${submittedForm.reservePct}%` },
      ]}
      assumptions={[
        `True perpendicular interlocking repeat (${result.moduleRatio}:1 module)`,
        `Clipped polygon area sum verified: ${formatNum(result.clippedTotalAreaSqM, 4)} m² vs ${formatNum(result.surfaceAreaSqM, 4)} m² room`,
        'Area-only reserve budget is separate from clipped no-reuse tile count',
      ]}
      breakdownTable={{
        headers: ['Check metric', 'Value'],
        rows: [
          ['Room area', `${formatNum(result.surfaceAreaSqM, 4)} m²`],
          ['Sum of clipped tile polygons', `${formatNum(result.clippedTotalAreaSqM, 4)} m²`],
          ['Single tile face area', `${formatNum(result.tileAreaSqM, 4)} m²`],
          ['Area-only tile equivalents', formatNum(result.areaEquivalents, 2)],
          ['Area-only budget (+reserve)', `${result.areaBudgetWithReserve} (cross-check only)`],
          ['Clipped full tiles', String(result.fullTiles)],
          ['Clipped cut border pieces', String(result.cutPieces)],
          ['Clipped stock (explicit no-reuse)', String(result.stockNoReuse)],
        ],
      }}
      pdfInputs={[
        { label: 'Room', value: `${form.roomWidth} × ${form.roomHeight} ${rU}` },
        { label: 'Tile module', value: `${form.tileLength} × ${form.tileWidth} ${tU} (${form.joint} ${tU} joint)` },
        { label: 'Angle / centerline offset', value: `${form.angleDeg}° / ${form.centerlineOffset} ${tU}` },
      ]}
      workedExampleDiagram={<HerringboneSvg res={computeHerringboneForm(TOOL10_EXAMPLE, 'metric')} roomWmm={4000} roomHmm={3000} offsetMm={0} compact />}
      formContent={
        <>
          <PairedInput label="Room (W × H)" valueA={form.roomWidth} valueB={form.roomHeight} onChangeA={(v) => state.updateForm((p) => ({ ...p, roomWidth: v }))} onChangeB={(v) => state.updateForm((p) => ({ ...p, roomHeight: v }))} unitA={rU} unitB={rU} ariaLabelA="Room width" ariaLabelB="Room height" errorA={errors.roomWidth} errorB={errors.roomHeight} />
          <PairedInput label="Tile module (L × W)" valueA={form.tileLength} valueB={form.tileWidth} onChangeA={(v) => state.updateForm((p) => ({ ...p, tileLength: v }))} onChangeB={(v) => state.updateForm((p) => ({ ...p, tileWidth: v }))} unitA={tU} unitB={tU} ariaLabelA="Tile length" ariaLabelB="Tile width" errorA={errors.tileLength} errorB={errors.tileWidth} />
          <UnitInput label="Grout joint" value={form.joint} onChange={(v) => state.updateForm((p) => ({ ...p, joint: v }))} unit={tU} error={errors.joint} />
          <SegmentedField
            label="Pattern angle"
            value={form.angleDeg}
            onChange={(v) => state.updateForm((p) => ({ ...p, angleDeg: v }))}
            options={[
              { value: '45', label: '45° classic' },
              { value: '0', label: '0°/90° straight' },
            ]}
          />
          <UnitInput label="Centerline offset" value={form.centerlineOffset} onChange={(v) => state.updateForm((p) => ({ ...p, centerlineOffset: v }))} unit={tU} />
          <UnitInput label="Area cross-check reserve" value={form.reservePct} onChange={(v) => state.updateForm((p) => ({ ...p, reservePct: v }))} unit="%" />
        </>
      }
    />
  );
};

// ============================================================================
// TOOL 11: Hexagon Tile Planner
// ============================================================================

interface HexagonForm {
  measureMode: HexMeasureMode;
  measureValue: string;
  orientation: HexOrientation;
  joint: string;
  surfaceWidth: string;
  surfaceHeight: string;
  offsetX: string;
  offsetY: string;
}

const TOOL11_EXAMPLE: HexagonForm = {
  measureMode: 'side',
  measureValue: '100',
  orientation: 'flat-top',
  joint: '0',
  surfaceWidth: '1000',
  surfaceHeight: '1000',
  offsetX: '0',
  offsetY: '0',
};

const TOOL11_EMPTY: HexagonForm = {
  ...TOOL11_EXAMPLE,
  measureValue: '',
  surfaceWidth: '',
  surfaceHeight: '',
};

function validateHexForm(f: HexagonForm): ValidationMap {
  const err: ValidationMap = {};
  if (!parseNumberOrFraction(f.measureValue, { label: 'Hex dimension' }).ok) err.measureValue = 'Valid dimension > 0 required.';
  if (!parseNumberOrFraction(f.surfaceWidth, { label: 'Surface width' }).ok) err.surfaceWidth = 'Valid width required.';
  if (!parseNumberOrFraction(f.surfaceHeight, { label: 'Surface height' }).ok) err.surfaceHeight = 'Valid height required.';
  if (!parseNumberOrFraction(f.joint, { label: 'Joint', allowZero: true }).ok) err.joint = 'Invalid joint.';
  return err;
}

function computeHexForm(f: HexagonForm, unit: UnitSystem): HexagonResult {
  const u = unit === 'imperial' ? 'in' : 'mm';
  const n = (s: string) => parseNumberOrFraction(s, { allowZero: true }).value ?? 0;
  return calculateHexagonLayout({
    measureMode: f.measureMode,
    measureValueMm: toMm(parseNumberOrFraction(f.measureValue).value!, u),
    orientation: f.orientation,
    jointMm: toMm(n(f.joint), u),
    surfaceWidthMm: toMm(parseNumberOrFraction(f.surfaceWidth).value!, u),
    surfaceHeightMm: toMm(parseNumberOrFraction(f.surfaceHeight).value!, u),
    offsetXMm: toMm(n(f.offsetX), u),
    offsetYMm: toMm(n(f.offsetY), u),
  });
}

function convertHexForm(f: HexagonForm, from: UnitSystem, to: UnitSystem): HexagonForm {
  const uF = from === 'imperial' ? 'in' : 'mm';
  const uT = to === 'imperial' ? 'in' : 'mm';
  return {
    ...f,
    measureValue: convertLengthString(f.measureValue, uF, uT, 2),
    joint: convertLengthString(f.joint, uF, uT, 2),
    surfaceWidth: convertLengthString(f.surfaceWidth, uF, uT, 2),
    surfaceHeight: convertLengthString(f.surfaceHeight, uF, uT, 2),
    offsetX: convertLengthString(f.offsetX, uF, uT, 2),
    offsetY: convertLengthString(f.offsetY, uF, uT, 2),
  };
}

const HexagonSvg: React.FC<{
  res: HexagonResult;
  surfWmm: number;
  surfHmm: number;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ res, surfWmm, surfHmm, svgRef, compact = false }) => {
  const vbW = compact ? 320 : 540;
  const vbH = compact ? 200 : 320;
  const pad = 26;
  const scale = Math.min((vbW - pad * 2) / Math.max(surfWmm, 1), (vbH - pad * 2) / Math.max(surfHmm, 1));
  const rx = (vbW - surfWmm * scale) / 2;
  const ry = (vbH - surfHmm * scale) / 2;

  return (
    <svg ref={svgRef} viewBox={`0 0 ${vbW} ${vbH}`} className="w-full max-w-[560px] h-auto" role="img" aria-label={`Hexagon honeycomb grid with ${res.wholeHexes} whole hexagons and ${res.cutHexes} edge cuts`}>
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <rect x={rx} y={ry} width={surfWmm * scale} height={surfHmm * scale} fill="#FAFBFD" stroke="#101828" strokeWidth="1.5" />
      {res.cells.slice(0, 1200).map((cell, idx) => {
        const pts = cell.points.map((p) => `${(rx + p.x * scale).toFixed(2)},${(ry + p.y * scale).toFixed(2)}`).join(' ');
        return (
          <polygon
            key={idx}
            points={pts}
            fill={cell.isFull ? '#9ED2C6' : '#E2E8F0'}
            stroke="#087B72"
            strokeWidth="0.8"
          />
        );
      })}
    </svg>
  );
};

export const HexagonPlannerTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<HexagonForm, HexagonResult>({
    slug: tool.slug,
    exampleUnit: 'metric',
    exampleForm: TOOL11_EXAMPLE,
    emptyForm: TOOL11_EMPTY,
    validate: validateHexForm,
    compute: computeHexForm,
    convertFormUnits: convertHexForm,
    formatAnnouncement: (res) => `Hexagon grid: ${res.wholeHexes} whole tiles, ${res.cutHexes} edge cuts, area lower bound ${res.areaLowerBoundTiles}.`,
  });

  const { form, errors, unitSystem, result, submittedForm, submittedUnit } = state;
  const u = unitSystem === 'imperial' ? 'in' : 'mm';
  const outU = submittedUnit === 'imperial' ? 'in' : 'mm';
  const surfWmm = toMm(parseNumberOrFraction(submittedForm.surfaceWidth).value ?? 1000, outU);
  const surfHmm = toMm(parseNumberOrFraction(submittedForm.surfaceHeight).value ?? 1000, outU);

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Hexagon geometry & grid"
      onSubmit={state.handleSubmit}
      onLoadExample={state.loadExample}
      onReset={state.reset}
      onSaveDevice={state.saveDevice}
      onClearDevice={state.clearDevice}
      hasSavedDevice={state.hasSavedDevice}
      deviceStatusMsg={state.deviceStatusMsg}
      isStale={state.isStale}
      hasValidationError={state.hasValidationError}
      liveAnnouncement={state.liveAnnouncement}
      onNavigate={onNavigate}
      svgRef={svgRef}
      diagramTitle={`Honeycomb grid (${submittedForm.orientation === 'flat-top' ? 'Flat-top' : 'Point-top'})`}
      diagramSvg={<HexagonSvg res={result} surfWmm={surfWmm} surfHmm={surfHmm} svgRef={svgRef} />}
      diagramLegend={
        <div className="space-y-2 text-[12px] text-[#344054]">
          <div className="flex items-center gap-2"><span className="w-4 h-3 bg-[#9ED2C6] border border-[#087B72]" /><span>Whole hexagon</span></div>
          <div className="flex items-center gap-2"><span className="w-4 h-3 bg-[#E2E8F0] border border-[#087B72]" /><span>Border cut piece</span></div>
        </div>
      }
      diagramTextEquivalent={`Hexagon side ${formatNum(fromMm(result.sideMm, outU), 2)} ${outU}, across flats ${formatNum(fromMm(result.acrossFlatsMm, outU), 3)} ${outU}, across points ${formatNum(fromMm(result.acrossPointsMm, outU), 2)} ${outU}. Clipped count: ${result.wholeHexes} whole + ${result.cutHexes} cuts; area lower bound: ${result.areaLowerBoundTiles}.`}
      kpis={[
        { label: 'Across flats / points', value: `${formatNum(fromMm(result.acrossFlatsMm, outU), 2)} / ${formatNum(fromMm(result.acrossPointsMm, outU), 1)} ${outU}` },
        { label: 'Whole hexagons', value: String(result.wholeHexes), sublabel: `Side: ${formatNum(fromMm(result.sideMm, outU), 2)} ${outU}` },
        { label: 'Clipped border cuts', value: String(result.cutHexes), sublabel: `Stock: ${result.stockNoReuse}` },
        { label: 'Area lower bound', value: `${result.areaLowerBoundTiles} tiles`, sublabel: `${formatNum(result.singleHexAreaMm2, 2)} mm²/hex` },
      ]}
      assumptions={[
        'Models regular equilateral hexagons only',
        'Spacing along edge normals = across_flats + grout_joint',
        `Clipped polygon area sum: ${formatNum(result.clippedTotalAreaSqM, 4)} m²`,
      ]}
      breakdownTable={{
        headers: ['Property', 'Value'],
        rows: [
          ['Side length (s)', `${formatNum(result.sideMm, 3)} mm`],
          ['Across flats (√3·s)', `${formatNum(result.acrossFlatsMm, 3)} mm`],
          ['Across points (2s)', `${formatNum(result.acrossPointsMm, 3)} mm`],
          ['Single hexagon area', `${formatNum(result.singleHexAreaMm2, 2)} mm²`],
          ['Surface area', `${formatNum(result.surfaceAreaSqM, 4)} m²`],
          ['Area-only lower bound', `${result.areaLowerBoundTiles} tiles`],
          ['Clipped whole hexagons', String(result.wholeHexes)],
          ['Clipped cut pieces', String(result.cutHexes)],
          ['Stock (explicit no-reuse)', String(result.stockNoReuse)],
        ],
      }}
      pdfInputs={[
        { label: 'Hex input', value: `${form.measureMode}: ${form.measureValue} ${u}` },
        { label: 'Orientation / joint', value: `${form.orientation} / ${form.joint} ${u}` },
        { label: 'Surface', value: `${form.surfaceWidth} × ${form.surfaceHeight} ${u}` },
      ]}
      workedExampleDiagram={<HexagonSvg res={computeHexForm(TOOL11_EXAMPLE, 'metric')} surfWmm={1000} surfHmm={1000} compact />}
      formContent={
        <>
          <SelectField
            label="Measured hex span"
            value={form.measureMode}
            onChange={(v) => state.updateForm((p) => ({ ...p, measureMode: v as HexMeasureMode }))}
            options={[
              { value: 'side', label: 'Side length (s)' },
              { value: 'across-flats', label: 'Across flats (flat-to-flat)' },
              { value: 'across-points', label: 'Across points (tip-to-tip)' },
            ]}
          />
          <UnitInput label="Hexagon measurement" value={form.measureValue} onChange={(v) => state.updateForm((p) => ({ ...p, measureValue: v }))} unit={u} error={errors.measureValue} />
          <SegmentedField
            label="Orientation"
            value={form.orientation}
            onChange={(v) => state.updateForm((p) => ({ ...p, orientation: v }))}
            options={[
              { value: 'flat-top', label: 'Flat-top' },
              { value: 'point-top', label: 'Point-top' },
            ]}
          />
          <UnitInput label="Grout joint" value={form.joint} onChange={(v) => state.updateForm((p) => ({ ...p, joint: v }))} unit={u} error={errors.joint} />
          <PairedInput label="Surface (W × H)" valueA={form.surfaceWidth} valueB={form.surfaceHeight} onChangeA={(v) => state.updateForm((p) => ({ ...p, surfaceWidth: v }))} onChangeB={(v) => state.updateForm((p) => ({ ...p, surfaceHeight: v }))} unitA={u} unitB={u} ariaLabelA="Surface width" ariaLabelB="Surface height" errorA={errors.surfaceWidth} errorB={errors.surfaceHeight} />
          <PairedInput label="Grid offset (X / Y)" valueA={form.offsetX} valueB={form.offsetY} onChangeA={(v) => state.updateForm((p) => ({ ...p, offsetX: v }))} onChangeB={(v) => state.updateForm((p) => ({ ...p, offsetY: v }))} unitA={u} unitB={u} ariaLabelA="Offset X" ariaLabelB="Offset Y" separator="/" />
        </>
      }
    />
  );
};

// ============================================================================
// TOOL 12: Subway Tile Planner
// ============================================================================

interface SubwayForm {
  wallWidth: string;
  wallHeight: string;
  tileLength: string;
  tileHeight: string;
  joint: string;
  offsetMode: SubwayOffsetMode;
  firstRowShift: string;
  minCut: string;
}

const TOOL12_EXAMPLE: SubwayForm = {
  wallWidth: '60',
  wallHeight: '12',
  tileLength: '6',
  tileHeight: '3',
  joint: '0',
  offsetMode: '1/2',
  firstRowShift: '0',
  minCut: '1',
};

const TOOL12_EMPTY: SubwayForm = {
  ...TOOL12_EXAMPLE,
  wallWidth: '',
  wallHeight: '',
  tileLength: '',
  tileHeight: '',
};

function validateSubwayForm(f: SubwayForm): ValidationMap {
  const err: ValidationMap = {};
  if (!parseNumberOrFraction(f.wallWidth, { label: 'Wall width' }).ok) err.wallWidth = 'Valid width required.';
  if (!parseNumberOrFraction(f.wallHeight, { label: 'Wall height' }).ok) err.wallHeight = 'Valid height required.';
  if (!parseNumberOrFraction(f.tileLength, { label: 'Tile length' }).ok) err.tileLength = 'Valid tile length required.';
  if (!parseNumberOrFraction(f.tileHeight, { label: 'Tile height' }).ok) err.tileHeight = 'Valid tile height required.';
  if (!parseNumberOrFraction(f.joint, { label: 'Joint', allowZero: true }).ok) err.joint = 'Invalid joint.';
  return err;
}

function computeSubwayForm(f: SubwayForm, unit: UnitSystem): SubwayResult {
  const u = unit === 'imperial' ? 'in' : 'mm';
  const n = (s: string) => parseNumberOrFraction(s, { allowZero: true }).value ?? 0;
  return calculateSubwayLayout({
    wallWidthMm: toMm(parseNumberOrFraction(f.wallWidth).value!, u),
    wallHeightMm: toMm(parseNumberOrFraction(f.wallHeight).value!, u),
    tileLengthMm: toMm(parseNumberOrFraction(f.tileLength).value!, u),
    tileHeightMm: toMm(parseNumberOrFraction(f.tileHeight).value!, u),
    jointMm: toMm(n(f.joint), u),
    offsetMode: f.offsetMode,
    firstRowShiftMm: toMm(n(f.firstRowShift), u),
    minCutMm: toMm(n(f.minCut), u),
  });
}

function convertSubwayForm(f: SubwayForm, from: UnitSystem, to: UnitSystem): SubwayForm {
  const uF = from === 'imperial' ? 'in' : 'mm';
  const uT = to === 'imperial' ? 'in' : 'mm';
  return {
    ...f,
    wallWidth: convertLengthString(f.wallWidth, uF, uT, 2),
    wallHeight: convertLengthString(f.wallHeight, uF, uT, 2),
    tileLength: convertLengthString(f.tileLength, uF, uT, 2),
    tileHeight: convertLengthString(f.tileHeight, uF, uT, 2),
    joint: convertLengthString(f.joint, uF, uT, 2),
    firstRowShift: convertLengthString(f.firstRowShift, uF, uT, 2),
    minCut: convertLengthString(f.minCut, uF, uT, 2),
  };
}

const SubwayElevationSvg: React.FC<{
  res: SubwayResult;
  wallWmm: number;
  wallHmm: number;
  unit: UnitSystem;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ res, wallWmm, wallHmm, unit, svgRef, compact = false }) => {
  const u = unit === 'imperial' ? 'in' : 'mm';
  const vbW = compact ? 330 : 540;
  const vbH = compact ? 160 : 260;
  const pad = 28;
  const scale = Math.min((vbW - pad * 2) / Math.max(wallWmm, 1), (vbH - pad * 2) / Math.max(wallHmm, 1));
  const rx = (vbW - wallWmm * scale) / 2;
  const ry = (vbH - wallHmm * scale) / 2;

  return (
    <svg ref={svgRef} viewBox={`0 0 ${vbW} ${vbH}`} className="w-full max-w-[560px] h-auto" role="img" aria-label={`Subway tile elevation showing ${res.rowCount} rows, ${res.fullTiles} full tiles, and ${res.cutPieces} cuts`}>
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <rect x={rx} y={ry} width={wallWmm * scale} height={wallHmm * scale} fill="#F1F5F9" stroke="#344054" strokeWidth="1.2" />
      {res.rows.slice(0, 60).map((row) =>
        row.pieces.map((p, idx) => {
          const cx = rx + p.xMm * scale;
          const cy = ry + ((row.row - 1) * (p.hMm + 0)) * scale; // exact y from row pieces:
          // Actually compute exact y from bottom/top using row height:
          const rowY = ry + row.pieces[0].yMm * scale;
          return (
            <g key={`${row.row}-${idx}`}>
              <rect
                x={cx}
                y={rowY}
                width={p.wMm * scale}
                height={p.hMm * scale}
                fill={p.isFull ? '#F8FAFC' : p.isNarrow ? '#FDE68A' : '#9ED2C6'}
                stroke="#475467"
                strokeWidth="0.9"
              />
              {!compact && !p.isFull && p.wMm * scale > 18 && (
                <text x={cx + (p.wMm * scale) / 2} y={rowY + (p.hMm * scale) / 2 + 3} textAnchor="middle" fontSize="8" fill="#101828">
                  {formatNum(fromMm(p.wMm, u), 1)}
                </text>
              )}
              {void cy}
            </g>
          );
        })
      )}
    </svg>
  );
};

export const SubwayPlannerTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<SubwayForm, SubwayResult>({
    slug: tool.slug,
    exampleUnit: 'imperial',
    exampleForm: TOOL12_EXAMPLE,
    emptyForm: TOOL12_EMPTY,
    validate: validateSubwayForm,
    compute: computeSubwayForm,
    convertFormUnits: convertSubwayForm,
    formatAnnouncement: (res) => `${res.rowCount} rows, ${res.fullTiles} full tiles, ${res.cutPieces} cut pieces (${res.stockNoReuse} stock without reuse).`,
  });

  const { form, errors, unitSystem, result, submittedForm, submittedUnit } = state;
  const u = unitSystem === 'imperial' ? 'in' : 'mm';
  const outU = submittedUnit === 'imperial' ? 'in' : 'mm';
  const wallWmm = toMm(parseNumberOrFraction(submittedForm.wallWidth).value ?? 60, outU);
  const wallHmm = toMm(parseNumberOrFraction(submittedForm.wallHeight).value ?? 12, outU);

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Wall & running bond offset"
      onSubmit={state.handleSubmit}
      onLoadExample={state.loadExample}
      onReset={state.reset}
      onSaveDevice={state.saveDevice}
      onClearDevice={state.clearDevice}
      hasSavedDevice={state.hasSavedDevice}
      deviceStatusMsg={state.deviceStatusMsg}
      isStale={state.isStale}
      hasValidationError={state.hasValidationError}
      liveAnnouncement={state.liveAnnouncement}
      onNavigate={onNavigate}
      svgRef={svgRef}
      diagramTitle={`Subway wall elevation (${submittedForm.offsetMode} offset)`}
      diagramSvg={<SubwayElevationSvg res={result} wallWmm={wallWmm} wallHmm={wallHmm} unit={submittedUnit} svgRef={svgRef} />}
      diagramLegend={
        <div className="space-y-2 text-[12px] text-[#344054]">
          <div className="flex items-center gap-2"><span className="w-4 h-3 bg-[#F8FAFC] border border-[#475467]" /><span>Full subway tile</span></div>
          <div className="flex items-center gap-2"><span className="w-4 h-3 bg-[#9ED2C6] border border-[#475467]" /><span>Cut end piece</span></div>
          <div className="flex items-center gap-2"><span className="w-4 h-3 bg-[#FDE68A] border border-[#475467]" /><span>Short cut (&lt; min)</span></div>
        </div>
      }
      diagramTextEquivalent={`${result.rowCount} rows (${result.cycleLength}-row cycle): ${result.fullTiles} full tiles and ${result.cutPieces} cut pieces (${result.stockNoReuse} stock without reuse).`}
      kpis={[
        { label: 'Rows (cycle)', value: `${result.rowCount} rows`, sublabel: `${result.cycleLength}-row repeat` },
        { label: 'Full tiles', value: String(result.fullTiles) },
        { label: 'End / cut pieces', value: String(result.cutPieces) },
        { label: 'Stock (no reuse)', value: `${result.stockNoReuse} tiles` },
      ]}
      warnings={result.narrowCount > 0 ? [`${result.narrowCount} cut piece(s) are narrower than your minimum cut threshold.`] : []}
      assumptions={[
        'Pitch includes grout joint width',
        'Stock count assumes explicit no-reuse (1 cut piece = 1 whole tile)',
        'Verify manufacturer maximum offset (e.g., 1/3 max on long bowed tiles)',
      ]}
      breakdownTable={{
        headers: ['Row', 'Starter piece', 'Full tiles', 'End piece', 'Cuts in row'],
        rows: result.rows.map((r) => [
          `Row ${r.row}`,
          `${formatNum(fromMm(r.starterMm, outU), 2)} ${outU}`,
          String(r.fullCount),
          `${formatNum(fromMm(r.endMm, outU), 2)} ${outU}`,
          String(r.cutCount),
        ]),
      }}
      pdfInputs={[
        { label: 'Wall (W × H)', value: `${form.wallWidth} × ${form.wallHeight} ${u}` },
        { label: 'Tile (L × H) / joint', value: `${form.tileLength} × ${form.tileHeight} ${u} (${form.joint} ${u})` },
        { label: 'Offset fraction', value: `${form.offsetMode} running bond` },
      ]}
      workedExampleDiagram={<SubwayElevationSvg res={computeSubwayForm(TOOL12_EXAMPLE, 'imperial')} wallWmm={toMm(60, 'in')} wallHmm={toMm(12, 'in')} unit="imperial" compact />}
      formContent={
        <>
          <PairedInput label="Wall (W × H)" valueA={form.wallWidth} valueB={form.wallHeight} onChangeA={(v) => state.updateForm((p) => ({ ...p, wallWidth: v }))} onChangeB={(v) => state.updateForm((p) => ({ ...p, wallHeight: v }))} unitA={u} unitB={u} ariaLabelA="Wall width" ariaLabelB="Wall height" errorA={errors.wallWidth} errorB={errors.wallHeight} />
          <PairedInput label="Tile (L × H)" valueA={form.tileLength} valueB={form.tileHeight} onChangeA={(v) => state.updateForm((p) => ({ ...p, tileLength: v }))} onChangeB={(v) => state.updateForm((p) => ({ ...p, tileHeight: v }))} unitA={u} unitB={u} ariaLabelA="Tile length" ariaLabelB="Tile height" errorA={errors.tileLength} errorB={errors.tileHeight} />
          <UnitInput label="Grout joint" value={form.joint} onChange={(v) => state.updateForm((p) => ({ ...p, joint: v }))} unit={u} error={errors.joint} />
          <SelectField
            label="Running bond offset"
            value={form.offsetMode}
            onChange={(v) => state.updateForm((p) => ({ ...p, offsetMode: v as SubwayOffsetMode }))}
            options={[
              { value: '1/2', label: '1/2 brick offset (2-row cycle)' },
              { value: '1/3', label: '1/3 offset (3-row cycle)' },
              { value: '1/4', label: '1/4 offset (4-row cycle)' },
            ]}
          />
          <UnitInput label="First row shift" value={form.firstRowShift} onChange={(v) => state.updateForm((p) => ({ ...p, firstRowShift: v }))} unit={u} />
          <UnitInput label="Min cut alert" value={form.minCut} onChange={(v) => state.updateForm((p) => ({ ...p, minCut: v }))} unit={u} />
        </>
      }
    />
  );
};

// ============================================================================
// TOOL 23: Tile Pattern Generator
// ============================================================================

interface PatternForm {
  motifSize: number;
  motifCells: string[][];
  palette: PaletteColor[];
  rotationDeg: 0 | 90 | 180 | 270;
  mirrorX: boolean;
  mirrorY: boolean;
  fieldCols: string;
  fieldRows: string;
  tileSize: string;
}

const TOOL23_EXAMPLE: PatternForm = {
  motifSize: 2,
  motifCells: [
    ['teal', 'ivory'],
    ['ivory', 'teal'],
  ],
  palette: [
    { id: 'teal', name: 'Teal', hex: '#087B72', pricePerTile: 3 },
    { id: 'ivory', name: 'Ivory', hex: '#F3EFE6', pricePerTile: 3 },
    { id: 'slate', name: 'Slate', hex: '#475467', pricePerTile: 3 },
    { id: 'ochre', name: 'Ochre', hex: '#D2A26E', pricePerTile: 3 },
  ],
  rotationDeg: 0,
  mirrorX: false,
  mirrorY: false,
  fieldCols: '7',
  fieldRows: '5',
  tileSize: '150',
};

const TOOL23_EMPTY: PatternForm = {
  ...TOOL23_EXAMPLE,
  motifCells: [
    ['ivory', 'ivory'],
    ['ivory', 'ivory'],
  ],
  fieldCols: '4',
  fieldRows: '4',
};

function validatePatternForm(f: PatternForm): ValidationMap {
  const err: ValidationMap = {};
  if (!parseNumberOrFraction(f.fieldCols, { label: 'Field columns', integerOnly: true, min: 1, max: 60 }).ok) err.fieldCols = '1–60 integer required.';
  if (!parseNumberOrFraction(f.fieldRows, { label: 'Field rows', integerOnly: true, min: 1, max: 60 }).ok) err.fieldRows = '1–60 integer required.';
  if (!parseNumberOrFraction(f.tileSize, { label: 'Tile size' }).ok) err.tileSize = 'Positive size required.';
  return err;
}

function computePatternForm(f: PatternForm, unit: UnitSystem): TilePatternResult {
  const u = unit === 'imperial' ? 'in' : 'mm';
  return generateTilePattern({
    motifSize: f.motifSize,
    motifCells: f.motifCells,
    palette: f.palette,
    rotationDeg: f.rotationDeg,
    mirrorX: f.mirrorX,
    mirrorY: f.mirrorY,
    fieldCols: parseNumberOrFraction(f.fieldCols, { integerOnly: true }).value!,
    fieldRows: parseNumberOrFraction(f.fieldRows, { integerOnly: true }).value!,
    tileSizeMm: toMm(parseNumberOrFraction(f.tileSize).value!, u),
  });
}

function convertPatternForm(f: PatternForm, from: UnitSystem, to: UnitSystem): PatternForm {
  const uF = from === 'imperial' ? 'in' : 'mm';
  const uT = to === 'imperial' ? 'in' : 'mm';
  return { ...f, tileSize: convertLengthString(f.tileSize, uF, uT, 2) };
}

const PatternGridSvg: React.FC<{
  res: TilePatternResult;
  palette: PaletteColor[];
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ res, palette, svgRef, compact = false }) => {
  const rows = res.fieldGrid.length;
  const cols = rows > 0 ? res.fieldGrid[0].length : 1;
  const vbW = compact ? 320 : 540;
  const vbH = compact ? 185 : 290;
  const availW = compact ? vbW - 30 : vbW - 165;
  const availH = vbH - 36;
  const cell = Math.min(availW / cols, availH / rows);
  const gx = 20;
  const gy = (vbH - cell * rows) / 2;
  const colorMap = new Map(palette.map((p) => [p.id, p]));

  return (
    <svg ref={svgRef} viewBox={`0 0 ${vbW} ${vbH}`} className="w-full max-w-[560px] h-auto" role="img" aria-label={`Repeating tile pattern across ${cols} by ${rows} grid (${res.totalCells} cells)`}>
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      {res.fieldGrid.map((row, r) =>
        row.map((cid, c) => {
          const colObj = colorMap.get(cid);
          return (
            <rect
              key={`${r}-${c}`}
              x={gx + c * cell}
              y={gy + r * cell}
              width={cell}
              height={cell}
              fill={colObj?.hex || '#E2E8F0'}
              stroke="#344054"
              strokeWidth="0.6"
            />
          );
        })
      )}
      {!compact && (
        <g transform={`translate(${gx + cols * cell + 16}, ${gy + 8})`}>
          <text x="0" y="0" fontSize="11" fontWeight="700" fill="#101828">Color legend</text>
          {res.colorCounts.map((cc, idx) => (
            <g key={cc.id} transform={`translate(0, ${16 + idx * 22})`}>
              <rect x="0" y="-10" width="13" height="13" rx="2" fill={cc.hex} stroke="#344054" strokeWidth="0.7" />
              <text x="19" y="0" fontSize="10.5" fill="#101828">{cc.name}: {cc.count} ({cc.sharePct}%)</text>
            </g>
          ))}
        </g>
      )}
    </svg>
  );
};

export const TilePatternGeneratorTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [activeColorId, setActiveColorId] = useState('teal');
  const [history, setHistory] = useState<string[][][]>([]);
  const [future, setFuture] = useState<string[][][]>([]);

  const state = useToolState<PatternForm, TilePatternResult>({
    slug: tool.slug,
    exampleUnit: 'metric',
    exampleForm: TOOL23_EXAMPLE,
    emptyForm: TOOL23_EMPTY,
    validate: validatePatternForm,
    compute: computePatternForm,
    convertFormUnits: convertPatternForm,
    formatAnnouncement: (res) => `Pattern grid: ${res.totalCells} total cells across ${res.uniqueColorsUsed} colors.`,
  });

  const { form, errors, unitSystem, result } = state;
  const u = unitSystem === 'imperial' ? 'in' : 'mm';

  const paintCell = (r: number, c: number) => {
    setHistory((h) => [...h.slice(-20), form.motifCells]);
    setFuture([]);
    state.updateForm((p) => ({
      ...p,
      motifCells: p.motifCells.map((row, ri) => row.map((cell, ci) => (ri === r && ci === c ? activeColorId : cell))),
    }));
  };

  const handleUndo = () => {
    if (!history.length) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [form.motifCells, ...f]);
    state.updateForm((p) => ({ ...p, motifCells: prev, motifSize: prev.length }));
  };

  const handleRedo = () => {
    if (!future.length) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, form.motifCells]);
    state.updateForm((p) => ({ ...p, motifCells: next, motifSize: next.length }));
  };

  const changeMotifSize = (size: number) => {
    setHistory((h) => [...h.slice(-20), form.motifCells]);
    const nextCells = Array.from({ length: size }, (_, r) =>
      Array.from({ length: size }, (__, c) => form.motifCells[r]?.[c] ?? ( (r + c) % 2 === 0 ? 'teal' : 'ivory' ))
    );
    state.updateForm((p) => ({ ...p, motifSize: size, motifCells: nextCells }));
  };

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Motif editor & grid"
      onSubmit={state.handleSubmit}
      onLoadExample={state.loadExample}
      onReset={state.reset}
      onSaveDevice={state.saveDevice}
      onClearDevice={state.clearDevice}
      hasSavedDevice={state.hasSavedDevice}
      deviceStatusMsg={state.deviceStatusMsg}
      isStale={state.isStale}
      hasValidationError={state.hasValidationError}
      liveAnnouncement={state.liveAnnouncement}
      onNavigate={onNavigate}
      svgRef={svgRef}
      diagramTitle={`Repeating field (${form.fieldCols} × ${form.fieldRows} cells)`}
      diagramSvg={<PatternGridSvg res={result} palette={form.palette} svgRef={svgRef} />}
      diagramTextEquivalent={`Tiled motif across ${result.totalCells} cells: ${result.colorCounts.map((c) => `${c.name} ${c.count}`).join(', ')}.`}
      kpis={[
        { label: 'Repeat size', value: `${form.motifSize} × ${form.motifSize}` },
        { label: 'Total grid cells', value: String(result.totalCells) },
        { label: 'Unique colors', value: String(result.uniqueColorsUsed) },
        { label: 'Estimated tile cost', value: formatCurrency(result.totalCost) },
      ]}
      assumptions={[
        'Design inventory in whole cells; does not model physical wall-edge cut optimization',
        'Partial repeats at right and bottom edges are cropped cleanly and counted by cell',
      ]}
      breakdownTable={{
        headers: ['Color ID', 'Name', 'Tile count', 'Share %', 'Subtotal'],
        rows: result.colorCounts.map((c) => [c.id, c.name, String(c.count), `${c.sharePct}%`, formatCurrency(c.cost)]),
      }}
      onDownloadJson={() => downloadJson({ motifSize: form.motifSize, motifCells: form.motifCells, palette: form.palette, fieldCols: form.fieldCols, fieldRows: form.fieldRows }, 'tile-pattern-project.json')}
      pdfInputs={[
        { label: 'Motif repeat', value: `${form.motifSize} × ${form.motifSize} (rot ${form.rotationDeg}°)` },
        { label: 'Field dimensions', value: `${form.fieldCols} cols × ${form.fieldRows} rows (${form.tileSize} ${u} tile)` },
      ]}
      workedExampleDiagram={<PatternGridSvg res={computePatternForm(TOOL23_EXAMPLE, 'metric')} palette={TOOL23_EXAMPLE.palette} compact />}
      formContent={
        <>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#101828]">Palette brush &amp; names</span>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={handleUndo} disabled={!history.length} aria-label="Undo motif edit" className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded border border-[#DCE3E8] disabled:opacity-35 cursor-pointer"><Undo2 className="w-4 h-4" aria-hidden="true" /></button>
                <button type="button" onClick={handleRedo} disabled={!future.length} aria-label="Redo motif edit" className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded border border-[#DCE3E8] disabled:opacity-35 cursor-pointer"><Redo2 className="w-4 h-4" aria-hidden="true" /></button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 min-w-0">
              {form.palette.map((c, idx) => (
                <div key={c.id} className={`flex items-center gap-1.5 p-1.5 rounded-[6px] border min-w-0 ${activeColorId === c.id ? 'border-[#087B72] bg-[#E6F4F3]' : 'border-[#DCE3E8]'}`}>
                  <button
                    type="button"
                    aria-label={`Select ${c.name} brush`}
                    onClick={() => setActiveColorId(c.id)}
                    className="w-9 h-9 rounded border border-[#344054] shrink-0 cursor-pointer"
                    style={{ backgroundColor: c.hex }}
                  />
                  <input
                    type="text"
                    aria-label={`Color ${idx + 1} name`}
                    value={c.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      state.updateForm((p) => ({ ...p, palette: p.palette.map((x, i) => (i === idx ? { ...x, name: val } : x)) }));
                    }}
                    className="w-full min-w-0 text-[16px] sm:text-[13px] bg-transparent focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#101828]">Repeat motif ({form.motifSize} × {form.motifSize})</span>
              <select
                aria-label="Motif repeat size"
                value={form.motifSize}
                onChange={(e) => changeMotifSize(Number(e.target.value))}
                className="h-11 px-2.5 rounded border border-[#DCE3E8] text-[16px] sm:text-[13px] bg-white"
              >
                <option value={2}>2 × 2</option>
                <option value={3}>3 × 3</option>
                <option value={4}>4 × 4</option>
              </select>
            </div>
            <div className="inline-grid gap-1.5 p-2 bg-[#F8FAFC] border border-[#DCE3E8] rounded-[8px]" style={{ gridTemplateColumns: `repeat(${form.motifSize}, minmax(0, 1fr))` }}>
              {form.motifCells.map((row, r) =>
                row.map((cid, c) => {
                  const colObj = form.palette.find((p) => p.id === cid);
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => paintCell(r, c)}
                      aria-label={`Motif row ${r + 1} col ${c + 1}: ${colObj?.name || cid}`}
                      className="w-11 h-11 rounded-[4px] border border-[#344054] cursor-pointer"
                      style={{ backgroundColor: colObj?.hex || '#E2E8F0' }}
                    />
                  );
                })
              )}
            </div>
          </div>

          <SelectField
            label="Motif rotation"
            value={String(form.rotationDeg)}
            onChange={(v) => state.updateForm((p) => ({ ...p, rotationDeg: Number(v) as 0 | 90 | 180 | 270 }))}
            options={[
              { value: '0', label: '0° (as drawn)' },
              { value: '90', label: '90° clockwise' },
              { value: '180', label: '180°' },
              { value: '270', label: '270° clockwise' },
            ]}
          />
          <div className="flex items-center gap-4 text-[13px] text-[#344054]">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={form.mirrorX} onChange={(e) => state.updateForm((p) => ({ ...p, mirrorX: e.target.checked }))} className="w-4 h-4 accent-[#087B72]" />
              <span>Mirror X</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={form.mirrorY} onChange={(e) => state.updateForm((p) => ({ ...p, mirrorY: e.target.checked }))} className="w-4 h-4 accent-[#087B72]" />
              <span>Mirror Y</span>
            </label>
          </div>
          <PairedInput label="Field (Cols × Rows)" valueA={form.fieldCols} valueB={form.fieldRows} onChangeA={(v) => state.updateForm((p) => ({ ...p, fieldCols: v }))} onChangeB={(v) => state.updateForm((p) => ({ ...p, fieldRows: v }))} unitA="cols" unitB="rows" ariaLabelA="Field columns" ariaLabelB="Field rows" errorA={errors.fieldCols} errorB={errors.fieldRows} />
          <UnitInput label="Tile module size" value={form.tileSize} onChange={(v) => state.updateForm((p) => ({ ...p, tileSize: v }))} unit={u} error={errors.tileSize} />
        </>
      }
    />
  );
};
