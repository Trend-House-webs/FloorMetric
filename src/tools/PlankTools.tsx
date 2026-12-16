import React, { useRef } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ToolDefinition, ValidationMap } from '../lib/types';
import {
  UnitSystem,
  convertLengthString,
  formatNum,
  formatCurrency,
  fromMm,
  fromSqM,
  parseNumberOrFraction,
  toMm,
} from '../lib/units';
import { useToolState } from '../lib/useToolState';
import { ToolShell } from '../components/ToolShell';
import { PairedInput, SegmentedField, SelectField, UnitInput } from '../components/FormControls';
import {
  CutEdgeType,
  PlankDirection,
  PlankLayoutResult,
  StaggerType,
  WasteOptimizerResult,
  calculatePlankLayout,
  calculateWasteOptimizer,
} from '../engines/plankEngines';
import { downloadCsv } from '../lib/export';

interface CommonToolProps {
  tool: ToolDefinition;
  onNavigate?: (path: string) => void;
}

// ============================================================================
// TOOL 01: Flooring Layout Planner
// ============================================================================

interface PlankForm {
  roomLength: string;
  roomWidth: string;
  hasCutout: boolean;
  cutoutLength: string;
  cutoutWidth: string;
  plankLength: string;
  plankWidth: string;
  direction: PlankDirection;
  stagger: StaggerType;
  gap: string;
  minStarter: string;
  minJointSep: string;
  minReusable: string;
  kerf: string;
  reservePct: string;
  packCount: string;
  pricePerBox: string;
}

const TOOL01_EXAMPLE: PlankForm = {
  roomLength: '12',
  roomWidth: '10',
  hasCutout: false,
  cutoutLength: '3',
  cutoutWidth: '2',
  plankLength: '48',
  plankWidth: '6',
  direction: 'along-length',
  stagger: '1/3',
  gap: '0',
  minStarter: '0',
  minJointSep: '0',
  minReusable: '0',
  kerf: '0',
  reservePct: '0',
  packCount: '10',
  pricePerBox: '45',
};

const TOOL01_EMPTY: PlankForm = {
  ...TOOL01_EXAMPLE,
  roomLength: '',
  roomWidth: '',
  plankLength: '',
  plankWidth: '',
  packCount: '',
  pricePerBox: '0',
};

function validatePlankForm(f: PlankForm, unit: UnitSystem): ValidationMap {
  const err: ValidationMap = {};
  const roomUnit = unit === 'imperial' ? 'ft' : 'm';
  const plankUnit = unit === 'imperial' ? 'in' : 'mm';

  const rL = parseNumberOrFraction(f.roomLength, { label: 'Room length', allowFeetInches: true });
  const rW = parseNumberOrFraction(f.roomWidth, { label: 'Room width', allowFeetInches: true });
  if (!rL.ok) err.roomLength = rL.error;
  if (!rW.ok) err.roomWidth = rW.error;

  const pL = parseNumberOrFraction(f.plankLength, { label: 'Plank length' });
  const pW = parseNumberOrFraction(f.plankWidth, { label: 'Plank width' });
  if (!pL.ok) err.plankLength = pL.error;
  if (!pW.ok) err.plankWidth = pW.error;

  const gap = parseNumberOrFraction(f.gap, { label: 'Expansion gap', allowZero: true });
  if (!gap.ok) err.gap = gap.error;

  if (rL.ok && rW.ok && gap.ok) {
    const uL = toMm(rL.value!, roomUnit) - 2 * toMm(gap.value!, plankUnit);
    const uW = toMm(rW.value!, roomUnit) - 2 * toMm(gap.value!, plankUnit);
    if (uL <= 0) err.gap = 'Expansion gap exceeds room length.';
    if (uW <= 0) err.gap = 'Expansion gap exceeds room width.';

    if (f.hasCutout) {
      const cL = parseNumberOrFraction(f.cutoutLength, { label: 'Cutout length' });
      const cW = parseNumberOrFraction(f.cutoutWidth, { label: 'Cutout width' });
      if (!cL.ok) err.cutoutLength = cL.error;
      if (!cW.ok) err.cutoutWidth = cW.error;
      if (cL.ok && toMm(cL.value!, roomUnit) >= uL) err.cutoutLength = 'Cutout length must be smaller than usable room length.';
      if (cW.ok && toMm(cW.value!, roomUnit) >= uW) err.cutoutWidth = 'Cutout width must be smaller than usable room width.';
    }
  }

  const minS = parseNumberOrFraction(f.minStarter, { label: 'Minimum starter', allowZero: true });
  if (!minS.ok) err.minStarter = minS.error;
  const minJ = parseNumberOrFraction(f.minJointSep, { label: 'Minimum joint separation', allowZero: true });
  if (!minJ.ok) err.minJointSep = minJ.error;
  const minR = parseNumberOrFraction(f.minReusable, { label: 'Minimum reusable length', allowZero: true });
  if (!minR.ok) err.minReusable = minR.error;
  const kerf = parseNumberOrFraction(f.kerf, { label: 'Saw kerf', allowZero: true });
  if (!kerf.ok) err.kerf = kerf.error;
  const res = parseNumberOrFraction(f.reservePct, { label: 'Reserve %', allowZero: true, max: 100 });
  if (!res.ok) err.reservePct = res.error;
  const pack = parseNumberOrFraction(f.packCount, { label: 'Planks per box', integerOnly: true, min: 1 });
  if (!pack.ok) err.packCount = pack.error;
  const price = parseNumberOrFraction(f.pricePerBox, { label: 'Price per box', allowZero: true });
  if (!price.ok) err.pricePerBox = price.error;

  return err;
}

function computePlankForm(f: PlankForm, unit: UnitSystem): PlankLayoutResult {
  const roomUnit = unit === 'imperial' ? 'ft' : 'm';
  const plankUnit = unit === 'imperial' ? 'in' : 'mm';

  const rL = parseNumberOrFraction(f.roomLength, { allowFeetInches: true }).value!;
  const rW = parseNumberOrFraction(f.roomWidth, { allowFeetInches: true }).value!;
  const pL = parseNumberOrFraction(f.plankLength).value!;
  const pW = parseNumberOrFraction(f.plankWidth).value!;
  const gap = parseNumberOrFraction(f.gap, { allowZero: true }).value!;
  const cL = f.hasCutout ? parseNumberOrFraction(f.cutoutLength).value! : 0;
  const cW = f.hasCutout ? parseNumberOrFraction(f.cutoutWidth).value! : 0;

  return calculatePlankLayout({
    roomLengthMm: toMm(rL, roomUnit),
    roomWidthMm: toMm(rW, roomUnit),
    hasCutout: f.hasCutout,
    cutoutLengthMm: toMm(cL, roomUnit),
    cutoutWidthMm: toMm(cW, roomUnit),
    plankLengthMm: toMm(pL, plankUnit),
    plankWidthMm: toMm(pW, plankUnit),
    direction: f.direction,
    stagger: f.stagger,
    gapMm: toMm(gap, plankUnit),
    minStarterMm: toMm(parseNumberOrFraction(f.minStarter, { allowZero: true }).value!, plankUnit),
    minJointSepMm: toMm(parseNumberOrFraction(f.minJointSep, { allowZero: true }).value!, plankUnit),
    minReusableMm: toMm(parseNumberOrFraction(f.minReusable, { allowZero: true }).value!, plankUnit),
    kerfMm: toMm(parseNumberOrFraction(f.kerf, { allowZero: true }).value!, plankUnit),
    reservePct: parseNumberOrFraction(f.reservePct, { allowZero: true }).value!,
    packCount: parseNumberOrFraction(f.packCount, { integerOnly: true }).value!,
    pricePerBox: parseNumberOrFraction(f.pricePerBox, { allowZero: true }).value!,
  });
}

function convertPlankForm(f: PlankForm, from: UnitSystem, to: UnitSystem): PlankForm {
  const rFrom = from === 'imperial' ? 'ft' : 'm';
  const rTo = to === 'imperial' ? 'ft' : 'm';
  const pFrom = from === 'imperial' ? 'in' : 'mm';
  const pTo = to === 'imperial' ? 'in' : 'mm';
  return {
    ...f,
    roomLength: convertLengthString(f.roomLength, rFrom, rTo, 2),
    roomWidth: convertLengthString(f.roomWidth, rFrom, rTo, 2),
    cutoutLength: convertLengthString(f.cutoutLength, rFrom, rTo, 2),
    cutoutWidth: convertLengthString(f.cutoutWidth, rFrom, rTo, 2),
    plankLength: convertLengthString(f.plankLength, pFrom, pTo, 1),
    plankWidth: convertLengthString(f.plankWidth, pFrom, pTo, 1),
    gap: convertLengthString(f.gap, pFrom, pTo, 2),
    minStarter: convertLengthString(f.minStarter, pFrom, pTo, 1),
    minJointSep: convertLengthString(f.minJointSep, pFrom, pTo, 1),
    minReusable: convertLengthString(f.minReusable, pFrom, pTo, 1),
    kerf: convertLengthString(f.kerf, pFrom, pTo, 2),
  };
}

export const PlankLayoutSvg: React.FC<{
  result: PlankLayoutResult;
  unit: UnitSystem;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ result, unit, svgRef, compact = false }) => {
  const s = result.primary;
  const roomL = s.usableLengthMm;
  const roomW = s.usableWidthMm;
  const isAlongLen = s.direction === 'along-length';
  const drawW = isAlongLen ? roomL : roomW;
  const drawH = isAlongLen ? roomW : roomL;

  const vbW = compact ? 340 : 540;
  const vbH = compact ? 220 : 340;
  const padL = compact ? 42 : 66;
  const padT = compact ? 30 : 42;
  const padR = 20;
  const padB = 20;
  const availW = vbW - padL - padR;
  const availH = vbH - padT - padB;
  const scale = Math.min(availW / Math.max(drawW, 1), availH / Math.max(drawH, 1));
  const rx = padL + (availW - drawW * scale) / 2;
  const ry = padT + (availH - drawH * scale) / 2;
  const rw = drawW * scale;
  const rh = drawH * scale;

  const lenLabelUnit = unit === 'imperial' ? 'ft' : 'm';
  const subUnit = unit === 'imperial' ? 'in' : 'mm';
  const topLabel = `${formatNum(fromMm(drawW, lenLabelUnit), 2)} ${lenLabelUnit} (${formatNum(fromMm(drawW, subUnit), 0)} ${subUnit})`;
  const sideLabel = `${formatNum(fromMm(drawH, lenLabelUnit), 2)} ${lenLabelUnit} (${formatNum(fromMm(drawH, subUnit), 0)} ${subUnit})`;

  const fills = {
    full: '#D2A26E',
    'cut-new': '#EEDDC4',
    'reused-offcut': '#9ED2C6',
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${vbW} ${vbH}`}
      className="w-full max-w-[560px] h-auto"
      role="img"
      aria-label={`Plank layout diagram showing ${s.rowCount} rows and ${s.stockPlanks} stock planks`}
    >
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      {/* Top dimension */}
      <line x1={rx} y1={ry - 14} x2={rx + rw} y2={ry - 14} stroke="#475467" strokeWidth="1.2" />
      <text x={rx + rw / 2} y={ry - 20} textAnchor="middle" fontSize={compact ? 10 : 12} fontWeight="600" fill="#101828">
        {topLabel}
      </text>
      {/* Left dimension */}
      <line x1={rx - 14} y1={ry} x2={rx - 14} y2={ry + rh} stroke="#475467" strokeWidth="1.2" />
      <text
        x={rx - 22}
        y={ry + rh / 2}
        textAnchor="middle"
        fontSize={compact ? 10 : 12}
        fontWeight="600"
        fill="#101828"
        transform={`rotate(-90 ${rx - 22} ${ry + rh / 2})`}
      >
        {sideLabel}
      </text>

      {/* Outer perimeter frame */}
      <rect x={rx - 2} y={ry - 2} width={rw + 4} height={rh + 4} fill="#E2E8F0" stroke="#475467" strokeWidth="1.5" />

      {/* Planks */}
      {s.rows.slice(0, 60).map((row) =>
        row.pieces.map((p, idx) => {
          const px = rx + p.xMm * scale;
          const py = ry + row.yMm * scale;
          const pw = Math.max(0.5, p.widthMm * scale);
          const ph = Math.max(0.5, row.rowHeightMm * scale);
          const fill = p.flaggedShort ? '#FDE68A' : fills[p.source];
          return (
            <g key={`${row.rowIndex}-${idx}`}>
              <rect
                x={px}
                y={py}
                width={pw}
                height={ph}
                fill={fill}
                stroke="#7A5230"
                strokeWidth="0.8"
              />
              {!compact && pw > 34 && ph > 12 && (
                <text
                  x={px + pw / 2}
                  y={py + ph / 2 + 3}
                  textAnchor="middle"
                  fontSize="8.5"
                  fill="#101828"
                >
                  {formatNum(fromMm(p.widthMm, subUnit), 1)}
                </text>
              )}
            </g>
          );
        })
      )}
    </svg>
  );
};

export const FlooringLayoutPlannerTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<PlankForm, PlankLayoutResult>({
    slug: tool.slug,
    exampleUnit: 'imperial',
    exampleForm: TOOL01_EXAMPLE,
    emptyForm: TOOL01_EMPTY,
    validate: validatePlankForm,
    compute: computePlankForm,
    convertFormUnits: convertPlankForm,
    formatAnnouncement: (res, unit) => {
      const areaUnit = unit === 'imperial' ? 'sq ft' : 'm²';
      return `Updated layout: ${res.primary.rowCount} rows, ${res.primary.stockPlanks} stock planks, ${res.primary.boxes} boxes, ${formatNum(fromSqM(res.primary.installedAreaSqM, unit === 'imperial' ? 'sq_ft' : 'sq_m'), 1)} ${areaUnit}.`;
    },
  });

  const { form, errors, unitSystem, result, submittedUnit } = state;
  const rUnit = unitSystem === 'imperial' ? 'ft' : 'm';
  const pUnit = unitSystem === 'imperial' ? 'in' : 'mm';
  const outAreaUnit = submittedUnit === 'imperial' ? 'sq_ft' : 'sq_m';
  const outAreaLabel = submittedUnit === 'imperial' ? 'sq ft' : 'm²';
  const outSubUnit = submittedUnit === 'imperial' ? 'in' : 'mm';

  const primary = result.primary;
  const alt = result.alternate;

  const breakdownHeaders = ['Row', 'Starter', 'Full planks', 'End cut', 'New stock', 'Reused', 'Flags'];
  const breakdownRows = primary.rows.map((r) => [
    String(r.rowIndex),
    `${formatNum(fromMm(r.starterMm, outSubUnit), 1)} ${outSubUnit}`,
    String(r.fullPlankCount),
    `${formatNum(fromMm(r.endMm, outSubUnit), 1)} ${outSubUnit}`,
    String(r.newPlanksOpened),
    String(r.reusedCount),
    r.flags.length ? r.flags.join('; ') : 'OK',
  ]);

  const installedDisplay = formatNum(fromSqM(primary.installedAreaSqM, outAreaUnit), 2);
  const unusedDisplay = formatNum(fromSqM(primary.unusedAreaSqM, outAreaUnit), 2);

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Project dimensions"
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
      diagramTitle={`Layout preview (${formatNum(fromMm(primary.usableLengthMm, submittedUnit === 'imperial' ? 'ft' : 'm'), 2)} × ${formatNum(fromMm(primary.usableWidthMm, submittedUnit === 'imperial' ? 'ft' : 'm'), 2)} ${submittedUnit === 'imperial' ? 'ft' : 'm'})`}
      diagramSvg={<PlankLayoutSvg result={result} unit={submittedUnit} svgRef={svgRef} />}
      diagramLegend={
        <div className="space-y-2 text-[12px] text-[#344054]">
          <div className="flex items-center gap-2">
            <span className="w-4 h-3 rounded-xs bg-[#D2A26E] border border-[#7A5230] shrink-0" aria-hidden="true" />
            <span>Full plank</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-3 rounded-xs bg-[#EEDDC4] border border-[#7A5230] shrink-0" aria-hidden="true" />
            <span>Cut from new</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-3 rounded-xs bg-[#9ED2C6] border border-[#7A5230] shrink-0" aria-hidden="true" />
            <span>Reused offcut</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-3 rounded-xs bg-[#FDE68A] border border-[#7A5230] shrink-0" aria-hidden="true" />
            <span>Short cut flag</span>
          </div>
          <div className="pt-2 border-t border-[#DCE3E8] text-[11px] text-[#475467]">
            Alternate ({alt.direction === 'along-length' ? 'along length' : 'along width'}):{' '}
            <strong className="text-[#101828] tabular-nums">{alt.stockPlanks} planks</strong> ({alt.rowCount} rows)
          </div>
        </div>
      }
      diagramTextEquivalent={`Plank layout covering ${installedDisplay} ${outAreaLabel} across ${primary.rowCount} rows using ${primary.stockPlanks} stock planks (${primary.boxes} boxes). Alternate direction requires ${alt.stockPlanks} stock planks.`}
      kpis={[
        { label: 'Installed area', value: `${installedDisplay} ${outAreaLabel}` },
        { label: 'Stock planks', value: String(primary.stockPlanks), sublabel: `${primary.rowCount} rows` },
        { label: 'Boxes needed', value: String(primary.boxes), sublabel: result.costEstimate > 0 ? formatCurrency(result.costEstimate) : undefined },
        { label: 'Unused area', value: `${unusedDisplay} ${outAreaLabel}`, sublabel: `${formatNum(primary.wastePct, 1)}% surplus` },
      ]}
      warnings={primary.warnings}
      assumptions={[
        `Stagger: ${form.stagger}`,
        `Direction: ${primary.direction === 'along-length' ? 'Along length' : 'Along width'}`,
        `Reusable offcuts: ${parseNumberOrFraction(form.minReusable, { allowZero: true }).value === 0 ? 'Matched edge reuse (≥0)' : `≥ ${form.minReusable} ${pUnit}`}`,
        'Starter/end locking edges tracked separately',
      ]}
      breakdownTable={{ headers: breakdownHeaders, rows: breakdownRows }}
      extraCsvFilename="flooring-row-schedule.csv"
      pdfInputs={[
        { label: 'Room length × width', value: `${form.roomLength} × ${form.roomWidth} ${rUnit}` },
        { label: 'Plank dimensions', value: `${form.plankLength} × ${form.plankWidth} ${pUnit}` },
        { label: 'Stagger / direction', value: `${form.stagger} / ${form.direction}` },
        { label: 'Expansion gap / kerf', value: `${form.gap} / ${form.kerf} ${pUnit}` },
        { label: 'Pack count / price', value: `${form.packCount} planks / ${formatCurrency(Number(form.pricePerBox) || 0)}` },
      ]}
      workedExampleDiagram={
        <PlankLayoutSvg
          result={computePlankForm(TOOL01_EXAMPLE, 'imperial')}
          unit="imperial"
          compact
        />
      }
      formContent={
        <>
          <UnitInput label="Room length" value={form.roomLength} onChange={(v) => state.updateForm((p) => ({ ...p, roomLength: v }))} unit={rUnit} error={errors.roomLength} />
          <UnitInput label="Room width" value={form.roomWidth} onChange={(v) => state.updateForm((p) => ({ ...p, roomWidth: v }))} unit={rUnit} error={errors.roomWidth} />
          <PairedInput
            label="Plank dimensions"
            valueA={form.plankLength}
            valueB={form.plankWidth}
            onChangeA={(v) => state.updateForm((p) => ({ ...p, plankLength: v }))}
            onChangeB={(v) => state.updateForm((p) => ({ ...p, plankWidth: v }))}
            unitA={pUnit}
            unitB={pUnit}
            ariaLabelA="Plank length"
            ariaLabelB="Plank width"
            errorA={errors.plankLength}
            errorB={errors.plankWidth}
          />
          <SelectField
            label="Stagger pattern"
            value={form.stagger}
            onChange={(v) => state.updateForm((p) => ({ ...p, stagger: v as StaggerType }))}
            options={[
              { value: '1/3', label: '1/3 staggered offset' },
              { value: '1/2', label: '1/2 staggered offset' },
              { value: '1/4', label: '1/4 staggered offset' },
              { value: 'stepped', label: '4-row stepped pattern' },
            ]}
          />
          <UnitInput label="Expansion gap" value={form.gap} onChange={(v) => state.updateForm((p) => ({ ...p, gap: v }))} unit={pUnit} error={errors.gap} />
          <SegmentedField<PlankDirection>
            label="Direction"
            value={form.direction}
            onChange={(v) => state.updateForm((p) => ({ ...p, direction: v }))}
            options={[
              { value: 'along-length', label: 'Along length' },
              { value: 'along-width', label: 'Along width' },
            ]}
          />

          <details className="border border-[#DCE3E8] rounded-[8px] p-3 bg-[#FAFBFD]">
            <summary className="text-[13px] font-semibold text-[#344054] cursor-pointer">
              Advanced options (cutout, kerf, limits, box price)
            </summary>
            <div className="mt-3 space-y-2.5">
              <label className="flex items-center gap-2 text-[13px] text-[#344054] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.hasCutout}
                  onChange={(e) => state.updateForm((p) => ({ ...p, hasCutout: e.target.checked }))}
                  className="w-4 h-4 accent-[#087B72]"
                />
                <span>Include corner L-shaped cutout</span>
              </label>
              {form.hasCutout && (
                <PairedInput
                  label="Cutout size"
                  valueA={form.cutoutLength}
                  valueB={form.cutoutWidth}
                  onChangeA={(v) => state.updateForm((p) => ({ ...p, cutoutLength: v }))}
                  onChangeB={(v) => state.updateForm((p) => ({ ...p, cutoutWidth: v }))}
                  unitA={rUnit}
                  unitB={rUnit}
                  ariaLabelA="Cutout length"
                  ariaLabelB="Cutout width"
                  errorA={errors.cutoutLength}
                  errorB={errors.cutoutWidth}
                />
              )}
              <UnitInput label="Minimum starter/end" value={form.minStarter} onChange={(v) => state.updateForm((p) => ({ ...p, minStarter: v }))} unit={pUnit} error={errors.minStarter} />
              <UnitInput label="Min joint separation" value={form.minJointSep} onChange={(v) => state.updateForm((p) => ({ ...p, minJointSep: v }))} unit={pUnit} error={errors.minJointSep} />
              <UnitInput label="Min reusable offcut" value={form.minReusable} onChange={(v) => state.updateForm((p) => ({ ...p, minReusable: v }))} unit={pUnit} error={errors.minReusable} />
              <UnitInput label="Saw kerf" value={form.kerf} onChange={(v) => state.updateForm((p) => ({ ...p, kerf: v }))} unit={pUnit} error={errors.kerf} />
              <UnitInput label="Reserve allowance" value={form.reservePct} onChange={(v) => state.updateForm((p) => ({ ...p, reservePct: v }))} unit="%" error={errors.reservePct} />
              <UnitInput label="Planks per box" value={form.packCount} onChange={(v) => state.updateForm((p) => ({ ...p, packCount: v }))} unit="pcs" error={errors.packCount} />
              <UnitInput label="Price per box" value={form.pricePerBox} onChange={(v) => state.updateForm((p) => ({ ...p, pricePerBox: v }))} unit="$" error={errors.pricePerBox} />
            </div>
          </details>
        </>
      }
    />
  );
};

// ============================================================================
// TOOL 21: Flooring Waste Optimizer
// ============================================================================

interface CutRowInput {
  id: string;
  length: string;
  qty: string;
  edgeType: CutEdgeType;
}

interface OffcutRowInput {
  id: string;
  length: string;
  qty: string;
  edgeType: CutEdgeType;
}

interface WasteOptimizerForm {
  stockLength: string;
  kerf: string;
  minRemnant: string;
  cuts: CutRowInput[];
  offcuts: OffcutRowInput[];
}

const TOOL21_EXAMPLE: WasteOptimizerForm = {
  stockLength: '1200',
  kerf: '0',
  minRemnant: '200',
  cuts: [
    { id: 'Long cut', length: '800', qty: '2', edgeType: 'any' },
    { id: 'Short cut', length: '400', qty: '2', edgeType: 'any' },
  ],
  offcuts: [{ id: 'Inv-A', length: '400', qty: '2', edgeType: 'any' }],
};

const TOOL21_EMPTY: WasteOptimizerForm = {
  stockLength: '',
  kerf: '3',
  minRemnant: '200',
  cuts: [{ id: 'Cut 1', length: '', qty: '1', edgeType: 'any' }],
  offcuts: [],
};

function validateWasteForm(f: WasteOptimizerForm): ValidationMap {
  const err: ValidationMap = {};
  const s = parseNumberOrFraction(f.stockLength, { label: 'Stock plank length' });
  if (!s.ok) err.stockLength = s.error;
  const k = parseNumberOrFraction(f.kerf, { label: 'Kerf', allowZero: true });
  if (!k.ok) err.kerf = k.error;
  const mr = parseNumberOrFraction(f.minRemnant, { label: 'Min remnant', allowZero: true });
  if (!mr.ok) err.minRemnant = mr.error;
  if (f.cuts.length === 0) err.cuts = 'Add at least one required cut.';
  f.cuts.forEach((c, i) => {
    const cl = parseNumberOrFraction(c.length, { label: `Cut ${i + 1} length` });
    const cq = parseNumberOrFraction(c.qty, { label: `Cut ${i + 1} qty`, integerOnly: true, min: 1 });
    if (!cl.ok) err[`cut_len_${i}`] = cl.error;
    if (!cq.ok) err[`cut_qty_${i}`] = cq.error;
  });
  f.offcuts.forEach((o, i) => {
    const ol = parseNumberOrFraction(o.length, { label: `Offcut ${i + 1} length` });
    const oq = parseNumberOrFraction(o.qty, { label: `Offcut ${i + 1} qty`, integerOnly: true, min: 1 });
    if (!ol.ok) err[`off_len_${i}`] = ol.error;
    if (!oq.ok) err[`off_qty_${i}`] = oq.error;
  });
  return err;
}

function computeWasteForm(f: WasteOptimizerForm, unit: UnitSystem): WasteOptimizerResult {
  const u = unit === 'imperial' ? 'in' : 'mm';
  return calculateWasteOptimizer({
    stockLengthMm: toMm(parseNumberOrFraction(f.stockLength).value!, u),
    kerfMm: toMm(parseNumberOrFraction(f.kerf, { allowZero: true }).value!, u),
    minRemnantMm: toMm(parseNumberOrFraction(f.minRemnant, { allowZero: true }).value!, u),
    cuts: f.cuts.map((c) => ({
      id: c.id || 'Cut',
      lengthMm: toMm(parseNumberOrFraction(c.length).value!, u),
      qty: parseNumberOrFraction(c.qty, { integerOnly: true }).value!,
      edgeType: c.edgeType,
    })),
    offcuts: f.offcuts.map((o) => ({
      id: o.id || 'Offcut',
      lengthMm: toMm(parseNumberOrFraction(o.length).value!, u),
      qty: parseNumberOrFraction(o.qty, { integerOnly: true }).value!,
      edgeType: o.edgeType,
    })),
  });
}

function convertWasteForm(f: WasteOptimizerForm, from: UnitSystem, to: UnitSystem): WasteOptimizerForm {
  const uFrom = from === 'imperial' ? 'in' : 'mm';
  const uTo = to === 'imperial' ? 'in' : 'mm';
  return {
    ...f,
    stockLength: convertLengthString(f.stockLength, uFrom, uTo, 2),
    kerf: convertLengthString(f.kerf, uFrom, uTo, 2),
    minRemnant: convertLengthString(f.minRemnant, uFrom, uTo, 2),
    cuts: f.cuts.map((c) => ({ ...c, length: convertLengthString(c.length, uFrom, uTo, 2) })),
    offcuts: f.offcuts.map((o) => ({ ...o, length: convertLengthString(o.length, uFrom, uTo, 2) })),
  };
}

export const WasteCutMapSvg: React.FC<{
  result: WasteOptimizerResult;
  unit: UnitSystem;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ result, unit, svgRef, compact = false }) => {
  const boards = result.withInventory.boards.slice(0, compact ? 4 : 12);
  const u = unit === 'imperial' ? 'in' : 'mm';
  const maxLen = Math.max(1, ...boards.map((b) => b.initialLengthMm));
  const rowH = compact ? 24 : 28;
  const gap = compact ? 10 : 12;
  const vbW = compact ? 340 : 540;
  const padL = compact ? 58 : 74;
  const padR = 16;
  const vbH = Math.max(110, 30 + boards.length * (rowH + gap));
  const barW = vbW - padL - padR;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${vbW} ${vbH}`}
      className="w-full max-w-[560px] h-auto"
      role="img"
      aria-label={`Cut allocation map showing ${result.withInventory.newPlanksUsed} new planks and ${result.withInventory.inventoryUsedCount} inventory offcuts`}
    >
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      {boards.map((b, bi) => {
        const y = 16 + bi * (rowH + gap);
        let xOff = padL;
        return (
          <g key={b.sourceId}>
            <text x={padL - 8} y={y + rowH / 2 + 4} textAnchor="end" fontSize={compact ? 9 : 11} fontWeight="600" fill="#101828">
              {b.sourceId}
            </text>
            <rect
              x={padL}
              y={y}
              width={(b.initialLengthMm / maxLen) * barW}
              height={rowH}
              fill="#F1F5F9"
              stroke="#CBD5E1"
              strokeWidth="1"
            />
            {b.cuts.map((c, ci) => {
              const cw = (c.lengthMm / maxLen) * barW;
              const kw = (c.kerfMm / maxLen) * barW;
              const segX = xOff;
              xOff += cw + kw;
              return (
                <g key={ci}>
                  <rect
                    x={segX}
                    y={y}
                    width={Math.max(1, cw)}
                    height={rowH}
                    fill={b.sourceKind === 'inventory' ? '#9ED2C6' : '#087B72'}
                    stroke="#FFFFFF"
                    strokeWidth="1"
                  />
                  {!compact && cw > 38 && (
                    <text
                      x={segX + cw / 2}
                      y={y + rowH / 2 + 3.5}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="500"
                      fill={b.sourceKind === 'inventory' ? '#101828' : '#FFFFFF'}
                    >
                      {formatNum(fromMm(c.lengthMm, u), 0)} {u}
                    </text>
                  )}
                </g>
              );
            })}
            {b.remainingMm > 1 && !compact && (
              <text
                x={xOff + 4}
                y={y + rowH / 2 + 3.5}
                fontSize="9"
                fill="#475467"
              >
                +{formatNum(fromMm(b.remainingMm, u), 0)} {u}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};

export const FlooringWasteOptimizerTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<WasteOptimizerForm, WasteOptimizerResult>({
    slug: tool.slug,
    exampleUnit: 'metric',
    exampleForm: TOOL21_EXAMPLE,
    emptyForm: TOOL21_EMPTY,
    validate: validateWasteForm,
    compute: computeWasteForm,
    convertFormUnits: convertWasteForm,
    formatAnnouncement: (res) =>
      `Optimized cut plan: ${res.withInventory.newPlanksUsed} new planks required (${res.stockSaved} saved compared to ${res.baselineNoInventory.newPlanksUsed} without reuse).`,
  });

  const { form, errors, unitSystem, result, submittedUnit } = state;
  const u = unitSystem === 'imperial' ? 'in' : 'mm';
  const outU = submittedUnit === 'imperial' ? 'in' : 'mm';

  const tableHeaders = ['Source ID', 'Type', 'Cuts allocated', 'Leftover', 'Disposition'];
  const tableRows = result.withInventory.boards.map((b) => [
    b.sourceId,
    b.sourceKind === 'inventory' ? 'Inventory offcut' : 'New stock plank',
    b.cuts.map((c) => `${c.label} (${formatNum(fromMm(c.lengthMm, outU), 1)} ${outU})`).join(' + '),
    `${formatNum(fromMm(b.remainingMm, outU), 1)} ${outU}`,
    b.disposition === 'consumed'
      ? 'Fully used'
      : b.disposition === 'reusable-remnant'
      ? 'Saved remnant'
      : 'Unusable scrap',
  ]);

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Stock & offcut inventory"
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
      diagramTitle="Best-fit offcut allocation map"
      diagramSvg={<WasteCutMapSvg result={result} unit={submittedUnit} svgRef={svgRef} />}
      diagramLegend={
        <div className="space-y-2 text-[12px] text-[#344054]">
          <div className="flex items-center gap-2">
            <span className="w-4 h-3 rounded-xs bg-[#087B72] shrink-0" aria-hidden="true" />
            <span>From new plank</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-3 rounded-xs bg-[#9ED2C6] shrink-0" aria-hidden="true" />
            <span>From offcut stock</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-3 rounded-xs bg-[#F1F5F9] border border-[#CBD5E1] shrink-0" aria-hidden="true" />
            <span>Remaining length</span>
          </div>
        </div>
      }
      diagramTextEquivalent={`Allocation requires ${result.withInventory.newPlanksUsed} new planks versus ${result.baselineNoInventory.newPlanksUsed} baseline planks without offcut reuse, saving ${result.stockSaved} planks.`}
      kpis={[
        { label: 'New planks needed', value: String(result.withInventory.newPlanksUsed) },
        { label: 'No-reuse baseline', value: String(result.baselineNoInventory.newPlanksUsed) },
        { label: 'New stock saved', value: String(result.stockSaved) },
        {
          label: 'Saved remnants',
          value: `${formatNum(fromMm(result.withInventory.reusableRemnantMm, outU), 0)} ${outU}`,
          sublabel: `${result.withInventory.reusableRemnants.length} pieces`,
        },
      ]}
      warnings={result.oversizedCuts.map((m) => `Oversized cut cannot fit stock length: ${m}`)}
      assumptions={[
        'Heuristic: Best-Fit Decreasing (practical estimate, not guaranteed global optimum)',
        `Kerf applied between cuts: ${form.kerf} ${u}`,
        `Minimum saved remnant: ${form.minRemnant} ${u}`,
      ]}
      breakdownTable={{ headers: tableHeaders, rows: tableRows }}
      onDownloadCustomCsv={() =>
        downloadCsv(tableHeaders, tableRows, 'waste-optimizer-cut-list.csv')
      }
      pdfInputs={[
        { label: 'Stock plank length', value: `${form.stockLength} ${u}` },
        { label: 'Saw kerf / min remnant', value: `${form.kerf} / ${form.minRemnant} ${u}` },
        { label: 'Required cuts', value: form.cuts.map((c) => `${c.qty}× ${c.length} ${u}`).join(', ') },
        { label: 'Existing offcuts', value: form.offcuts.length ? form.offcuts.map((o) => `${o.qty}× ${o.length} ${u}`).join(', ') : 'None' },
      ]}
      workedExampleDiagram={
        <WasteCutMapSvg result={computeWasteForm(TOOL21_EXAMPLE, 'metric')} unit="metric" compact />
      }
      formContent={
        <>
          <UnitInput label="Stock plank length" value={form.stockLength} onChange={(v) => state.updateForm((p) => ({ ...p, stockLength: v }))} unit={u} error={errors.stockLength} />
          <UnitInput label="Saw kerf" value={form.kerf} onChange={(v) => state.updateForm((p) => ({ ...p, kerf: v }))} unit={u} error={errors.kerf} />
          <UnitInput label="Min saved remnant" value={form.minRemnant} onChange={(v) => state.updateForm((p) => ({ ...p, minRemnant: v }))} unit={u} error={errors.minRemnant} />

          <div className="pt-2 border-t border-[#DCE3E8] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#101828]">Required cuts</span>
              <button
                type="button"
                onClick={() =>
                  state.updateForm((p) => ({
                    ...p,
                    cuts: [...p.cuts, { id: `Cut ${p.cuts.length + 1}`, length: '400', qty: '1', edgeType: 'any' }],
                  }))
                }
                className="min-h-[44px] px-2 text-[13px] font-semibold text-[#087B72] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" /> Add cut
              </button>
            </div>
            {form.cuts.map((c, idx) => (
              <div key={idx} className="p-2.5 border border-[#DCE3E8] rounded-[8px] bg-[#FAFBFD] space-y-2 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={`Cut ${idx + 1} length (${u})`}
                    value={c.length}
                    onChange={(e) => {
                      const val = e.target.value;
                      state.updateForm((p) => ({
                        ...p,
                        cuts: p.cuts.map((x, i) => (i === idx ? { ...x, length: val } : x)),
                      }));
                    }}
                    placeholder={`Length (${u})`}
                    className="flex-1 min-w-0 h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px] tabular-nums"
                  />
                  <button
                    type="button"
                    aria-label={`Remove cut ${idx + 1}`}
                    disabled={form.cuts.length <= 1}
                    onClick={() =>
                      state.updateForm((p) => ({
                        ...p,
                        cuts: p.cuts.filter((_, i) => i !== idx),
                      }))
                    }
                    className="h-11 w-11 shrink-0 inline-flex items-center justify-center text-[#667085] hover:text-[#B42318] disabled:opacity-30 cursor-pointer rounded-[6px]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 min-w-0">
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={`Cut ${idx + 1} quantity`}
                    value={c.qty}
                    onChange={(e) => {
                      const val = e.target.value;
                      state.updateForm((p) => ({
                        ...p,
                        cuts: p.cuts.map((x, i) => (i === idx ? { ...x, qty: val } : x)),
                      }));
                    }}
                    placeholder="Qty"
                    className="w-full min-w-0 h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px] tabular-nums"
                  />
                  <select
                    aria-label={`Cut ${idx + 1} edge`}
                    value={c.edgeType}
                    onChange={(e) => {
                      const val = e.target.value as CutEdgeType;
                      state.updateForm((p) => ({
                        ...p,
                        cuts: p.cuts.map((x, i) => (i === idx ? { ...x, edgeType: val } : x)),
                      }));
                    }}
                    className="w-full min-w-0 h-11 px-2 rounded-[6px] border border-[#DCE3E8] text-[16px] sm:text-[13px] bg-white"
                  >
                    <option value="any">Any edge</option>
                    <option value="starter">Starter</option>
                    <option value="end">End</option>
                  </select>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-[#DCE3E8] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#101828]">Existing offcuts</span>
              <button
                type="button"
                onClick={() =>
                  state.updateForm((p) => ({
                    ...p,
                    offcuts: [...p.offcuts, { id: `Inv-${p.offcuts.length + 1}`, length: '400', qty: '1', edgeType: 'any' }],
                  }))
                }
                className="min-h-[44px] px-2 text-[13px] font-semibold text-[#087B72] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" /> Add offcut
              </button>
            </div>
            {form.offcuts.map((o, idx) => (
              <div key={idx} className="p-2.5 border border-[#DCE3E8] rounded-[8px] bg-[#FAFBFD] space-y-2 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={`Offcut ${idx + 1} length (${u})`}
                    value={o.length}
                    onChange={(e) => {
                      const val = e.target.value;
                      state.updateForm((p) => ({
                        ...p,
                        offcuts: p.offcuts.map((x, i) => (i === idx ? { ...x, length: val } : x)),
                      }));
                    }}
                    placeholder={`Length (${u})`}
                    className="flex-1 min-w-0 h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px] tabular-nums"
                  />
                  <button
                    type="button"
                    aria-label={`Remove offcut ${idx + 1}`}
                    onClick={() =>
                      state.updateForm((p) => ({
                        ...p,
                        offcuts: p.offcuts.filter((_, i) => i !== idx),
                      }))
                    }
                    className="h-11 w-11 shrink-0 inline-flex items-center justify-center text-[#667085] hover:text-[#B42318] cursor-pointer rounded-[6px]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 min-w-0">
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label={`Offcut ${idx + 1} quantity`}
                    value={o.qty}
                    onChange={(e) => {
                      const val = e.target.value;
                      state.updateForm((p) => ({
                        ...p,
                        offcuts: p.offcuts.map((x, i) => (i === idx ? { ...x, qty: val } : x)),
                      }));
                    }}
                    placeholder="Qty"
                    className="w-full min-w-0 h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px] tabular-nums"
                  />
                  <select
                    aria-label={`Offcut ${idx + 1} edge`}
                    value={o.edgeType}
                    onChange={(e) => {
                      const val = e.target.value as CutEdgeType;
                      state.updateForm((p) => ({
                        ...p,
                        offcuts: p.offcuts.map((x, i) => (i === idx ? { ...x, edgeType: val } : x)),
                      }));
                    }}
                    className="w-full min-w-0 h-11 px-2 rounded-[6px] border border-[#DCE3E8] text-[16px] sm:text-[13px] bg-white"
                  >
                    <option value="any">Any edge</option>
                    <option value="starter">Starter</option>
                    <option value="end">End</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </>
      }
    />
  );
};
