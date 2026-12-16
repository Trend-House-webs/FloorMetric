import React, { useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ToolDefinition, ValidationMap } from '../lib/types';
import {
  KG_PER_LB,
  UnitSystem,
  convertAreaString,
  convertLengthString,
  formatCurrency,
  formatNum,
  fromMm,
  fromSqM,
  parseNumberOrFraction,
  toMm,
  toSqM,
} from '../lib/units';
import { useToolState } from '../lib/useToolState';
import { ToolShell } from '../components/ToolShell';
import { PairedInput, SegmentedField, SelectField, UnitInput } from '../components/FormControls';
import {
  AdhesiveCalcResult,
  BacksplashResult,
  GroutCalcResult,
  TileCalcResult,
  TileCostResult,
  calculateAdhesive,
  calculateBacksplash,
  calculateGrout,
  calculateTileCost,
  calculateTiles,
} from '../engines/tileCalcEngines';
import { loadProjectFromDevice, saveProjectToDevice } from '../lib/export';

interface CommonToolProps {
  tool: ToolDefinition;
  onNavigate?: (path: string) => void;
}

// ============================================================================
// TOOL 03: Tile Calculator
// ============================================================================

interface TileCalcForm {
  surfaceType: 'floor' | 'wall';
  surfaceLength: string;
  surfaceWidth: string;
  openingsArea: string;
  tileLength: string;
  tileWidth: string;
  joint: string;
  reservePct: string;
  tilesPerBox: string;
  pricingMode: 'per-tile' | 'per-box';
  priceValue: string;
}

const TOOL03_EXAMPLE: TileCalcForm = {
  surfaceType: 'floor',
  surfaceLength: '12',
  surfaceWidth: '10',
  openingsArea: '0',
  tileLength: '12',
  tileWidth: '12',
  joint: '0',
  reservePct: '10',
  tilesPerBox: '10',
  pricingMode: 'per-tile',
  priceValue: '3',
};

const TOOL03_EMPTY: TileCalcForm = {
  ...TOOL03_EXAMPLE,
  surfaceLength: '',
  surfaceWidth: '',
  tileLength: '',
  tileWidth: '',
  tilesPerBox: '',
  priceValue: '0',
};

function validateTileCalcForm(f: TileCalcForm, unit: UnitSystem): ValidationMap {
  const err: ValidationMap = {};
  const sU = unit === 'imperial' ? 'ft' : 'm';
  const sL = parseNumberOrFraction(f.surfaceLength, { label: 'Length', allowFeetInches: true });
  const sW = parseNumberOrFraction(f.surfaceWidth, { label: 'Width', allowFeetInches: true });
  if (!sL.ok) err.surfaceLength = sL.error;
  if (!sW.ok) err.surfaceWidth = sW.error;

  const open = parseNumberOrFraction(f.openingsArea, { label: 'Openings', allowZero: true });
  if (!open.ok) err.openingsArea = open.error;
  else if (sL.ok && sW.ok) {
    const grossSqM = (toMm(sL.value!, sU) * toMm(sW.value!, sU)) / 1_000_000;
    const openSqM = toSqM(open.value!, unit === 'imperial' ? 'sq_ft' : 'sq_m');
    if (openSqM >= grossSqM) err.openingsArea = 'Openings cannot equal or exceed surface area.';
  }

  if (!parseNumberOrFraction(f.tileLength, { label: 'Tile length' }).ok) err.tileLength = 'Valid tile length required.';
  if (!parseNumberOrFraction(f.tileWidth, { label: 'Tile width' }).ok) err.tileWidth = 'Valid tile width required.';
  if (!parseNumberOrFraction(f.joint, { label: 'Grout joint', allowZero: true }).ok) err.joint = 'Invalid joint.';
  if (!parseNumberOrFraction(f.reservePct, { label: 'Reserve %', allowZero: true, max: 100 }).ok) err.reservePct = 'Invalid reserve.';
  if (!parseNumberOrFraction(f.tilesPerBox, { label: 'Tiles per box', integerOnly: true, min: 1 }).ok) err.tilesPerBox = 'Must be whole integer ≥ 1.';
  if (!parseNumberOrFraction(f.priceValue, { label: 'Price', allowZero: true }).ok) err.priceValue = 'Invalid price.';
  return err;
}

function computeTileCalcForm(f: TileCalcForm, unit: UnitSystem): TileCalcResult {
  const sU = unit === 'imperial' ? 'ft' : 'm';
  const tU = unit === 'imperial' ? 'in' : 'mm';
  const aU = unit === 'imperial' ? 'sq_ft' : 'sq_m';
  return calculateTiles({
    surfaceType: f.surfaceType,
    surfaceLengthMm: toMm(parseNumberOrFraction(f.surfaceLength, { allowFeetInches: true }).value!, sU),
    surfaceWidthMm: toMm(parseNumberOrFraction(f.surfaceWidth, { allowFeetInches: true }).value!, sU),
    openingsAreaSqM: toSqM(parseNumberOrFraction(f.openingsArea, { allowZero: true }).value ?? 0, aU),
    tileLengthMm: toMm(parseNumberOrFraction(f.tileLength).value!, tU),
    tileWidthMm: toMm(parseNumberOrFraction(f.tileWidth).value!, tU),
    jointMm: toMm(parseNumberOrFraction(f.joint, { allowZero: true }).value ?? 0, tU),
    reservePct: parseNumberOrFraction(f.reservePct, { allowZero: true }).value ?? 0,
    tilesPerBox: parseNumberOrFraction(f.tilesPerBox, { integerOnly: true }).value!,
    pricingMode: f.pricingMode,
    priceValue: parseNumberOrFraction(f.priceValue, { allowZero: true }).value ?? 0,
  });
}

function convertTileCalcForm(f: TileCalcForm, from: UnitSystem, to: UnitSystem): TileCalcForm {
  const sF = from === 'imperial' ? 'ft' : 'm';
  const sT = to === 'imperial' ? 'ft' : 'm';
  const tF = from === 'imperial' ? 'in' : 'mm';
  const tT = to === 'imperial' ? 'in' : 'mm';
  const aF = from === 'imperial' ? 'sq_ft' : 'sq_m';
  const aT = to === 'imperial' ? 'sq_ft' : 'sq_m';
  return {
    ...f,
    surfaceLength: convertLengthString(f.surfaceLength, sF, sT, 2),
    surfaceWidth: convertLengthString(f.surfaceWidth, sF, sT, 2),
    openingsArea: convertAreaString(f.openingsArea, aF, aT, 2),
    tileLength: convertLengthString(f.tileLength, tF, tT, 1),
    tileWidth: convertLengthString(f.tileWidth, tF, tT, 1),
    joint: convertLengthString(f.joint, tF, tT, 2),
  };
}

const TileGridPreviewSvg: React.FC<{
  res: TileCalcResult;
  cols: number;
  rows: number;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ res, cols, rows, svgRef, compact = false }) => {
  const vbW = compact ? 320 : 520;
  const vbH = compact ? 170 : 240;
  const drawCols = Math.min(cols, 24);
  const drawRows = Math.min(rows, 16);
  const marginX = 36;
  const marginY = 30;
  const availW = vbW - marginX * 2;
  const availH = vbH - marginY * 2;
  const cellW = availW / Math.max(drawCols, 1);
  const cellH = availH / Math.max(drawRows, 1);
  const side = Math.min(cellW, cellH);
  const gx = (vbW - side * drawCols) / 2;
  const gy = (vbH - side * drawRows) / 2;

  return (
    <svg ref={svgRef} viewBox={`0 0 ${vbW} ${vbH}`} className="w-full max-w-[540px] h-auto" role="img" aria-label={`Straight tile grid showing ${res.boxes} boxes (${res.purchasedTiles} tiles)`}>
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <text x={vbW / 2} y="18" textAnchor="middle" fontSize="11" fontWeight="600" fill="#101828">
        Straight tile grid ({res.gridCols} × {res.gridRows} cells · {res.boxes} boxes)
      </text>
      {Array.from({ length: drawRows }).map((_, r) =>
        Array.from({ length: drawCols }).map((__, c) => (
          <rect
            key={`${r}-${c}`}
            x={gx + c * side + 0.5}
            y={gy + r * side + 0.5}
            width={Math.max(1, side - 1)}
            height={Math.max(1, side - 1)}
            fill="#E2ECEB"
            stroke="#087B72"
            strokeWidth="0.7"
          />
        ))
      )}
    </svg>
  );
};

export const TileCalculatorTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<TileCalcForm, TileCalcResult>({
    slug: tool.slug,
    exampleUnit: 'imperial',
    exampleForm: TOOL03_EXAMPLE,
    emptyForm: TOOL03_EMPTY,
    validate: validateTileCalcForm,
    compute: computeTileCalcForm,
    convertFormUnits: convertTileCalcForm,
    formatAnnouncement: (res) => `Need ${res.boxes} boxes (${res.purchasedTiles} tiles) costing ${formatCurrency(res.totalCost)}.`,
  });

  const { form, errors, unitSystem, result, submittedUnit } = state;
  const sU = unitSystem === 'imperial' ? 'ft' : 'm';
  const tU = unitSystem === 'imperial' ? 'in' : 'mm';
  const aU = unitSystem === 'imperial' ? 'sq ft' : 'm²';
  const outAT = submittedUnit === 'imperial' ? 'sq_ft' : 'sq_m';
  const outAL = submittedUnit === 'imperial' ? 'sq ft' : 'm²';

  const handleSave = () => {
    state.saveDevice();
    saveProjectToDevice('linked_tile_boxes', {
      boxes: result.boxes,
      netAreaSqM: result.netAreaSqM,
      savedAt: Date.now(),
    });
  };

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Surface & tile box details"
      onSubmit={state.handleSubmit}
      onLoadExample={state.loadExample}
      onReset={state.reset}
      onSaveDevice={handleSave}
      onClearDevice={state.clearDevice}
      hasSavedDevice={state.hasSavedDevice}
      deviceStatusMsg={state.deviceStatusMsg}
      isStale={state.isStale}
      hasValidationError={state.hasValidationError}
      liveAnnouncement={state.liveAnnouncement}
      onNavigate={onNavigate}
      svgRef={svgRef}
      diagramTitle="Surface & straight grid summary"
      diagramSvg={<TileGridPreviewSvg res={result} cols={result.gridCols} rows={result.gridRows} svgRef={svgRef} />}
      diagramTextEquivalent={`Net area ${formatNum(fromSqM(result.netAreaSqM, outAT), 2)} ${outAL}, base ${formatNum(result.activeBaseTiles, 1)} tiles, ${result.boxes} boxes (${result.purchasedTiles} tiles) costing ${formatCurrency(result.totalCost)}.`}
      kpis={[
        { label: 'Net area', value: `${formatNum(fromSqM(result.netAreaSqM, outAT), 2)} ${outAL}` },
        { label: 'Base tiles', value: formatNum(result.activeBaseTiles, 1), sublabel: `Target: ${formatNum(result.targetTiles, 1)}` },
        { label: 'Complete boxes', value: `${result.boxes} boxes`, sublabel: `${result.purchasedTiles} tiles` },
        { label: 'Estimated cost', value: formatCurrency(result.totalCost), sublabel: `${result.spareTiles} spare tiles` },
      ]}
      warnings={result.warnings}
      assumptions={[
        `Ordering basis: ${result.orderingBasisLabel}`,
        `Reserve: ${form.reservePct}% · ${form.tilesPerBox} tiles/box`,
      ]}
      breakdownTable={{
        headers: ['Metric', 'Value'],
        rows: [
          ['Gross area', `${formatNum(fromSqM(result.grossAreaSqM, outAT), 2)} ${outAL}`],
          ['Net area (after openings)', `${formatNum(fromSqM(result.netAreaSqM, outAT), 2)} ${outAL}`],
          ['Area-only tile equivalents', formatNum(result.baseTilesAreaBasis, 2)],
          ['Grid estimate (internal joints)', `${result.gridCols} × ${result.gridRows} = ${formatNum(result.gridBaseTiles, 2)}`],
          ['Target tiles (+reserve)', formatNum(result.targetTiles, 2)],
          ['Whole boxes purchased', `${result.boxes} boxes (${result.purchasedTiles} tiles)`],
          ['Total tile cost', formatCurrency(result.totalCost)],
        ],
      }}
      pdfInputs={[
        { label: 'Surface', value: `${form.surfaceType}: ${form.surfaceLength} × ${form.surfaceWidth} ${sU}` },
        { label: 'Tile size / joint', value: `${form.tileLength} × ${form.tileWidth} ${tU} (${form.joint} ${tU} joint)` },
        { label: 'Reserve / box / price', value: `${form.reservePct}% / ${form.tilesPerBox} pcs / $${form.priceValue} (${form.pricingMode})` },
      ]}
      workedExampleDiagram={<TileGridPreviewSvg res={computeTileCalcForm(TOOL03_EXAMPLE, 'imperial')} cols={12} rows={10} compact />}
      formContent={
        <>
          <SegmentedField
            label="Surface type"
            value={form.surfaceType}
            onChange={(v) => state.updateForm((p) => ({ ...p, surfaceType: v }))}
            options={[
              { value: 'floor', label: 'Floor' },
              { value: 'wall', label: 'Wall' },
            ]}
          />
          <UnitInput label="Surface length" value={form.surfaceLength} onChange={(v) => state.updateForm((p) => ({ ...p, surfaceLength: v }))} unit={sU} error={errors.surfaceLength} />
          <UnitInput label={form.surfaceType === 'wall' ? 'Wall height' : 'Surface width'} value={form.surfaceWidth} onChange={(v) => state.updateForm((p) => ({ ...p, surfaceWidth: v }))} unit={sU} error={errors.surfaceWidth} />
          <UnitInput label="Untiled openings" value={form.openingsArea} onChange={(v) => state.updateForm((p) => ({ ...p, openingsArea: v }))} unit={aU} error={errors.openingsArea} />
          <PairedInput
            label="Actual tile size"
            valueA={form.tileLength}
            valueB={form.tileWidth}
            onChangeA={(v) => state.updateForm((p) => ({ ...p, tileLength: v }))}
            onChangeB={(v) => state.updateForm((p) => ({ ...p, tileWidth: v }))}
            unitA={tU}
            unitB={tU}
            ariaLabelA="Tile length"
            ariaLabelB="Tile width"
            errorA={errors.tileLength}
            errorB={errors.tileWidth}
          />
          <UnitInput label="Grout joint width" value={form.joint} onChange={(v) => state.updateForm((p) => ({ ...p, joint: v }))} unit={tU} error={errors.joint} />
          <UnitInput label="Reserve stock" value={form.reservePct} onChange={(v) => state.updateForm((p) => ({ ...p, reservePct: v }))} unit="%" error={errors.reservePct} />
          <UnitInput label="Tiles per box" value={form.tilesPerBox} onChange={(v) => state.updateForm((p) => ({ ...p, tilesPerBox: v }))} unit="pcs" error={errors.tilesPerBox} />
          <SegmentedField
            label="Pricing basis"
            value={form.pricingMode}
            onChange={(v) => state.updateForm((p) => ({ ...p, pricingMode: v }))}
            options={[
              { value: 'per-tile', label: 'Per tile' },
              { value: 'per-box', label: 'Per box' },
            ]}
          />
          <UnitInput label={form.pricingMode === 'per-tile' ? 'Price per tile' : 'Price per box'} value={form.priceValue} onChange={(v) => state.updateForm((p) => ({ ...p, priceValue: v }))} unit="$" error={errors.priceValue} />
        </>
      }
    />
  );
};

// ============================================================================
// TOOL 04: Grout Calculator
// ============================================================================

interface GroutForm {
  mode: 'formula' | 'direct-coverage';
  tiledArea: string;
  tileA: string;
  tileB: string;
  jointDepth: string;
  jointWidth: string;
  factorF: string;
  directCoverage: string;
  extraPct: string;
  packWeight: string;
  pricePerPack: string;
}

const TOOL04_EXAMPLE: GroutForm = {
  mode: 'formula',
  tiledArea: '10',
  tileA: '300',
  tileB: '300',
  jointDepth: '8',
  jointWidth: '3',
  factorF: '1.6',
  directCoverage: '5',
  extraPct: '0',
  packWeight: '2',
  pricePerPack: '18',
};

const TOOL04_EMPTY: GroutForm = {
  ...TOOL04_EXAMPLE,
  tiledArea: '',
  tileA: '',
  tileB: '',
  factorF: '',
  packWeight: '',
  pricePerPack: '0',
};

function validateGroutForm(f: GroutForm): ValidationMap {
  const err: ValidationMap = {};
  if (!parseNumberOrFraction(f.tiledArea, { label: 'Tiled area' }).ok) err.tiledArea = 'Valid tiled area required.';
  if (f.mode === 'formula') {
    if (!parseNumberOrFraction(f.tileA, { label: 'Tile side A' }).ok) err.tileA = 'Valid side A required.';
    if (!parseNumberOrFraction(f.tileB, { label: 'Tile side B' }).ok) err.tileB = 'Valid side B required.';
    if (!parseNumberOrFraction(f.jointDepth, { label: 'Joint depth' }).ok) err.jointDepth = 'Joint depth must be > 0.';
    if (!parseNumberOrFraction(f.jointWidth, { label: 'Joint width', allowZero: true }).ok) err.jointWidth = 'Invalid joint width.';
    if (!parseNumberOrFraction(f.factorF, { label: 'Consumption factor F' }).ok) err.factorF = 'Enter manufacturer consumption factor F > 0.';
  } else {
    if (!parseNumberOrFraction(f.directCoverage, { label: 'Coverage per pack' }).ok) err.directCoverage = 'Valid coverage required.';
  }
  if (!parseNumberOrFraction(f.extraPct, { label: 'Extra %', allowZero: true, max: 100 }).ok) err.extraPct = 'Invalid allowance.';
  if (!parseNumberOrFraction(f.packWeight, { label: 'Pack weight' }).ok) err.packWeight = 'Pack weight must be > 0.';
  if (!parseNumberOrFraction(f.pricePerPack, { label: 'Price per pack', allowZero: true }).ok) err.pricePerPack = 'Invalid price.';
  return err;
}

function computeGroutForm(f: GroutForm, unit: UnitSystem): GroutCalcResult {
  const aT = unit === 'imperial' ? 'sq_ft' : 'sq_m';
  const lU = unit === 'imperial' ? 'in' : 'mm';
  const wtFactor = unit === 'imperial' ? KG_PER_LB : 1;

  return calculateGrout({
    mode: f.mode,
    tiledAreaSqM: toSqM(parseNumberOrFraction(f.tiledArea).value!, aT),
    tileAMm: f.mode === 'formula' ? toMm(parseNumberOrFraction(f.tileA).value!, lU) : 300,
    tileBMm: f.mode === 'formula' ? toMm(parseNumberOrFraction(f.tileB).value!, lU) : 300,
    jointDepthMm: f.mode === 'formula' ? toMm(parseNumberOrFraction(f.jointDepth).value!, lU) : 8,
    jointWidthMm: f.mode === 'formula' ? toMm(parseNumberOrFraction(f.jointWidth, { allowZero: true }).value!, lU) : 3,
    consumptionFactorF: f.mode === 'formula' ? parseNumberOrFraction(f.factorF).value! : 1.6,
    directCoverageSqMPerPack: f.mode === 'direct-coverage' ? toSqM(parseNumberOrFraction(f.directCoverage).value!, aT) : 5,
    extraPct: parseNumberOrFraction(f.extraPct, { allowZero: true }).value ?? 0,
    packWeightKg: parseNumberOrFraction(f.packWeight).value! * wtFactor,
    pricePerPack: parseNumberOrFraction(f.pricePerPack, { allowZero: true }).value ?? 0,
  });
}

function convertGroutForm(f: GroutForm, from: UnitSystem, to: UnitSystem): GroutForm {
  const aF = from === 'imperial' ? 'sq_ft' : 'sq_m';
  const aT = to === 'imperial' ? 'sq_ft' : 'sq_m';
  const lF = from === 'imperial' ? 'in' : 'mm';
  const lT = to === 'imperial' ? 'in' : 'mm';
  const wtScale = from === 'imperial' ? KG_PER_LB : 1 / KG_PER_LB;
  const pw = parseNumberOrFraction(f.packWeight).value;
  return {
    ...f,
    tiledArea: convertAreaString(f.tiledArea, aF, aT, 2),
    tileA: convertLengthString(f.tileA, lF, lT, 2),
    tileB: convertLengthString(f.tileB, lF, lT, 2),
    jointDepth: convertLengthString(f.jointDepth, lF, lT, 3),
    jointWidth: convertLengthString(f.jointWidth, lF, lT, 3),
    directCoverage: convertAreaString(f.directCoverage, aF, aT, 2),
    packWeight: pw !== undefined ? String(Math.round(pw * wtScale * 100) / 100) : f.packWeight,
  };
}

const GroutJointDiagramSvg: React.FC<{
  res: GroutCalcResult;
  jointW: number;
  jointD: number;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ res, jointW, jointD, svgRef, compact = false }) => {
  const vbW = compact ? 320 : 520;
  const vbH = compact ? 165 : 210;
  const gapPx = Math.min(80, Math.max(12, jointW * 6));
  const depthPx = Math.min(80, Math.max(24, jointD * 6));

  return (
    <svg ref={svgRef} viewBox={`0 0 ${vbW} ${vbH}`} className="w-full max-w-[540px] h-auto" role="img" aria-label={`Grout joint cross-section: ${res.rateKgPerSqM} kg/m², ${res.totalMassKg} kg total, ${res.packs} packs`}>
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <text x={vbW / 2} y="24" textAnchor="middle" fontSize="12" fontWeight="600" fill="#101828">
        Joint cross-section ({formatNum(res.rateKgPerSqM, 3)} kg/m²)
      </text>
      {/* Left tile */}
      <rect x="40" y="55" width={(vbW - 80 - gapPx) / 2} height={depthPx} fill="#CBD5E1" stroke="#475467" />
      {/* Grout fill */}
      <rect x={40 + (vbW - 80 - gapPx) / 2} y="59" width={gapPx} height={depthPx - 4} fill="#087B72" />
      {/* Right tile */}
      <rect x={40 + (vbW - 80 + gapPx) / 2} y="55" width={(vbW - 80 - gapPx) / 2} height={depthPx} fill="#CBD5E1" stroke="#475467" />
      {/* Substrate */}
      <rect x="40" y={55 + depthPx} width={vbW - 80} height="18" fill="#E2E8F0" stroke="#94A3B8" />
      <text x={vbW / 2} y={96 + depthPx} textAnchor="middle" fontSize="11" fill="#344054">
        W = {formatNum(jointW, 2)} mm × D = {formatNum(jointD, 2)} mm · Total: {formatNum(res.totalMassKg, 2)} kg ({res.packs} packs)
      </text>
    </svg>
  );
};

export const GroutCalculatorTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<GroutForm, GroutCalcResult>({
    slug: tool.slug,
    exampleUnit: 'metric',
    exampleForm: TOOL04_EXAMPLE,
    emptyForm: TOOL04_EMPTY,
    validate: validateGroutForm,
    compute: computeGroutForm,
    convertFormUnits: convertGroutForm,
    formatAnnouncement: (res) => `Need ${formatNum(res.totalMassKg, 2)} kg of grout (${res.packs} packs).`,
  });

  const { form, errors, unitSystem, result, submittedUnit, submittedForm } = state;
  const aU = unitSystem === 'imperial' ? 'sq ft' : 'm²';
  const lU = unitSystem === 'imperial' ? 'in' : 'mm';
  const wtU = unitSystem === 'imperial' ? 'lb' : 'kg';
  const outWtScale = submittedUnit === 'imperial' ? 1 / KG_PER_LB : 1;
  const outWtU = submittedUnit === 'imperial' ? 'lb' : 'kg';

  const jWmm = toMm(parseNumberOrFraction(submittedForm.jointWidth, { allowZero: true }).value ?? 3, submittedUnit === 'imperial' ? 'in' : 'mm');
  const jDmm = toMm(parseNumberOrFraction(submittedForm.jointDepth).value ?? 8, submittedUnit === 'imperial' ? 'in' : 'mm');

  const handleSave = () => {
    state.saveDevice();
    saveProjectToDevice('linked_grout_packs', {
      packs: result.packs,
      savedAt: Date.now(),
    });
  };

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Tile & joint dimensions"
      onSubmit={state.handleSubmit}
      onLoadExample={state.loadExample}
      onReset={state.reset}
      onSaveDevice={handleSave}
      onClearDevice={state.clearDevice}
      hasSavedDevice={state.hasSavedDevice}
      deviceStatusMsg={state.deviceStatusMsg}
      isStale={state.isStale}
      hasValidationError={state.hasValidationError}
      liveAnnouncement={state.liveAnnouncement}
      onNavigate={onNavigate}
      svgRef={svgRef}
      diagramTitle="Grout joint cross-section & rate"
      diagramSvg={<GroutJointDiagramSvg res={result} jointW={jWmm} jointD={jDmm} svgRef={svgRef} />}
      diagramTextEquivalent={`Grout rate ${formatNum(result.rateKgPerSqM, 3)} kg/m², total mass ${formatNum(result.totalMassKg, 2)} kg, ${result.packs} packs costing ${formatCurrency(result.totalCost)}.`}
      kpis={[
        { label: 'Rate', value: `${formatNum(result.rateKgPerSqM, 3)} kg/m²` },
        { label: 'Total weight', value: `${formatNum(result.totalMassKg * outWtScale, 2)} ${outWtU}`, sublabel: `${formatNum(result.totalMassKg, 2)} kg` },
        { label: 'Packs needed', value: `${result.packs} packs`, sublabel: `${formatNum(result.purchasedKg * outWtScale, 2)} ${outWtU}` },
        { label: 'Grout cost', value: formatCurrency(result.totalCost) },
      ]}
      warnings={result.warnings}
      assumptions={[
        form.mode === 'formula' ? `Empirical shortcut: (A+B)/(A×B) × D × W × F (F = ${form.factorF})` : 'Direct manufacturer pack coverage mode',
        'No universal default grout density—verify factor F on your product sheet',
      ]}
      breakdownTable={{
        headers: ['Parameter', 'Result'],
        rows: [
          ['Consumption rate', `${formatNum(result.rateKgPerSqM, 4)} kg/m²`],
          ['Base mass', `${formatNum(result.baseMassKg, 3)} kg`],
          ['Target mass (+allowance)', `${formatNum(result.totalMassKg, 3)} kg (${formatNum(result.totalMassKg * outWtScale, 2)} ${outWtU})`],
          ['Packs to purchase', `${result.packs} packs`],
          ['Surplus mass', `${formatNum(result.surplusKg, 2)} kg`],
          ['Total grout cost', formatCurrency(result.totalCost)],
        ],
      }}
      pdfInputs={[
        { label: 'Mode', value: form.mode === 'formula' ? `Formula (F = ${form.factorF})` : 'Direct coverage' },
        { label: 'Tiled area', value: `${form.tiledArea} ${aU}` },
        { label: 'Tile / joint', value: `${form.tileA} × ${form.tileB} ${lU}, D=${form.jointDepth} ${lU}, W=${form.jointWidth} ${lU}` },
      ]}
      workedExampleDiagram={<GroutJointDiagramSvg res={computeGroutForm(TOOL04_EXAMPLE, 'metric')} jointW={3} jointD={8} compact />}
      formContent={
        <>
          <SegmentedField
            label="Calculation mode"
            value={form.mode}
            onChange={(v) => state.updateForm((p) => ({ ...p, mode: v }))}
            options={[
              { value: 'formula', label: 'Joint formula' },
              { value: 'direct-coverage', label: 'Direct coverage' },
            ]}
          />
          <UnitInput label="Tiled area" value={form.tiledArea} onChange={(v) => state.updateForm((p) => ({ ...p, tiledArea: v }))} unit={aU} error={errors.tiledArea} />
          {form.mode === 'formula' ? (
            <>
              <PairedInput
                label="Tile sides (A × B)"
                valueA={form.tileA}
                valueB={form.tileB}
                onChangeA={(v) => state.updateForm((p) => ({ ...p, tileA: v }))}
                onChangeB={(v) => state.updateForm((p) => ({ ...p, tileB: v }))}
                unitA={lU}
                unitB={lU}
                ariaLabelA="Tile side A"
                ariaLabelB="Tile side B"
                errorA={errors.tileA}
                errorB={errors.tileB}
              />
              <UnitInput label="Joint depth (D)" value={form.jointDepth} onChange={(v) => state.updateForm((p) => ({ ...p, jointDepth: v }))} unit={lU} error={errors.jointDepth} />
              <UnitInput label="Joint width (W)" value={form.jointWidth} onChange={(v) => state.updateForm((p) => ({ ...p, jointWidth: v }))} unit={lU} error={errors.jointWidth} />
              <UnitInput label="Product factor (F)" value={form.factorF} onChange={(v) => state.updateForm((p) => ({ ...p, factorF: v }))} hint="Check product data sheet (e.g. 1.6 illustrative)" error={errors.factorF} />
            </>
          ) : (
            <UnitInput label="Coverage per pack" value={form.directCoverage} onChange={(v) => state.updateForm((p) => ({ ...p, directCoverage: v }))} unit={aU} error={errors.directCoverage} />
          )}
          <UnitInput label="Extra allowance" value={form.extraPct} onChange={(v) => state.updateForm((p) => ({ ...p, extraPct: v }))} unit="%" error={errors.extraPct} />
          <UnitInput label="Pack weight" value={form.packWeight} onChange={(v) => state.updateForm((p) => ({ ...p, packWeight: v }))} unit={wtU} error={errors.packWeight} />
          <UnitInput label="Price per pack" value={form.pricePerPack} onChange={(v) => state.updateForm((p) => ({ ...p, pricePerPack: v }))} unit="$" error={errors.pricePerPack} />
        </>
      }
    />
  );
};

// ============================================================================
// TOOL 08: Backsplash Calculator
// ============================================================================

interface WallRunRow {
  id: string;
  label: string;
  width: string;
  height: string;
  outlets: string;
}

interface WindowCutoutRow {
  id: string;
  wallId: string;
  width: string;
  height: string;
}

interface BacksplashForm {
  walls: WallRunRow[];
  windows: WindowCutoutRow[];
  manualExclusion: string;
  sheetCoverage: string;
  allowancePct: string;
  sheetsPerPack: string;
  pricePerPack: string;
}

const TOOL08_EXAMPLE: BacksplashForm = {
  walls: [
    { id: 'w1', label: 'Main wall', width: '8', height: '2', outlets: '2' },
    { id: 'w2', label: 'Side return', width: '4', height: '2', outlets: '1' },
  ],
  windows: [{ id: 'win1', wallId: 'w1', width: '2', height: '2' }],
  manualExclusion: '0',
  sheetCoverage: '1',
  allowancePct: '10',
  sheetsPerPack: '10',
  pricePerPack: '65',
};

const TOOL08_EMPTY: BacksplashForm = {
  walls: [{ id: 'w1', label: 'Wall 1', width: '', height: '', outlets: '0' }],
  windows: [],
  manualExclusion: '0',
  sheetCoverage: '1',
  allowancePct: '10',
  sheetsPerPack: '10',
  pricePerPack: '0',
};

function validateBacksplashForm(f: BacksplashForm): ValidationMap {
  const err: ValidationMap = {};
  if (f.walls.length === 0) err.walls = 'Add at least one wall run.';
  f.walls.forEach((w, i) => {
    if (!parseNumberOrFraction(w.width, { label: `Wall ${i + 1} width`, allowFeetInches: true }).ok) err[`w_w_${i}`] = 'Valid width required.';
    if (!parseNumberOrFraction(w.height, { label: `Wall ${i + 1} height`, allowFeetInches: true }).ok) err[`w_h_${i}`] = 'Valid height required.';
    if (!parseNumberOrFraction(w.outlets, { label: 'Outlets', allowZero: true, integerOnly: true }).ok) err[`w_o_${i}`] = 'Whole number required.';
  });
  f.windows.forEach((win, i) => {
    const ww = parseNumberOrFraction(win.width, { label: 'Window width' });
    const wh = parseNumberOrFraction(win.height, { label: 'Window height' });
    if (!ww.ok || !wh.ok) err[`win_${i}`] = 'Valid window size required.';
    const parent = f.walls.find((w) => w.id === win.wallId);
    if (parent && ww.ok && wh.ok) {
      const pw = parseNumberOrFraction(parent.width, { allowFeetInches: true }).value ?? 0;
      const ph = parseNumberOrFraction(parent.height, { allowFeetInches: true }).value ?? 0;
      if (ww.value! > pw || wh.value! > ph) err[`win_${i}`] = 'Window exceeds wall run dimensions.';
    }
  });
  if (!parseNumberOrFraction(f.sheetCoverage, { label: 'Sheet coverage' }).ok) err.sheetCoverage = 'Valid coverage required.';
  if (!parseNumberOrFraction(f.allowancePct, { label: 'Allowance', allowZero: true, max: 100 }).ok) err.allowancePct = 'Invalid allowance.';
  if (!parseNumberOrFraction(f.sheetsPerPack, { label: 'Pack size', integerOnly: true, min: 1 }).ok) err.sheetsPerPack = 'Whole integer ≥ 1 required.';
  return err;
}

function computeBacksplashForm(f: BacksplashForm, unit: UnitSystem): BacksplashResult {
  const lU = unit === 'imperial' ? 'ft' : 'm';
  const aU = unit === 'imperial' ? 'sq_ft' : 'sq_m';
  return calculateBacksplash({
    walls: f.walls.map((w) => ({
      id: w.id,
      label: w.label || 'Wall',
      widthM: fromMm(toMm(parseNumberOrFraction(w.width, { allowFeetInches: true }).value!, lU), 'm'),
      heightM: fromMm(toMm(parseNumberOrFraction(w.height, { allowFeetInches: true }).value!, lU), 'm'),
      outlets: parseNumberOrFraction(w.outlets, { allowZero: true, integerOnly: true }).value ?? 0,
    })),
    windows: f.windows.map((win) => ({
      id: win.id,
      wallId: win.wallId,
      xM: 0.2,
      yM: 0,
      widthM: fromMm(toMm(parseNumberOrFraction(win.width).value!, lU), 'm'),
      heightM: fromMm(toMm(parseNumberOrFraction(win.height).value!, lU), 'm'),
    })),
    manualExclusionsSqM: toSqM(parseNumberOrFraction(f.manualExclusion, { allowZero: true }).value ?? 0, aU),
    sheetCoverageSqM: toSqM(parseNumberOrFraction(f.sheetCoverage).value!, aU),
    allowancePct: parseNumberOrFraction(f.allowancePct, { allowZero: true }).value ?? 0,
    sheetsPerPack: parseNumberOrFraction(f.sheetsPerPack, { integerOnly: true }).value!,
    pricePerPack: parseNumberOrFraction(f.pricePerPack, { allowZero: true }).value ?? 0,
  });
}

function convertBacksplashForm(f: BacksplashForm, from: UnitSystem, to: UnitSystem): BacksplashForm {
  const lF = from === 'imperial' ? 'ft' : 'm';
  const lT = to === 'imperial' ? 'ft' : 'm';
  const aF = from === 'imperial' ? 'sq_ft' : 'sq_m';
  const aT = to === 'imperial' ? 'sq_ft' : 'sq_m';
  return {
    ...f,
    walls: f.walls.map((w) => ({
      ...w,
      width: convertLengthString(w.width, lF, lT, 2),
      height: convertLengthString(w.height, lF, lT, 2),
    })),
    windows: f.windows.map((win) => ({
      ...win,
      width: convertLengthString(win.width, lF, lT, 2),
      height: convertLengthString(win.height, lF, lT, 2),
    })),
    manualExclusion: convertAreaString(f.manualExclusion, aF, aT, 2),
    sheetCoverage: convertAreaString(f.sheetCoverage, aF, aT, 3),
  };
}

const BacksplashElevSvg: React.FC<{
  res: BacksplashResult;
  unit: UnitSystem;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ res, unit, svgRef, compact = false }) => {
  const aT = unit === 'imperial' ? 'sq_ft' : 'sq_m';
  const aL = unit === 'imperial' ? 'sq ft' : 'm²';
  const vbW = compact ? 330 : 520;
  const maxW = Math.max(1, ...res.wallSummaries.map((w) => w.widthM));
  const scale = (vbW - 70) / maxW;
  let yCursor = 24;
  const blocks = res.wallSummaries.map((w) => {
    const hPx = Math.max(36, Math.min(90, w.heightM * scale));
    const wPx = Math.max(40, w.widthM * scale);
    const out = { w, y: yCursor, wPx, hPx };
    yCursor += hPx + 30;
    return out;
  });
  const vbH = Math.max(150, yCursor + 10);

  return (
    <svg ref={svgRef} viewBox={`0 0 ${vbW} ${vbH}`} className="w-full max-w-[540px] h-auto" role="img" aria-label={`Backsplash wall elevations totaling ${formatNum(fromSqM(res.netAreaSqM, aT), 1)} ${aL} net`}>
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      {blocks.map(({ w, y, wPx, hPx }) => (
        <g key={w.id} transform={`translate(24, ${y})`}>
          <text x="0" y="-6" fontSize="10.5" fontWeight="600" fill="#101828">
            {w.label}: {formatNum(fromSqM(w.netSqM, aT), 1)} {aL} net ({w.outlets} outlets)
          </text>
          <rect x="0" y="0" width={wPx} height={hPx} fill="#E2ECEB" stroke="#087B72" strokeWidth="1.2" />
          {w.clippedWindows.map((win, idx) => (
            <rect
              key={idx}
              x={win.xM * scale}
              y={win.yM * (hPx / Math.max(w.heightM, 0.01))}
              width={win.widthM * scale}
              height={win.heightM * (hPx / Math.max(w.heightM, 0.01))}
              fill="#FFFFFF"
              stroke="#475467"
              strokeDasharray="3 2"
            />
          ))}
          {Array.from({ length: Math.min(w.outlets, 8) }).map((_, oi) => (
            <rect
              key={oi}
              x={10 + oi * 22}
              y={hPx * 0.4}
              width="10"
              height="14"
              rx="1.5"
              fill="#FDE68A"
              stroke="#B45309"
              strokeWidth="0.9"
            />
          ))}
        </g>
      ))}
    </svg>
  );
};

export const BacksplashCalculatorTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<BacksplashForm, BacksplashResult>({
    slug: tool.slug,
    exampleUnit: 'imperial',
    exampleForm: TOOL08_EXAMPLE,
    emptyForm: TOOL08_EMPTY,
    validate: validateBacksplashForm,
    compute: computeBacksplashForm,
    convertFormUnits: convertBacksplashForm,
    formatAnnouncement: (res) => `${res.sheetsNeeded} sheets (${res.packs} packs) needed.`,
  });

  const { form, errors, unitSystem, result, submittedUnit } = state;
  const lU = unitSystem === 'imperial' ? 'ft' : 'm';
  const aU = unitSystem === 'imperial' ? 'sq ft' : 'm²';
  const outAT = submittedUnit === 'imperial' ? 'sq_ft' : 'sq_m';
  const outAL = submittedUnit === 'imperial' ? 'sq ft' : 'm²';

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Wall runs, windows & outlets"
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
      diagramTitle="Backsplash wall elevations"
      diagramSvg={<BacksplashElevSvg res={result} unit={submittedUnit} svgRef={svgRef} />}
      diagramTextEquivalent={`Gross area ${formatNum(fromSqM(result.grossAreaSqM, outAT), 2)} ${outAL}, net ${formatNum(fromSqM(result.netAreaSqM, outAT), 2)} ${outAL}, ${result.sheetsNeeded} sheets (${result.packs} packs).`}
      kpis={[
        { label: 'Gross area', value: `${formatNum(fromSqM(result.grossAreaSqM, outAT), 1)} ${outAL}` },
        { label: 'Net tiled area', value: `${formatNum(fromSqM(result.netAreaSqM, outAT), 1)} ${outAL}` },
        { label: 'Sheets needed', value: `${result.sheetsNeeded} sheets`, sublabel: `${result.totalOutlets} outlet cuts` },
        { label: 'Packs to buy', value: `${result.packs} packs`, sublabel: `${result.purchasedSheets} sheets · ${formatCurrency(result.totalCost)}` },
      ]}
      assumptions={[
        'Overlapping windows on the same wall are unioned so they never double-deduct',
        'Outlets mark cutting work without subtracting tile area',
      ]}
      breakdownTable={{
        headers: ['Wall run', `Gross (${outAL})`, `Windows (${outAL})`, `Net (${outAL})`, 'Outlets'],
        rows: result.wallSummaries.map((w) => [
          w.label,
          formatNum(fromSqM(w.grossSqM, outAT), 2),
          formatNum(fromSqM(w.windowDeductionSqM, outAT), 2),
          formatNum(fromSqM(w.netSqM, outAT), 2),
          String(w.outlets),
        ]),
      }}
      pdfInputs={[
        ...form.walls.map((w) => ({ label: w.label, value: `${w.width} × ${w.height} ${lU} (${w.outlets} outlets)` })),
        { label: 'Sheet coverage / extra', value: `${form.sheetCoverage} ${aU} / ${form.allowancePct}%` },
      ]}
      workedExampleDiagram={<BacksplashElevSvg res={computeBacksplashForm(TOOL08_EXAMPLE, 'imperial')} unit="imperial" compact />}
      formContent={
        <>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#101828]">Wall runs</span>
              <button
                type="button"
                onClick={() =>
                  state.updateForm((p) => ({
                    ...p,
                    walls: [...p.walls, { id: `w${Date.now()}`, label: `Wall ${p.walls.length + 1}`, width: '4', height: '2', outlets: '1' }],
                  }))
                }
                className="min-h-[44px] px-2 text-[13px] font-semibold text-[#087B72] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" /> Add wall
              </button>
            </div>
            {form.walls.map((w, idx) => (
              <div key={w.id} className="p-2.5 border border-[#DCE3E8] rounded-[8px] bg-[#FAFBFD] space-y-2 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <input
                    type="text"
                    aria-label={`Wall ${idx + 1} label`}
                    value={w.label}
                    onChange={(e) => {
                      const val = e.target.value;
                      state.updateForm((p) => ({ ...p, walls: p.walls.map((x, i) => (i === idx ? { ...x, label: val } : x)) }));
                    }}
                    className="flex-1 min-w-0 h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px]"
                  />
                  <button
                    type="button"
                    aria-label={`Remove ${w.label}`}
                    disabled={form.walls.length <= 1}
                    onClick={() => state.updateForm((p) => ({ ...p, walls: p.walls.filter((_, i) => i !== idx) }))}
                    className="h-11 w-11 shrink-0 inline-flex items-center justify-center text-[#667085] hover:text-[#B42318] disabled:opacity-30 cursor-pointer rounded-[6px]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2 min-w-0">
                  <div className="min-w-0 space-y-0.5">
                    <span className="block text-[11px] font-medium text-[#475467]">W ({lU})</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`Wall ${idx + 1} width (${lU})`}
                      value={w.width}
                      placeholder={`W (${lU})`}
                      onChange={(e) => {
                        const val = e.target.value;
                        state.updateForm((p) => ({ ...p, walls: p.walls.map((x, i) => (i === idx ? { ...x, width: val } : x)) }));
                      }}
                      className="w-full min-w-0 h-11 px-2 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px] tabular-nums"
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <span className="block text-[11px] font-medium text-[#475467]">H ({lU})</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`Wall ${idx + 1} height (${lU})`}
                      value={w.height}
                      placeholder={`H (${lU})`}
                      onChange={(e) => {
                        const val = e.target.value;
                        state.updateForm((p) => ({ ...p, walls: p.walls.map((x, i) => (i === idx ? { ...x, height: val } : x)) }));
                      }}
                      className="w-full min-w-0 h-11 px-2 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px] tabular-nums"
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <span className="block text-[11px] font-medium text-[#475467]">Outlets</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label={`Wall ${idx + 1} outlets`}
                      value={w.outlets}
                      title="Outlets"
                      placeholder="Out"
                      onChange={(e) => {
                        const val = e.target.value;
                        state.updateForm((p) => ({ ...p, walls: p.walls.map((x, i) => (i === idx ? { ...x, outlets: val } : x)) }));
                      }}
                      className="w-full min-w-0 h-11 px-2 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px] tabular-nums"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#DCE3E8]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#101828]">Window cutouts</span>
              <button
                type="button"
                onClick={() =>
                  state.updateForm((p) => ({
                    ...p,
                    windows: [...p.windows, { id: `win${Date.now()}`, wallId: p.walls[0]?.id || 'w1', width: '2', height: '2' }],
                  }))
                }
                className="min-h-[44px] px-2 text-[13px] font-semibold text-[#087B72] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" /> Add window
              </button>
            </div>
            {form.windows.map((win, idx) => (
              <div key={win.id} className="p-2.5 border border-[#DCE3E8] rounded-[8px] bg-[#FAFBFD] space-y-2 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <select
                    aria-label={`Window ${idx + 1} wall`}
                    value={win.wallId}
                    onChange={(e) => {
                      const val = e.target.value;
                      state.updateForm((p) => ({ ...p, windows: p.windows.map((x, i) => (i === idx ? { ...x, wallId: val } : x)) }));
                    }}
                    className="flex-1 min-w-0 h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] text-[16px] sm:text-[13px] bg-white"
                  >
                    {form.walls.map((w) => (
                      <option key={w.id} value={w.id}>{w.label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    aria-label={`Remove window ${idx + 1}`}
                    onClick={() => state.updateForm((p) => ({ ...p, windows: p.windows.filter((_, i) => i !== idx) }))}
                    className="h-11 w-11 shrink-0 inline-flex items-center justify-center text-[#667085] hover:text-[#B42318] cursor-pointer rounded-[6px]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 min-w-0">
                  <div className="min-w-0 space-y-0.5">
                    <span className="block text-[11px] font-medium text-[#475467]">Width ({lU})</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`Window ${idx + 1} width (${lU})`}
                      value={win.width}
                      onChange={(e) => {
                        const val = e.target.value;
                        state.updateForm((p) => ({ ...p, windows: p.windows.map((x, i) => (i === idx ? { ...x, width: val } : x)) }));
                      }}
                      className="w-full min-w-0 h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px] tabular-nums"
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <span className="block text-[11px] font-medium text-[#475467]">Height ({lU})</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`Window ${idx + 1} height (${lU})`}
                      value={win.height}
                      onChange={(e) => {
                        const val = e.target.value;
                        state.updateForm((p) => ({ ...p, windows: p.windows.map((x, i) => (i === idx ? { ...x, height: val } : x)) }));
                      }}
                      className="w-full min-w-0 h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px] tabular-nums"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <UnitInput label="Sheet / tile coverage" value={form.sheetCoverage} onChange={(v) => state.updateForm((p) => ({ ...p, sheetCoverage: v }))} unit={aU} error={errors.sheetCoverage} />
          <UnitInput label="Waste allowance" value={form.allowancePct} onChange={(v) => state.updateForm((p) => ({ ...p, allowancePct: v }))} unit="%" error={errors.allowancePct} />
          <UnitInput label="Sheets per pack" value={form.sheetsPerPack} onChange={(v) => state.updateForm((p) => ({ ...p, sheetsPerPack: v }))} unit="pcs" error={errors.sheetsPerPack} />
          <UnitInput label="Price per pack" value={form.pricePerPack} onChange={(v) => state.updateForm((p) => ({ ...p, pricePerPack: v }))} unit="$" />
        </>
      }
    />
  );
};

// ============================================================================
// TOOL 09: Tile Adhesive Calculator
// ============================================================================

interface AdhesiveForm {
  area: string;
  rateMode: 'kg-per-m2' | 'm2-per-bag';
  kgPerSqM: string;
  areaPerBag: string;
  bagWeight: string;
  allowancePct: string;
  pricePerBag: string;
  productLabel: string;
}

const TOOL09_EXAMPLE: AdhesiveForm = {
  area: '18',
  rateMode: 'kg-per-m2',
  kgPerSqM: '4',
  areaPerBag: '5',
  bagWeight: '20',
  allowancePct: '5',
  pricePerBag: '21',
  productLabel: 'Polymer-modified thinset (manufacturer sheet)',
};

const TOOL09_EMPTY: AdhesiveForm = {
  ...TOOL09_EXAMPLE,
  area: '',
  kgPerSqM: '',
  areaPerBag: '',
  bagWeight: '',
  pricePerBag: '0',
};

function validateAdhesiveForm(f: AdhesiveForm): ValidationMap {
  const err: ValidationMap = {};
  if (!parseNumberOrFraction(f.area, { label: 'Tiled area' }).ok) err.area = 'Valid area required.';
  if (f.rateMode === 'kg-per-m2') {
    if (!parseNumberOrFraction(f.kgPerSqM, { label: 'Spread rate' }).ok) err.kgPerSqM = 'Spread rate must be > 0.';
  } else {
    if (!parseNumberOrFraction(f.areaPerBag, { label: 'Area per bag' }).ok) err.areaPerBag = 'Coverage per bag must be > 0.';
  }
  if (!parseNumberOrFraction(f.bagWeight, { label: 'Bag weight' }).ok) err.bagWeight = 'Bag weight must be > 0.';
  if (!parseNumberOrFraction(f.allowancePct, { label: 'Allowance', allowZero: true, max: 100 }).ok) err.allowancePct = 'Invalid allowance.';
  if (!parseNumberOrFraction(f.pricePerBag, { label: 'Price per bag', allowZero: true }).ok) err.pricePerBag = 'Invalid price.';
  return err;
}

function computeAdhesiveForm(f: AdhesiveForm, unit: UnitSystem): AdhesiveCalcResult {
  const aT = unit === 'imperial' ? 'sq_ft' : 'sq_m';
  const wtFactor = unit === 'imperial' ? KG_PER_LB : 1;
  return calculateAdhesive({
    areaSqM: toSqM(parseNumberOrFraction(f.area).value!, aT),
    rateMode: f.rateMode,
    kgPerSqM: f.rateMode === 'kg-per-m2' ? parseNumberOrFraction(f.kgPerSqM).value! : 4,
    sqMPerBag: f.rateMode === 'm2-per-bag' ? toSqM(parseNumberOrFraction(f.areaPerBag).value!, aT) : 5,
    bagWeightKg: parseNumberOrFraction(f.bagWeight).value! * wtFactor,
    allowancePct: parseNumberOrFraction(f.allowancePct, { allowZero: true }).value ?? 0,
    pricePerBag: parseNumberOrFraction(f.pricePerBag, { allowZero: true }).value ?? 0,
    productLabel: f.productLabel || 'Adhesive',
  });
}

function convertAdhesiveForm(f: AdhesiveForm, from: UnitSystem, to: UnitSystem): AdhesiveForm {
  const aF = from === 'imperial' ? 'sq_ft' : 'sq_m';
  const aT = to === 'imperial' ? 'sq_ft' : 'sq_m';
  const wtScale = from === 'imperial' ? KG_PER_LB : 1 / KG_PER_LB;
  const bw = parseNumberOrFraction(f.bagWeight).value;
  return {
    ...f,
    area: convertAreaString(f.area, aF, aT, 2),
    areaPerBag: convertAreaString(f.areaPerBag, aF, aT, 2),
    bagWeight: bw !== undefined ? String(Math.round(bw * wtScale * 100) / 100) : f.bagWeight,
  };
}

const AdhesiveSpreadSvg: React.FC<{
  res: AdhesiveCalcResult;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ res, svgRef, compact = false }) => {
  const vbW = compact ? 320 : 520;
  const vbH = compact ? 155 : 200;
  const maxKg = Math.max(res.purchasedMassKg, 1);
  const reqW = (res.requiredMassKg / maxKg) * (vbW - 80);
  const purW = vbW - 80;

  return (
    <svg ref={svgRef} viewBox={`0 0 ${vbW} ${vbH}`} className="w-full max-w-[540px] h-auto" role="img" aria-label={`Adhesive requirement: ${formatNum(res.requiredMassKg, 1)} kg across ${res.bags} bags`}>
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <text x="40" y="28" fontSize="12" fontWeight="600" fill="#101828">
        Adhesive mass vs whole bags ({formatNum(res.effectiveKgPerSqM, 2)} kg/m²)
      </text>
      <text x="40" y="58" fontSize="11" fill="#475467">Required (+allowance): {formatNum(res.requiredMassKg, 2)} kg</text>
      <rect x="40" y="65" width={Math.max(4, reqW)} height="24" rx="4" fill="#087B72" />
      <text x="40" y="114" fontSize="11" fill="#475467">Purchased ({res.bags} bags): {formatNum(res.purchasedMassKg, 2)} kg ({formatNum(res.spareMassKg, 2)} kg spare)</text>
      <rect x="40" y="121" width={purW} height="24" rx="4" fill="#9ED2C6" />
    </svg>
  );
};

export const TileAdhesiveTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<AdhesiveForm, AdhesiveCalcResult>({
    slug: tool.slug,
    exampleUnit: 'metric',
    exampleForm: TOOL09_EXAMPLE,
    emptyForm: TOOL09_EMPTY,
    validate: validateAdhesiveForm,
    compute: computeAdhesiveForm,
    convertFormUnits: convertAdhesiveForm,
    formatAnnouncement: (res) => `${formatNum(res.requiredMassKg, 1)} kg required, ${res.bags} bags costing ${formatCurrency(res.totalCost)}.`,
  });

  const { form, errors, unitSystem, result, submittedUnit } = state;
  const aU = unitSystem === 'imperial' ? 'sq ft' : 'm²';
  const wtU = unitSystem === 'imperial' ? 'lb' : 'kg';
  const outWtScale = submittedUnit === 'imperial' ? 1 / KG_PER_LB : 1;
  const outWtU = submittedUnit === 'imperial' ? 'lb' : 'kg';

  const handleSave = () => {
    state.saveDevice();
    saveProjectToDevice('linked_adhesive_bags', {
      bags: result.bags,
      savedAt: Date.now(),
    });
  };

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Product spread rate & bags"
      onSubmit={state.handleSubmit}
      onLoadExample={state.loadExample}
      onReset={state.reset}
      onSaveDevice={handleSave}
      onClearDevice={state.clearDevice}
      hasSavedDevice={state.hasSavedDevice}
      deviceStatusMsg={state.deviceStatusMsg}
      isStale={state.isStale}
      hasValidationError={state.hasValidationError}
      liveAnnouncement={state.liveAnnouncement}
      onNavigate={onNavigate}
      svgRef={svgRef}
      diagramTitle="Spread rate & bag mass chart"
      diagramSvg={<AdhesiveSpreadSvg res={result} svgRef={svgRef} />}
      diagramTextEquivalent={`Required mass ${formatNum(result.requiredMassKg, 2)} kg, ordering ${result.bags} bags (${formatNum(result.purchasedMassKg, 2)} kg) for ${formatCurrency(result.totalCost)}.`}
      kpis={[
        { label: 'Required mass', value: `${formatNum(result.requiredMassKg * outWtScale, 2)} ${outWtU}`, sublabel: `${formatNum(result.requiredMassKg, 2)} kg` },
        { label: 'Whole bags', value: `${result.bags} bags` },
        { label: 'Nominal surplus', value: `${formatNum(result.spareMassKg * outWtScale, 2)} ${outWtU}` },
        { label: 'Adhesive cost', value: formatCurrency(result.totalCost) },
      ]}
      assumptions={[
        `Product sheet: ${form.productLabel || 'User-entered sheet'}`,
        `Equivalent rate: ${formatNum(result.effectiveKgPerSqM, 2)} kg/m² (${formatNum(result.effectiveSqMPerBag, 2)} m²/bag)`,
        'Coverage never inferred from trowel notch size alone',
      ]}
      breakdownTable={{
        headers: ['Metric', 'Value'],
        rows: [
          ['Declared spread rate', `${formatNum(result.effectiveKgPerSqM, 3)} kg/m²`],
          ['Base adhesive mass', `${formatNum(result.baseMassKg, 2)} kg`],
          ['Required mass (+allowance)', `${formatNum(result.requiredMassKg, 2)} kg`],
          ['Whole bags to purchase', `${result.bags} bags`],
          ['Nominal surplus', `${formatNum(result.spareMassKg, 2)} kg`],
          ['Total adhesive cost', formatCurrency(result.totalCost)],
        ],
      }}
      pdfInputs={[
        { label: 'Product label', value: form.productLabel },
        { label: 'Tiled area', value: `${form.area} ${aU}` },
        { label: 'Rate', value: form.rateMode === 'kg-per-m2' ? `${form.kgPerSqM} kg/m²` : `${form.areaPerBag} ${aU}/bag` },
        { label: 'Bag weight / extra', value: `${form.bagWeight} ${wtU} / ${form.allowancePct}%` },
      ]}
      workedExampleDiagram={<AdhesiveSpreadSvg res={computeAdhesiveForm(TOOL09_EXAMPLE, 'metric')} compact />}
      formContent={
        <>
          <UnitInput label="Tiled area" value={form.area} onChange={(v) => state.updateForm((p) => ({ ...p, area: v }))} unit={aU} error={errors.area} />
          <SegmentedField
            label="Coverage mode"
            value={form.rateMode}
            onChange={(v) => state.updateForm((p) => ({ ...p, rateMode: v }))}
            options={[
              { value: 'kg-per-m2', label: 'kg / m²' },
              { value: 'm2-per-bag', label: `${aU} / bag` },
            ]}
          />
          {form.rateMode === 'kg-per-m2' ? (
            <UnitInput label="Spread rate" value={form.kgPerSqM} onChange={(v) => state.updateForm((p) => ({ ...p, kgPerSqM: v }))} unit="kg/m²" error={errors.kgPerSqM} />
          ) : (
            <UnitInput label="Area per bag" value={form.areaPerBag} onChange={(v) => state.updateForm((p) => ({ ...p, areaPerBag: v }))} unit={aU} error={errors.areaPerBag} />
          )}
          <UnitInput label="Bag weight" value={form.bagWeight} onChange={(v) => state.updateForm((p) => ({ ...p, bagWeight: v }))} unit={wtU} error={errors.bagWeight} />
          <UnitInput label="Allowance" value={form.allowancePct} onChange={(v) => state.updateForm((p) => ({ ...p, allowancePct: v }))} unit="%" error={errors.allowancePct} />
          <UnitInput label="Price per bag" value={form.pricePerBag} onChange={(v) => state.updateForm((p) => ({ ...p, pricePerBag: v }))} unit="$" error={errors.pricePerBag} />
          <UnitInput label="Product note" value={form.productLabel} onChange={(v) => state.updateForm((p) => ({ ...p, productLabel: v }))} inputMode="text" />
        </>
      }
    />
  );
};

// ============================================================================
// TOOL 17: Tile Cost Calculator
// ============================================================================

interface TileCostForm {
  surfaceArea: string;
  tileBoxes: string;
  pricePerBox: string;
  groutPacks: string;
  pricePerGrout: string;
  adhesiveBags: string;
  pricePerAdhesive: string;
  trimCost: string;
  extrasCost: string;
  laborRate: string;
}

const TOOL17_EXAMPLE: TileCostForm = {
  surfaceArea: '100',
  tileBoxes: '11',
  pricePerBox: '25',
  groutPacks: '2',
  pricePerGrout: '14',
  adhesiveBags: '3',
  pricePerAdhesive: '19',
  trimCost: '40',
  extrasCost: '0',
  laborRate: '5',
};

const TOOL17_EMPTY: TileCostForm = {
  ...TOOL17_EXAMPLE,
  surfaceArea: '',
  tileBoxes: '0',
  pricePerBox: '0',
  groutPacks: '0',
  pricePerGrout: '0',
  adhesiveBags: '0',
  pricePerAdhesive: '0',
  trimCost: '0',
  laborRate: '0',
};

function validateTileCostForm(f: TileCostForm): ValidationMap {
  const err: ValidationMap = {};
  if (!parseNumberOrFraction(f.surfaceArea, { label: 'Surface area' }).ok) err.surfaceArea = 'Area must exceed 0.';
  if (!parseNumberOrFraction(f.tileBoxes, { label: 'Tile boxes', allowZero: true, integerOnly: true }).ok) err.tileBoxes = 'Whole integer ≥ 0 required.';
  if (!parseNumberOrFraction(f.groutPacks, { label: 'Grout packs', allowZero: true, integerOnly: true }).ok) err.groutPacks = 'Whole integer ≥ 0 required.';
  if (!parseNumberOrFraction(f.adhesiveBags, { label: 'Adhesive bags', allowZero: true, integerOnly: true }).ok) err.adhesiveBags = 'Whole integer ≥ 0 required.';
  return err;
}

function computeTileCostForm(f: TileCostForm): TileCostResult {
  const n = (s: string) => parseNumberOrFraction(s, { allowZero: true }).value ?? 0;
  return calculateTileCost({
    surfaceArea: parseNumberOrFraction(f.surfaceArea).value!,
    tileBoxes: n(f.tileBoxes),
    pricePerBox: n(f.pricePerBox),
    groutPacks: n(f.groutPacks),
    pricePerGroutPack: n(f.pricePerGrout),
    adhesiveBags: n(f.adhesiveBags),
    pricePerAdhesiveBag: n(f.pricePerAdhesive),
    trimCost: n(f.trimCost),
    membraneAndExtras: n(f.extrasCost),
    laborRatePerArea: n(f.laborRate),
  });
}

function convertTileCostForm(f: TileCostForm, from: UnitSystem, to: UnitSystem): TileCostForm {
  const aF = from === 'imperial' ? 'sq_ft' : 'sq_m';
  const aT = to === 'imperial' ? 'sq_ft' : 'sq_m';
  const factor = from === 'imperial' ? 1 / 0.09290304 : 0.09290304;
  const lr = parseNumberOrFraction(f.laborRate, { allowZero: true }).value;
  return {
    ...f,
    surfaceArea: convertAreaString(f.surfaceArea, aF, aT, 2),
    laborRate: lr !== undefined ? String(Math.round(lr * factor * 100) / 100) : f.laborRate,
  };
}

const TileBudgetSvg: React.FC<{
  res: TileCostResult;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ res, svgRef, compact = false }) => {
  const items = [
    { label: 'Tile boxes', val: res.tileTotal, color: '#087B72' },
    { label: 'Adhesive', val: res.adhesiveTotal, color: '#5CA49B' },
    { label: 'Grout', val: res.groutTotal, color: '#9ED2C6' },
    { label: 'Trim & extras', val: res.trimTotal + res.extrasTotal, color: '#64748B' },
    { label: 'Labor', val: res.laborTotal, color: '#D2A26E' },
  ];
  const maxVal = Math.max(1, ...items.map((i) => i.val));
  const vbW = compact ? 320 : 520;
  const vbH = compact ? 165 : 210;
  const barMaxW = vbW - 180;

  return (
    <svg ref={svgRef} viewBox={`0 0 ${vbW} ${vbH}`} className="w-full max-w-[540px] h-auto" role="img" aria-label={`Tile project budget chart totaling ${formatCurrency(res.grandTotal)}`}>
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <text x="20" y="22" fontSize="12" fontWeight="600" fill="#101828">Itemized tile budget ({formatCurrency(res.grandTotal)})</text>
      {items.map((item, idx) => {
        const y = 38 + idx * 30;
        const w = (item.val / maxVal) * barMaxW;
        return (
          <g key={item.label}>
            <text x="20" y={y + 14} fontSize="11" fill="#344054">{item.label}</text>
            <rect x="112" y={y + 2} width={Math.max(2, w)} height="16" rx="3" fill={item.color} />
            <text x={118 + Math.max(2, w)} y={y + 14} fontSize="11" fontWeight="600" fill="#101828">{formatCurrency(item.val)}</text>
          </g>
        );
      })}
    </svg>
  );
};

export const TileCostTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const state = useToolState<TileCostForm, TileCostResult>({
    slug: tool.slug,
    exampleUnit: 'imperial',
    exampleForm: TOOL17_EXAMPLE,
    emptyForm: TOOL17_EMPTY,
    validate: validateTileCostForm,
    compute: (f) => computeTileCostForm(f),
    convertFormUnits: convertTileCostForm,
    formatAnnouncement: (res) => `Tile project budget totals ${formatCurrency(res.grandTotal)} (${formatCurrency(res.costPerArea)} per unit).`,
  });

  const { form, errors, unitSystem, result, submittedUnit } = state;
  const aU = unitSystem === 'imperial' ? 'sq ft' : 'm²';
  const outAL = submittedUnit === 'imperial' ? 'sq ft' : 'm²';

  const handleImportLocal = () => {
    const boxes = loadProjectFromDevice<{ boxes: number; netAreaSqM: number }>('linked_tile_boxes');
    const grout = loadProjectFromDevice<{ packs: number }>('linked_grout_packs');
    const adh = loadProjectFromDevice<{ bags: number }>('linked_adhesive_bags');
    if (!boxes && !grout && !adh) {
      setImportNotice('No locally saved counts found from Tile, Grout, or Adhesive tools yet.');
      return;
    }
    state.updateForm((p) => ({
      ...p,
      tileBoxes: boxes ? String(boxes.boxes) : p.tileBoxes,
      groutPacks: grout ? String(grout.packs) : p.groutPacks,
      adhesiveBags: adh ? String(adh.bags) : p.adhesiveBags,
    }));
    setImportNotice('Imported locally saved package counts. Press Calculate tile budget to refresh totals.');
  };

  const warnings = result.unpricedItems.length
    ? [`Unpriced items currently set to $0: ${result.unpricedItems.join(', ')}.`]
    : [];

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Tile supplies & labor"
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
      diagramTitle="Itemized supply & labor budget"
      diagramSvg={<TileBudgetSvg res={result} svgRef={svgRef} />}
      diagramTextEquivalent={`Materials ${formatCurrency(result.materialSubtotal)}, labor ${formatCurrency(result.laborTotal)}, grand total ${formatCurrency(result.grandTotal)} (${formatCurrency(result.costPerArea)} per ${outAL}).`}
      kpis={[
        { label: 'Material subtotal', value: formatCurrency(result.materialSubtotal) },
        { label: 'Installation labor', value: formatCurrency(result.laborTotal) },
        { label: 'Project total', value: formatCurrency(result.grandTotal) },
        { label: `Cost per ${outAL}`, value: formatCurrency(result.costPerArea) },
      ]}
      warnings={warnings}
      assumptions={[
        'Tile boxes, grout packs, and adhesive bags remain rounded to whole unopened units',
        'If imported quantities already include reserve waste, do not add extra waste again',
      ]}
      breakdownTable={{
        headers: ['Supply / charge', 'Quantity', 'Subtotal'],
        rows: [
          ['Tile boxes', `${form.tileBoxes} boxes × $${form.pricePerBox}`, formatCurrency(result.tileTotal)],
          ['Grout packs', `${form.groutPacks} packs × $${form.pricePerGrout}`, formatCurrency(result.groutTotal)],
          ['Adhesive bags', `${form.adhesiveBags} bags × $${form.pricePerAdhesive}`, formatCurrency(result.adhesiveTotal)],
          ['Edge trim & profiles', 'Lump sum', formatCurrency(result.trimTotal)],
          ['Membrane / spacers / extras', 'Lump sum', formatCurrency(result.extrasTotal)],
          ['Installation labor', `${form.surfaceArea} ${outAL} × $${form.laborRate}`, formatCurrency(result.laborTotal)],
          ['Total project budget', '—', formatCurrency(result.grandTotal)],
        ],
      }}
      pdfInputs={[
        { label: 'Tiled surface area', value: `${form.surfaceArea} ${aU}` },
        { label: 'Tile / grout / adhesive', value: `${form.tileBoxes} boxes, ${form.groutPacks} grout, ${form.adhesiveBags} adhesive` },
        { label: 'Labor rate', value: `$${form.laborRate}/${aU}` },
      ]}
      workedExampleDiagram={<TileBudgetSvg res={computeTileCostForm(TOOL17_EXAMPLE)} compact />}
      formContent={
        <>
          <div className="pb-2 border-b border-[#DCE3E8]">
            <button
              type="button"
              onClick={handleImportLocal}
              className="text-[12px] font-semibold text-[#087B72] hover:underline cursor-pointer"
            >
              Import locally saved counts (from Tools 3, 4, 9)
            </button>
            {importNotice && <p className="text-[12px] text-[#475467] mt-1">{importNotice}</p>}
          </div>
          <UnitInput label="Tiled surface area" value={form.surfaceArea} onChange={(v) => state.updateForm((p) => ({ ...p, surfaceArea: v }))} unit={aU} error={errors.surfaceArea} />
          <UnitInput label="Whole tile boxes" value={form.tileBoxes} onChange={(v) => state.updateForm((p) => ({ ...p, tileBoxes: v }))} unit="boxes" error={errors.tileBoxes} />
          <UnitInput label="Price per tile box" value={form.pricePerBox} onChange={(v) => state.updateForm((p) => ({ ...p, pricePerBox: v }))} unit="$" />
          <UnitInput label="Whole grout packs" value={form.groutPacks} onChange={(v) => state.updateForm((p) => ({ ...p, groutPacks: v }))} unit="packs" error={errors.groutPacks} />
          <UnitInput label="Price per grout pack" value={form.pricePerGrout} onChange={(v) => state.updateForm((p) => ({ ...p, pricePerGrout: v }))} unit="$" />
          <UnitInput label="Whole adhesive bags" value={form.adhesiveBags} onChange={(v) => state.updateForm((p) => ({ ...p, adhesiveBags: v }))} unit="bags" error={errors.adhesiveBags} />
          <UnitInput label="Price per adhesive bag" value={form.pricePerAdhesive} onChange={(v) => state.updateForm((p) => ({ ...p, pricePerAdhesive: v }))} unit="$" />
          <UnitInput label="Edge trim cost" value={form.trimCost} onChange={(v) => state.updateForm((p) => ({ ...p, trimCost: v }))} unit="$" />
          <UnitInput label="Membrane / extras" value={form.extrasCost} onChange={(v) => state.updateForm((p) => ({ ...p, extrasCost: v }))} unit="$" />
          <UnitInput label={`Labor rate per ${aU}`} value={form.laborRate} onChange={(v) => state.updateForm((p) => ({ ...p, laborRate: v }))} unit="$" />
        </>
      }
    />
  );
};
