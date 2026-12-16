import React, { useRef } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ToolDefinition, ValidationMap } from '../lib/types';
import {
  KG_PER_LB,
  SQM_PER_SQFT,
  UnitSystem,
  convertAreaString,
  convertLengthString,
  formatCurrency,
  formatNum,
  fromMm,
  fromSqM,
  parseNumberOrFraction,
  roundTo,
  toMm,
  toSqM,
} from '../lib/units';
import { useToolState } from '../lib/useToolState';
import { ToolShell } from '../components/ToolShell';
import { SegmentedField, SelectField, UnitInput } from '../components/FormControls';
import {
  CarpetCalcResult,
  CarpetRollResult,
  FloorLevelingResult,
  SheetVinylResult,
  SkirtingResult,
  StairCarpetResult,
  calculateCarpet,
  calculateCarpetRoll,
  calculateFloorLeveling,
  calculateSheetVinyl,
  calculateSkirting,
  calculateStairCarpet,
} from '../engines/carpetFinishingEngines';
import { downloadCsv } from '../lib/export';

interface CommonToolProps {
  tool: ToolDefinition;
  onNavigate?: (path: string) => void;
}

const LITERS_PER_GAL = 3.785411784;

function convertPricePerAreaString(raw: string, from: UnitSystem, to: UnitSystem): string {
  if (from === to) return raw;
  const p = parseNumberOrFraction(raw, { allowZero: true });
  if (!p.ok || p.value === undefined) return raw;
  // $/m² -> $/sq ft multiplies by SQM_PER_SQFT; $/sq ft -> $/m² divides by SQM_PER_SQFT
  const next = to === 'imperial' ? p.value * SQM_PER_SQFT : p.value / SQM_PER_SQFT;
  return String(roundTo(next, 2));
}

function convertPricePerLinearString(raw: string, from: UnitSystem, to: UnitSystem): string {
  if (from === to) return raw;
  const p = parseNumberOrFraction(raw, { allowZero: true });
  if (!p.ok || p.value === undefined) return raw;
  // $/m -> $/ft multiplies by 0.3048; $/ft -> $/m divides by 0.3048
  const next = to === 'imperial' ? p.value * 0.3048 : p.value / 0.3048;
  return String(roundTo(next, 2));
}

function convertNumberScaleString(raw: string, factor: number, decimals = 2): string {
  const p = parseNumberOrFraction(raw, { allowZero: true });
  if (!p.ok || p.value === undefined) return raw;
  return String(roundTo(p.value * factor, decimals));
}

// ============================================================================
// TOOL 06: Carpet Calculator
// ============================================================================

interface CarpetForm {
  roomLength: string;
  roomWidth: string;
  rollWidth: string;
  runDirection: 'along-length' | 'along-width';
  allowRotation: boolean;
  trimPerDrop: string;
  patternRepeat: string;
  sellingIncrement: string;
  pricePerSqArea: string;
}

const TOOL06_EXAMPLE: CarpetForm = {
  roomLength: '4',
  roomWidth: '5',
  rollWidth: '3',
  runDirection: 'along-length',
  allowRotation: false,
  trimPerDrop: '0',
  patternRepeat: '0',
  sellingIncrement: '0',
  pricePerSqArea: '15',
};

const TOOL06_EMPTY: CarpetForm = {
  ...TOOL06_EXAMPLE,
  roomLength: '',
  roomWidth: '',
  rollWidth: '',
  pricePerSqArea: '0',
};

function validateCarpetForm(f: CarpetForm): ValidationMap {
  const err: ValidationMap = {};
  const rL = parseNumberOrFraction(f.roomLength, { label: 'Room length', allowFeetInches: true });
  const rW = parseNumberOrFraction(f.roomWidth, { label: 'Room width', allowFeetInches: true });
  const rw = parseNumberOrFraction(f.rollWidth, { label: 'Roll width', allowFeetInches: true });
  if (!rL.ok) err.roomLength = rL.error;
  if (!rW.ok) err.roomWidth = rW.error;
  if (!rw.ok) err.rollWidth = rw.error;

  const trim = parseNumberOrFraction(f.trimPerDrop, { label: 'Trim allowance', allowZero: true });
  if (!trim.ok) err.trimPerDrop = trim.error;
  const rep = parseNumberOrFraction(f.patternRepeat, { label: 'Pattern repeat', allowZero: true });
  if (!rep.ok) err.patternRepeat = rep.error;
  const inc = parseNumberOrFraction(f.sellingIncrement, { label: 'Selling increment', allowZero: true });
  if (!inc.ok) err.sellingIncrement = inc.error;
  const price = parseNumberOrFraction(f.pricePerSqArea, { label: 'Price per unit area', allowZero: true });
  if (!price.ok) err.pricePerSqArea = price.error;
  return err;
}

function computeCarpetForm(f: CarpetForm, unit: UnitSystem): CarpetCalcResult {
  const lu = unit === 'imperial' ? 'ft' : 'm';
  const su = unit === 'imperial' ? 'in' : 'm';
  const priceRaw = parseNumberOrFraction(f.pricePerSqArea, { allowZero: true }).value!;
  const pricePerSqM = unit === 'imperial' ? priceRaw / SQM_PER_SQFT : priceRaw;

  return calculateCarpet({
    roomLengthM: fromMm(toMm(parseNumberOrFraction(f.roomLength, { allowFeetInches: true }).value!, lu), 'm'),
    roomWidthM: fromMm(toMm(parseNumberOrFraction(f.roomWidth, { allowFeetInches: true }).value!, lu), 'm'),
    rollWidthM: fromMm(toMm(parseNumberOrFraction(f.rollWidth, { allowFeetInches: true }).value!, lu), 'm'),
    runDirection: f.runDirection,
    allowRotation: f.allowRotation,
    trimPerDropM: fromMm(toMm(parseNumberOrFraction(f.trimPerDrop, { allowZero: true }).value!, su), 'm'),
    patternRepeatM: fromMm(toMm(parseNumberOrFraction(f.patternRepeat, { allowZero: true }).value!, su), 'm'),
    sellingIncrementM: fromMm(toMm(parseNumberOrFraction(f.sellingIncrement, { allowZero: true }).value!, lu), 'm'),
    pricePerSqM,
  });
}

function convertCarpetForm(f: CarpetForm, from: UnitSystem, to: UnitSystem): CarpetForm {
  const lFrom = from === 'imperial' ? 'ft' : 'm';
  const lTo = to === 'imperial' ? 'ft' : 'm';
  const sFrom = from === 'imperial' ? 'in' : 'm';
  const sTo = to === 'imperial' ? 'in' : 'm';
  return {
    ...f,
    roomLength: convertLengthString(f.roomLength, lFrom, lTo, 2),
    roomWidth: convertLengthString(f.roomWidth, lFrom, lTo, 2),
    rollWidth: convertLengthString(f.rollWidth, lFrom, lTo, 2),
    trimPerDrop: convertLengthString(f.trimPerDrop, sFrom, sTo, 2),
    patternRepeat: convertLengthString(f.patternRepeat, sFrom, sTo, 2),
    sellingIncrement: convertLengthString(f.sellingIncrement, lFrom, lTo, 2),
    pricePerSqArea: convertPricePerAreaString(f.pricePerSqArea, from, to),
  };
}

export const CarpetSeamSvg: React.FC<{
  result: CarpetCalcResult;
  rollWidthM: number;
  unit: UnitSystem;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ result, rollWidthM, unit, svgRef, compact = false }) => {
  const p = result.primary;
  const lu = unit === 'imperial' ? 'ft' : 'm';
  const drawW = p.spanM;
  const drawH = p.runM;

  const vbW = compact ? 340 : 540;
  const vbH = compact ? 220 : 320;
  const padL = compact ? 42 : 60;
  const padT = compact ? 28 : 40;
  const padR = 22;
  const padB = 22;
  const availW = vbW - padL - padR;
  const availH = vbH - padT - padB;
  const scale = Math.min(availW / Math.max(drawW, 0.1), availH / Math.max(drawH, 0.1));
  const rx = padL + (availW - drawW * scale) / 2;
  const ry = padT + (availH - drawH * scale) / 2;
  const rw = drawW * scale;
  const rh = drawH * scale;

  const strips = Array.from({ length: p.drops }, (_, idx) => {
    const start = idx * rollWidthM;
    const end = Math.min(drawW, (idx + 1) * rollWidthM);
    const excessEnd = (idx + 1) * rollWidthM;
    return { idx, start, end, excessEnd };
  });

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${vbW} ${vbH}`}
      className="w-full max-w-[560px] h-auto"
      role="img"
      aria-label={`Carpet layout with ${p.drops} drops and ${p.seams} seams`}
    >
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <text x={rx + rw / 2} y={ry - 14} textAnchor="middle" fontSize={compact ? 10 : 12} fontWeight="600" fill="#101828">
        Span: {formatNum(fromMm(drawW * 1000, lu), 2)} {lu}
      </text>
      <text
        x={rx - 18}
        y={ry + rh / 2}
        textAnchor="middle"
        fontSize={compact ? 10 : 12}
        fontWeight="600"
        fill="#101828"
        transform={`rotate(-90 ${rx - 18} ${ry + rh / 2})`}
      >
        Run: {formatNum(fromMm(drawH * 1000, lu), 2)} {lu}
      </text>

      {strips.map((s) => {
        const sx = rx + s.start * scale;
        const usedW = Math.max(0, (s.end - s.start) * scale);
        const totalStripW = (s.excessEnd - s.start) * scale;
        return (
          <g key={s.idx}>
            <rect x={sx} y={ry} width={usedW} height={rh} fill={s.idx % 2 === 0 ? '#DCEEEB' : '#CBE5E1'} stroke="#087B72" strokeWidth="1" />
            {totalStripW > usedW + 1 && (
              <rect
                x={sx + usedW}
                y={ry}
                width={Math.min(totalStripW - usedW, rx + availW - (sx + usedW))}
                height={rh}
                fill="#FEF3C7"
                stroke="#D97706"
                strokeDasharray="3 2"
                strokeWidth="1"
              />
            )}
            {!compact && usedW > 40 && (
              <text x={sx + usedW / 2} y={ry + rh / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="600" fill="#0F4C46">
                Drop {s.idx + 1}
              </text>
            )}
          </g>
        );
      })}

      {/* Seam lines */}
      {p.seamPositionsM.map((pos, idx) => {
        const sx = rx + pos * scale;
        return (
          <g key={idx}>
            <line x1={sx} y1={ry - 4} x2={sx} y2={ry + rh + 4} stroke="#B42318" strokeWidth="2" strokeDasharray="5 3" />
            {!compact && (
              <text x={sx + 4} y={ry + rh + 15} fontSize="10" fontWeight="600" fill="#B42318">
                Seam @ {formatNum(fromMm(pos * 1000, lu), 2)} {lu}
              </text>
            )}
          </g>
        );
      })}

      <rect x={rx} y={ry} width={rw} height={rh} fill="none" stroke="#101828" strokeWidth="1.8" />
    </svg>
  );
};

export const CarpetCalculatorTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<CarpetForm, CarpetCalcResult>({
    slug: tool.slug,
    exampleUnit: 'metric',
    exampleForm: TOOL06_EXAMPLE,
    emptyForm: TOOL06_EMPTY,
    validate: validateCarpetForm,
    compute: computeCarpetForm,
    convertFormUnits: convertCarpetForm,
    formatAnnouncement: (res, unit) => {
      const lu = unit === 'imperial' ? 'ft' : 'm';
      const au = unit === 'imperial' ? 'sq ft' : 'm²';
      return `Carpet plan updated: ${res.primary.drops} drops, ${formatNum(fromMm(res.primary.linearLengthM * 1000, lu), 2)} linear ${lu}, ${formatNum(fromSqM(res.primary.billedAreaSqM, unit === 'imperial' ? 'sq_ft' : 'sq_m'), 2)} ${au}.`;
    },
  });

  const { form, submittedForm, errors, unitSystem, result, submittedUnit } = state;
  const lu = unitSystem === 'imperial' ? 'ft' : 'm';
  const su = unitSystem === 'imperial' ? 'in' : 'm';
  const outLu = submittedUnit === 'imperial' ? 'ft' : 'm';
  const outAu = submittedUnit === 'imperial' ? 'sq ft' : 'm²';
  const outAreaKey = submittedUnit === 'imperial' ? 'sq_ft' : 'sq_m';
  const p = result.primary;

  const rollWidthM = fromMm(toMm(parseNumberOrFraction(submittedForm.rollWidth, { allowFeetInches: true }).value || 3, outLu), 'm');
  const rows = [
    [
      'Primary',
      p.direction === 'along-length' ? 'Along length' : 'Along width',
      String(p.drops),
      String(p.seams),
      `${formatNum(fromMm(p.dropLengthM * 1000, outLu), 2)} ${outLu}`,
      `${formatNum(fromMm(p.linearLengthM * 1000, outLu), 2)} ${outLu}`,
      `${formatNum(fromSqM(p.billedAreaSqM, outAreaKey), 2)} ${outAu}`,
      formatCurrency(p.cost),
    ],
  ];
  if (result.alternate) {
    const a = result.alternate;
    rows.push([
      'Rotated option',
      a.direction === 'along-length' ? 'Along length' : 'Along width',
      String(a.drops),
      String(a.seams),
      `${formatNum(fromMm(a.dropLengthM * 1000, outLu), 2)} ${outLu}`,
      `${formatNum(fromMm(a.linearLengthM * 1000, outLu), 2)} ${outLu}`,
      `${formatNum(fromSqM(a.billedAreaSqM, outAreaKey), 2)} ${outAu}`,
      formatCurrency(a.cost),
    ]);
  }
  const headers = ['Option', 'Direction', 'Drops', 'Seams', 'Each drop', 'Linear length', 'Billed area', 'Cost'];

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Room & carpet roll"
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
      diagramTitle={`Carpet roll drops (${p.drops} ${p.drops === 1 ? 'drop' : 'drops'}, ${p.seams} ${p.seams === 1 ? 'seam' : 'seams'})`}
      diagramSvg={<CarpetSeamSvg result={result} rollWidthM={rollWidthM} unit={submittedUnit} svgRef={svgRef} />}
      diagramLegend={
        <div className="space-y-2 text-[12px] text-[#344054]">
          <div className="flex items-center gap-2">
            <span className="w-4 h-3 rounded-xs bg-[#DCEEEB] border border-[#087B72]" aria-hidden="true" />
            <span>Installed room area</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-3 rounded-xs bg-[#FEF3C7] border border-[#D97706]" aria-hidden="true" />
            <span>Offcut strip billed on roll</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-0.5 bg-[#B42318]" aria-hidden="true" />
            <span>Carpet seam line</span>
          </div>
        </div>
      }
      diagramTextEquivalent={`Broadloom plan requires ${p.drops} drops with ${p.seams} seam(s), totaling ${formatNum(fromMm(p.linearLengthM * 1000, outLu), 2)} linear ${outLu} and ${formatNum(fromSqM(p.billedAreaSqM, outAreaKey), 2)} ${outAu} billed area.`}
      kpis={[
        { label: 'Drops needed', value: String(p.drops), sublabel: `${p.seams} ${p.seams === 1 ? 'seam' : 'seams'}` },
        { label: 'Linear length', value: `${formatNum(fromMm(p.linearLengthM * 1000, outLu), 2)} ${outLu}` },
        { label: 'Billed area', value: `${formatNum(fromSqM(p.billedAreaSqM, outAreaKey), 2)} ${outAu}`, sublabel: `${formatNum(fromSqM(p.netFloorAreaSqM, outAreaKey), 2)} ${outAu} net` },
        { label: 'Estimated cost', value: formatCurrency(p.cost) },
      ]}
      assumptions={[
        `Directional pile rotation allowed: ${form.allowRotation ? 'Yes' : 'No (single nap direction)'}`,
        `Pattern repeat: ${form.patternRepeat} ${su}`,
        'Offcut strips from edge drops are not automatically pieced across cross-seams',
      ]}
      breakdownTable={{ headers, rows }}
      onDownloadCustomCsv={() => downloadCsv(headers, rows, 'carpet-roll-plan.csv')}
      pdfInputs={[
        { label: 'Room (L × W)', value: `${form.roomLength} × ${form.roomWidth} ${lu}` },
        { label: 'Roll width', value: `${form.rollWidth} ${lu}` },
        { label: 'Direction', value: form.runDirection },
        { label: 'Trim / pattern repeat', value: `${form.trimPerDrop} / ${form.patternRepeat} ${su}` },
        { label: 'Price per unit area', value: `$${form.pricePerSqArea} / ${unitSystem === 'imperial' ? 'sq ft' : 'm²'}` },
      ]}
      workedExampleDiagram={
        <CarpetSeamSvg result={computeCarpetForm(TOOL06_EXAMPLE, 'metric')} rollWidthM={3} unit="metric" compact />
      }
      formContent={
        <>
          <UnitInput label="Room length" value={form.roomLength} onChange={(v) => state.updateForm((p) => ({ ...p, roomLength: v }))} unit={lu} error={errors.roomLength} />
          <UnitInput label="Room width" value={form.roomWidth} onChange={(v) => state.updateForm((p) => ({ ...p, roomWidth: v }))} unit={lu} error={errors.roomWidth} />
          <UnitInput label="Roll width" value={form.rollWidth} onChange={(v) => state.updateForm((p) => ({ ...p, rollWidth: v }))} unit={lu} error={errors.rollWidth} />
          <SegmentedField<'along-length' | 'along-width'>
            label="Run direction"
            value={form.runDirection}
            onChange={(v) => state.updateForm((p) => ({ ...p, runDirection: v }))}
            options={[
              { value: 'along-length', label: 'Along length' },
              { value: 'along-width', label: 'Along width' },
            ]}
          />
          <label className="flex items-center gap-2 text-[13px] text-[#344054] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={form.allowRotation}
              onChange={(e) => state.updateForm((p) => ({ ...p, allowRotation: e.target.checked }))}
              className="w-4 h-4 accent-[#087B72]"
            />
            <span>Compare rotated direction (only if carpet pile has no directional nap)</span>
          </label>
          <UnitInput label="Trim allowance per drop" value={form.trimPerDrop} onChange={(v) => state.updateForm((p) => ({ ...p, trimPerDrop: v }))} unit={su} error={errors.trimPerDrop} />
          <UnitInput label="Pattern repeat" value={form.patternRepeat} onChange={(v) => state.updateForm((p) => ({ ...p, patternRepeat: v }))} unit={su} error={errors.patternRepeat} />
          <UnitInput label="Selling increment" value={form.sellingIncrement} onChange={(v) => state.updateForm((p) => ({ ...p, sellingIncrement: v }))} unit={lu} error={errors.sellingIncrement} hint="0 = exact" />
          <UnitInput label={`Price per ${unitSystem === 'imperial' ? 'sq ft' : 'm²'}`} value={form.pricePerSqArea} onChange={(v) => state.updateForm((p) => ({ ...p, pricePerSqArea: v }))} unit="$" error={errors.pricePerSqArea} />
        </>
      }
    />
  );
};

// ============================================================================
// TOOL 07: Stair Carpet Calculator
// ============================================================================

interface StairFlightForm {
  label: string;
  treadCount: string;
  treadDepth: string;
  riserCount: string;
  riserHeight: string;
  perStepReturn: string;
  landingRun: string;
  extraLength: string;
}

interface StairForm {
  runnerWidth: string;
  pricePerSqArea: string;
  flight1: StairFlightForm;
  hasFlight2: boolean;
  flight2: StairFlightForm;
}

const TOOL07_EXAMPLE: StairForm = {
  runnerWidth: '0.8',
  pricePerSqArea: '40',
  flight1: {
    label: 'Main flight',
    treadCount: '12',
    treadDepth: '0.25',
    riserCount: '13',
    riserHeight: '0.18',
    perStepReturn: '0',
    landingRun: '1',
    extraLength: '0.16',
  },
  hasFlight2: false,
  flight2: {
    label: 'Upper flight',
    treadCount: '4',
    treadDepth: '0.25',
    riserCount: '5',
    riserHeight: '0.18',
    perStepReturn: '0',
    landingRun: '0',
    extraLength: '0.1',
  },
};

const TOOL07_EMPTY: StairForm = {
  ...TOOL07_EXAMPLE,
  runnerWidth: '',
  pricePerSqArea: '0',
  flight1: { ...TOOL07_EXAMPLE.flight1, treadCount: '', treadDepth: '', riserCount: '', riserHeight: '' },
};

function validateStairFlight(fl: StairFlightForm, prefix: string, label: string, err: ValidationMap) {
  const tc = parseNumberOrFraction(fl.treadCount, { label: `${label} tread count`, integerOnly: true, allowZero: true });
  const td = parseNumberOrFraction(fl.treadDepth, { label: `${label} tread depth`, allowZero: true });
  const rc = parseNumberOrFraction(fl.riserCount, { label: `${label} riser count`, integerOnly: true, allowZero: true });
  const rh = parseNumberOrFraction(fl.riserHeight, { label: `${label} riser height`, allowZero: true });
  const ret = parseNumberOrFraction(fl.perStepReturn, { label: `${label} return`, allowZero: true });
  const lr = parseNumberOrFraction(fl.landingRun, { label: `${label} landing`, allowZero: true });
  const ex = parseNumberOrFraction(fl.extraLength, { label: `${label} extra length`, allowZero: true });
  if (!tc.ok) err[`${prefix}_tc`] = tc.error;
  if (!td.ok) err[`${prefix}_td`] = td.error;
  if (!rc.ok) err[`${prefix}_rc`] = rc.error;
  if (!rh.ok) err[`${prefix}_rh`] = rh.error;
  if (!ret.ok) err[`${prefix}_ret`] = ret.error;
  if (!lr.ok) err[`${prefix}_lr`] = lr.error;
  if (!ex.ok) err[`${prefix}_ex`] = ex.error;
}

function validateStairForm(f: StairForm): ValidationMap {
  const err: ValidationMap = {};
  const rw = parseNumberOrFraction(f.runnerWidth, { label: 'Runner width' });
  if (!rw.ok) err.runnerWidth = rw.error;
  const pr = parseNumberOrFraction(f.pricePerSqArea, { label: 'Price per area', allowZero: true });
  if (!pr.ok) err.pricePerSqArea = pr.error;
  validateStairFlight(f.flight1, 'f1', 'Flight 1', err);
  if (f.hasFlight2) validateStairFlight(f.flight2, 'f2', 'Flight 2', err);
  return err;
}

function computeStairForm(f: StairForm, unit: UnitSystem): StairCarpetResult {
  const stepUnit = unit === 'imperial' ? 'in' : 'm';
  const flights = [f.flight1, ...(f.hasFlight2 ? [f.flight2] : [])].map((fl) => ({
    label: fl.label,
    treadCount: parseNumberOrFraction(fl.treadCount, { integerOnly: true, allowZero: true }).value!,
    treadDepthM: fromMm(toMm(parseNumberOrFraction(fl.treadDepth, { allowZero: true }).value!, stepUnit), 'm'),
    riserCount: parseNumberOrFraction(fl.riserCount, { integerOnly: true, allowZero: true }).value!,
    riserHeightM: fromMm(toMm(parseNumberOrFraction(fl.riserHeight, { allowZero: true }).value!, stepUnit), 'm'),
    perStepReturnM: fromMm(toMm(parseNumberOrFraction(fl.perStepReturn, { allowZero: true }).value!, stepUnit), 'm'),
    landingRunM: fromMm(toMm(parseNumberOrFraction(fl.landingRun, { allowZero: true }).value!, stepUnit), 'm'),
    extraLengthM: fromMm(toMm(parseNumberOrFraction(fl.extraLength, { allowZero: true }).value!, stepUnit), 'm'),
  }));
  const pRaw = parseNumberOrFraction(f.pricePerSqArea, { allowZero: true }).value!;
  return calculateStairCarpet({
    runnerWidthM: fromMm(toMm(parseNumberOrFraction(f.runnerWidth).value!, stepUnit), 'm'),
    pricePerSqM: unit === 'imperial' ? pRaw / SQM_PER_SQFT : pRaw,
    flights,
  });
}

function convertStairFlight(fl: StairFlightForm, from: UnitSystem, to: UnitSystem): StairFlightForm {
  const fu = from === 'imperial' ? 'in' : 'm';
  const tu = to === 'imperial' ? 'in' : 'm';
  return {
    ...fl,
    treadDepth: convertLengthString(fl.treadDepth, fu, tu, 2),
    riserHeight: convertLengthString(fl.riserHeight, fu, tu, 2),
    perStepReturn: convertLengthString(fl.perStepReturn, fu, tu, 2),
    landingRun: convertLengthString(fl.landingRun, fu, tu, 2),
    extraLength: convertLengthString(fl.extraLength, fu, tu, 2),
  };
}

function convertStairForm(f: StairForm, from: UnitSystem, to: UnitSystem): StairForm {
  const fu = from === 'imperial' ? 'in' : 'm';
  const tu = to === 'imperial' ? 'in' : 'm';
  return {
    ...f,
    runnerWidth: convertLengthString(f.runnerWidth, fu, tu, 2),
    pricePerSqArea: convertPricePerAreaString(f.pricePerSqArea, from, to),
    flight1: convertStairFlight(f.flight1, from, to),
    flight2: convertStairFlight(f.flight2, from, to),
  };
}

export const StairProfileSvg: React.FC<{
  flights: { treadCount: number; treadDepthM: number; riserCount: number; riserHeightM: number; landingRunM: number }[];
  result: StairCarpetResult;
  unit: UnitSystem;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ flights, result, unit, svgRef, compact = false }) => {
  const f = flights[0] || { treadCount: 12, treadDepthM: 0.25, riserCount: 13, riserHeightM: 0.18, landingRunM: 1 };
  const steps = Math.max(1, Math.min(18, f.treadCount || 1));
  const risers = Math.max(1, Math.min(19, f.riserCount || 1));
  const totalRun = steps * f.treadDepthM + Math.max(0.2, f.landingRunM);
  const totalRise = risers * f.riserHeightM;

  const vbW = compact ? 340 : 540;
  const vbH = compact ? 220 : 320;
  const padL = compact ? 34 : 52;
  const padT = compact ? 24 : 36;
  const padR = 24;
  const padB = compact ? 32 : 42;
  const scale = Math.min((vbW - padL - padR) / Math.max(totalRun, 0.2), (vbH - padT - padB) / Math.max(totalRise, 0.2));
  const startX = padL;
  const startY = vbH - padB;

  const points: [number, number][] = [[startX, startY]];
  let cx = startX;
  let cy = startY;
  for (let i = 0; i < Math.max(steps, risers); i++) {
    if (i < risers) {
      cy -= f.riserHeightM * scale;
      points.push([cx, cy]);
    }
    if (i < steps) {
      cx += f.treadDepthM * scale;
      points.push([cx, cy]);
    }
  }
  if (f.landingRunM > 0) {
    cx += f.landingRunM * scale;
    points.push([cx, cy]);
  }
  const polyStr = points.map((pt) => `${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(' ');
  const lu = unit === 'imperial' ? 'ft' : 'm';

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${vbW} ${vbH}`}
      className="w-full max-w-[560px] h-auto"
      role="img"
      aria-label={`Stair side elevation showing ${f.treadCount} treads, ${f.riserCount} risers, and total runner ${formatNum(fromMm(result.totalRunnerLengthM * 1000, lu), 2)} ${lu}`}
    >
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <polygon points={`${polyStr} ${cx.toFixed(1)},${startY.toFixed(1)}`} fill="#F1F5F9" stroke="none" />
      <polyline points={polyStr} fill="none" stroke="#475467" strokeWidth="5" strokeLinejoin="round" />
      <polyline points={polyStr} fill="none" stroke="#087B72" strokeWidth="2.5" strokeLinejoin="round" />

      <text x={vbW / 2} y={vbH - 10} textAnchor="middle" fontSize={compact ? 10 : 12} fontWeight="600" fill="#101828">
        Total runner: {formatNum(fromMm(result.totalRunnerLengthM * 1000, lu), 2)} {lu}
        {flights.length > 1 ? ` (${flights.length} flights)` : ''}
      </text>
      {!compact && (
        <text x={padL} y={padT - 8} fontSize="11" fill="#475467">
          {f.riserCount} risers × {formatNum(fromMm(f.riserHeightM * 1000, unit === 'imperial' ? 'in' : 'cm'), 1)} {unit === 'imperial' ? 'in' : 'cm'} · {f.treadCount} treads
        </text>
      )}
    </svg>
  );
};

export const StairCarpetTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<StairForm, StairCarpetResult>({
    slug: tool.slug,
    exampleUnit: 'metric',
    exampleForm: TOOL07_EXAMPLE,
    emptyForm: TOOL07_EMPTY,
    validate: validateStairForm,
    compute: computeStairForm,
    convertFormUnits: convertStairForm,
    formatAnnouncement: (res, unit) => {
      const lu = unit === 'imperial' ? 'ft' : 'm';
      return `Stair runner updated: ${formatNum(fromMm(res.totalRunnerLengthM * 1000, lu), 2)} ${lu} total length.`;
    },
  });

  const { form, submittedForm, errors, unitSystem, result, submittedUnit } = state;
  const su = unitSystem === 'imperial' ? 'in' : 'm';
  const outSu = submittedUnit === 'imperial' ? 'in' : 'm';
  const outLu = submittedUnit === 'imperial' ? 'ft' : 'm';
  const outAu = submittedUnit === 'imperial' ? 'sq ft' : 'm²';
  const outAreaKey = submittedUnit === 'imperial' ? 'sq_ft' : 'sq_m';

  const headers = ['Section', 'Treads', 'Risers', 'Returns', 'Landing + Extra', 'Section total'];
  const rows = result.flightSummaries.map((fl) => [
    fl.label,
    `${formatNum(fromMm(fl.treadLengthM * 1000, outLu), 2)} ${outLu}`,
    `${formatNum(fromMm(fl.riserLengthM * 1000, outLu), 2)} ${outLu}`,
    `${formatNum(fromMm(fl.returnLengthM * 1000, outLu), 2)} ${outLu}`,
    `${formatNum(fromMm((fl.landingRunM + fl.extraLengthM) * 1000, outLu), 2)} ${outLu}`,
    `${formatNum(fromMm(fl.flightTotalM * 1000, outLu), 2)} ${outLu}`,
  ]);

  const parsedF1 = {
    treadCount: parseNumberOrFraction(submittedForm.flight1.treadCount, { allowZero: true }).value || 12,
    treadDepthM: fromMm(toMm(parseNumberOrFraction(submittedForm.flight1.treadDepth, { allowZero: true }).value || 0.25, outSu), 'm'),
    riserCount: parseNumberOrFraction(submittedForm.flight1.riserCount, { allowZero: true }).value || 13,
    riserHeightM: fromMm(toMm(parseNumberOrFraction(submittedForm.flight1.riserHeight, { allowZero: true }).value || 0.18, outSu), 'm'),
    landingRunM: fromMm(toMm(parseNumberOrFraction(submittedForm.flight1.landingRun, { allowZero: true }).value || 0, outSu), 'm'),
  };

  const renderFlight = (key: 'flight1' | 'flight2', prefix: 'f1' | 'f2', title: string) => {
    const fl = form[key];
    const patch = (k: keyof StairFlightForm, v: string) =>
      state.updateForm((p) => ({ ...p, [key]: { ...p[key], [k]: v } }));
    return (
      <div className="space-y-2.5 pt-2 border-t border-[#DCE3E8]">
        <div className="text-[13px] font-semibold text-[#101828]">{title}</div>
        <UnitInput label="Tread count" value={fl.treadCount} onChange={(v) => patch('treadCount', v)} unit="treads" error={errors[`${prefix}_tc`]} />
        <UnitInput label="Tread depth" value={fl.treadDepth} onChange={(v) => patch('treadDepth', v)} unit={su} error={errors[`${prefix}_td`]} />
        <UnitInput label="Riser count" value={fl.riserCount} onChange={(v) => patch('riserCount', v)} unit="risers" error={errors[`${prefix}_rc`]} />
        <UnitInput label="Riser height" value={fl.riserHeight} onChange={(v) => patch('riserHeight', v)} unit={su} error={errors[`${prefix}_rh`]} />
        <UnitInput label="Return per step" value={fl.perStepReturn} onChange={(v) => patch('perStepReturn', v)} unit={su} error={errors[`${prefix}_ret`]} />
        <UnitInput label="Landing run" value={fl.landingRun} onChange={(v) => patch('landingRun', v)} unit={su} error={errors[`${prefix}_lr`]} />
        <UnitInput label="Extra fitting allowance" value={fl.extraLength} onChange={(v) => patch('extraLength', v)} unit={su} error={errors[`${prefix}_ex`]} />
      </div>
    );
  };

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Staircase measurements"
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
      diagramTitle="Stair profile & runner path"
      diagramSvg={<StairProfileSvg flights={[parsedF1]} result={result} unit={submittedUnit} svgRef={svgRef} />}
      diagramTextEquivalent={`Stair runner totals ${formatNum(fromMm(result.totalRunnerLengthM * 1000, outLu), 2)} ${outLu} (${formatNum(fromSqM(result.totalAreaSqM, outAreaKey), 2)} ${outAu}).`}
      kpis={[
        { label: 'Total runner length', value: `${formatNum(fromMm(result.totalRunnerLengthM * 1000, outLu), 2)} ${outLu}` },
        { label: 'Stair steps run', value: `${formatNum(fromMm(result.totalStairRunM * 1000, outLu), 2)} ${outLu}` },
        { label: 'Runner carpet area', value: `${formatNum(fromSqM(result.totalAreaSqM, outAreaKey), 2)} ${outAu}` },
        { label: 'Estimated cost', value: formatCurrency(result.totalCost) },
      ]}
      assumptions={[
        'Treads and risers are summed independently across each flight',
        'Bullnose or waterfall fitting returns add to each tread depth',
        'Check directional pile direction when joining across landings',
      ]}
      breakdownTable={{ headers, rows }}
      onDownloadCustomCsv={() => downloadCsv(headers, rows, 'stair-carpet-schedule.csv')}
      pdfInputs={[
        { label: 'Runner width', value: `${form.runnerWidth} ${su}` },
        { label: 'Flight 1 steps', value: `${form.flight1.treadCount} treads × ${form.flight1.treadDepth} ${su}, ${form.flight1.riserCount} risers × ${form.flight1.riserHeight} ${su}` },
        { label: 'Landing / extra', value: `${form.flight1.landingRun} / ${form.flight1.extraLength} ${su}` },
      ]}
      workedExampleDiagram={
        <StairProfileSvg
          flights={[{ treadCount: 12, treadDepthM: 0.25, riserCount: 13, riserHeightM: 0.18, landingRunM: 1 }]}
          result={computeStairForm(TOOL07_EXAMPLE, 'metric')}
          unit="metric"
          compact
        />
      }
      formContent={
        <>
          <UnitInput label="Runner width" value={form.runnerWidth} onChange={(v) => state.updateForm((p) => ({ ...p, runnerWidth: v }))} unit={su} error={errors.runnerWidth} />
          <UnitInput label={`Price per ${unitSystem === 'imperial' ? 'sq ft' : 'm²'}`} value={form.pricePerSqArea} onChange={(v) => state.updateForm((p) => ({ ...p, pricePerSqArea: v }))} unit="$" error={errors.pricePerSqArea} />
          {renderFlight('flight1', 'f1', 'Flight 1')}
          <label className="flex items-center gap-2 text-[13px] text-[#344054] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={form.hasFlight2}
              onChange={(e) => state.updateForm((p) => ({ ...p, hasFlight2: e.target.checked }))}
              className="w-4 h-4 accent-[#087B72]"
            />
            <span>Add second upper stair flight</span>
          </label>
          {form.hasFlight2 && renderFlight('flight2', 'f2', 'Flight 2')}
        </>
      }
    />
  );
};

// ============================================================================
// TOOL 18: Floor Leveling Calculator
// ============================================================================

interface LevelingZoneForm {
  id: string;
  label: string;
  area: string;
  depth: string;
}

interface FloorLevelingForm {
  zones: LevelingZoneForm[];
  yieldMode: 'liters-per-bag' | 'kg-per-m2-mm';
  litersPerBag: string;
  kgPerSqMMm: string;
  bagWeightKg: string;
  reservePct: string;
  pricePerBag: string;
}

const TOOL18_EXAMPLE: FloorLevelingForm = {
  zones: [
    { id: 'z1', label: 'Shallow', area: '8', depth: '3' },
    { id: 'z2', label: 'Deep dip', area: '4', depth: '6' },
  ],
  yieldMode: 'liters-per-bag',
  litersPerBag: '12',
  kgPerSqMMm: '1.7',
  bagWeightKg: '20',
  reservePct: '0',
  pricePerBag: '28',
};

const TOOL18_EMPTY: FloorLevelingForm = {
  ...TOOL18_EXAMPLE,
  zones: [{ id: 'z1', label: 'Main zone', area: '', depth: '' }],
  litersPerBag: '',
  pricePerBag: '0',
};

function validateLevelingForm(f: FloorLevelingForm): ValidationMap {
  const err: ValidationMap = {};
  if (f.zones.length === 0) err.zones = 'Add at least one floor zone.';
  let totalArea = 0;
  f.zones.forEach((z, idx) => {
    const a = parseNumberOrFraction(z.area, { label: `Zone ${idx + 1} area` });
    const d = parseNumberOrFraction(z.depth, { label: `Zone ${idx + 1} depth`, allowZero: true });
    if (!a.ok) err[`z_area_${idx}`] = a.error;
    else totalArea += a.value!;
    if (!d.ok) err[`z_depth_${idx}`] = d.error;
  });
  if (totalArea <= 0 && !err.z_area_0) err.z_area_0 = 'Total floor area must be positive.';

  if (f.yieldMode === 'liters-per-bag') {
    const lpb = parseNumberOrFraction(f.litersPerBag, { label: 'Volume yield per bag' });
    if (!lpb.ok) err.litersPerBag = lpb.error;
  } else {
    const kgr = parseNumberOrFraction(f.kgPerSqMMm, { label: 'Powder rate' });
    const bw = parseNumberOrFraction(f.bagWeightKg, { label: 'Bag weight' });
    if (!kgr.ok) err.kgPerSqMMm = kgr.error;
    if (!bw.ok) err.bagWeightKg = bw.error;
  }
  const res = parseNumberOrFraction(f.reservePct, { label: 'Reserve %', allowZero: true, max: 100 });
  if (!res.ok) err.reservePct = res.error;
  const price = parseNumberOrFraction(f.pricePerBag, { label: 'Price per bag', allowZero: true });
  if (!price.ok) err.pricePerBag = price.error;
  return err;
}

function computeLevelingForm(f: FloorLevelingForm, unit: UnitSystem): FloorLevelingResult {
  const au = unit === 'imperial' ? 'sq_ft' : 'sq_m';
  const du = unit === 'imperial' ? 'in' : 'mm';
  const litersVal = parseNumberOrFraction(f.litersPerBag, { allowZero: true }).value || 12;
  const litersPerBag = unit === 'imperial' ? litersVal * LITERS_PER_GAL : litersVal;
  const bagWVal = parseNumberOrFraction(f.bagWeightKg, { allowZero: true }).value || 20;
  const bagWeightKg = unit === 'imperial' ? bagWVal * KG_PER_LB : bagWVal;

  return calculateFloorLeveling({
    zones: f.zones.map((z) => ({
      id: z.id,
      label: z.label || 'Zone',
      areaSqM: toSqM(parseNumberOrFraction(z.area).value!, au),
      depthMm: toMm(parseNumberOrFraction(z.depth, { allowZero: true }).value!, du),
    })),
    yieldMode: f.yieldMode,
    litersPerBag,
    kgPerSqMMm: parseNumberOrFraction(f.kgPerSqMMm, { allowZero: true }).value || 1.7,
    bagWeightKg,
    reservePct: parseNumberOrFraction(f.reservePct, { allowZero: true }).value!,
    pricePerBag: parseNumberOrFraction(f.pricePerBag, { allowZero: true }).value!,
  });
}

function convertLevelingForm(f: FloorLevelingForm, from: UnitSystem, to: UnitSystem): FloorLevelingForm {
  if (from === to) return f;
  const aFrom = from === 'imperial' ? 'sq_ft' : 'sq_m';
  const aTo = to === 'imperial' ? 'sq_ft' : 'sq_m';
  const dFrom = from === 'imperial' ? 'in' : 'mm';
  const dTo = to === 'imperial' ? 'in' : 'mm';
  return {
    ...f,
    zones: f.zones.map((z) => ({
      ...z,
      area: convertAreaString(z.area, aFrom, aTo, 2),
      depth: convertLengthString(z.depth, dFrom, dTo, 2),
    })),
    litersPerBag: convertNumberScaleString(f.litersPerBag, to === 'imperial' ? 1 / LITERS_PER_GAL : LITERS_PER_GAL, 2),
    bagWeightKg: convertNumberScaleString(f.bagWeightKg, to === 'imperial' ? 1 / KG_PER_LB : KG_PER_LB, 1),
  };
}

export const LevelingZonesSvg: React.FC<{
  result: FloorLevelingResult;
  unit: UnitSystem;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ result, unit, svgRef, compact = false }) => {
  const vbW = compact ? 340 : 540;
  const vbH = compact ? 200 : 280;
  const padL = compact ? 36 : 56;
  const padR = 24;
  const padT = compact ? 28 : 38;
  const padB = compact ? 34 : 44;
  const chartW = vbW - padL - padR;
  const chartH = vbH - padT - padB;

  const totalArea = Math.max(0.01, result.totalAreaSqM);
  const maxDepth = Math.max(1, ...result.zoneVolumes.map((z) => z.depthMm), result.weightedMeanDepthMm);
  const au = unit === 'imperial' ? 'sq ft' : 'm²';
  const du = unit === 'imperial' ? 'in' : 'mm';
  const areaKey = unit === 'imperial' ? 'sq_ft' : 'sq_m';

  let xCursor = padL;
  const colors = ['#9ED2C6', '#087B72', '#5CA49B', '#1F5E5B'];

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${vbW} ${vbH}`}
      className="w-full max-w-[560px] h-auto"
      role="img"
      aria-label={`Floor leveling depth profile across ${result.zoneVolumes.length} zones, weighted mean ${formatNum(fromMm(result.weightedMeanDepthMm, du), 2)} ${du}`}
    >
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <line x1={padL} y1={padT} x2={padL + chartW} y2={padT} stroke="#475467" strokeWidth="1.4" />
      {result.zoneVolumes.map((z, idx) => {
        const zw = (z.areaSqM / totalArea) * chartW;
        const zh = (z.depthMm / maxDepth) * (chartH * 0.85);
        const zx = xCursor;
        xCursor += zw;
        return (
          <g key={idx}>
            <rect x={zx} y={padT} width={Math.max(2, zw)} height={Math.max(2, zh)} fill={colors[idx % colors.length]} stroke="#FFFFFF" strokeWidth="1.2" />
            {!compact && zw > 54 && (
              <text x={zx + zw / 2} y={padT + Math.min(zh + 16, chartH)} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#101828">
                {z.label}: {formatNum(fromMm(z.depthMm, du), 1)} {du}
              </text>
            )}
          </g>
        );
      })}
      {/* Mean depth line */}
      {(() => {
        const my = padT + (result.weightedMeanDepthMm / maxDepth) * (chartH * 0.85);
        return (
          <>
            <line x1={padL} y1={my} x2={padL + chartW} y2={my} stroke="#B42318" strokeWidth="1.6" strokeDasharray="4 3" />
            <text x={padL + chartW} y={my - 5} textAnchor="end" fontSize={compact ? 9 : 11} fontWeight="600" fill="#B42318">
              Mean: {formatNum(fromMm(result.weightedMeanDepthMm, du), 2)} {du}
            </text>
          </>
        );
      })()}
      <text x={vbW / 2} y={vbH - 12} textAnchor="middle" fontSize={compact ? 9.5 : 11.5} fontWeight="600" fill="#101828">
        Total area: {formatNum(fromSqM(result.totalAreaSqM, areaKey), 2)} {au} · {result.bags} bags
      </text>
    </svg>
  );
};

export const FloorLevelingTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<FloorLevelingForm, FloorLevelingResult>({
    slug: tool.slug,
    exampleUnit: 'metric',
    exampleForm: TOOL18_EXAMPLE,
    emptyForm: TOOL18_EMPTY,
    validate: validateLevelingForm,
    compute: computeLevelingForm,
    convertFormUnits: convertLevelingForm,
    formatAnnouncement: (res) => `Leveling estimate updated: ${res.baseLiters} liters, ${res.bags} bags required.`,
  });

  const { form, errors, unitSystem, result, submittedUnit } = state;
  const au = unitSystem === 'imperial' ? 'sq ft' : 'm²';
  const du = unitSystem === 'imperial' ? 'in' : 'mm';
  const outAu = submittedUnit === 'imperial' ? 'sq ft' : 'm²';
  const outAreaKey = submittedUnit === 'imperial' ? 'sq_ft' : 'sq_m';
  const outDu = submittedUnit === 'imperial' ? 'in' : 'mm';

  const headers = ['Zone', `Area (${outAu})`, `Avg depth (${outDu})`, 'Volume (L)', 'Volume (US gal)'];
  const rows = result.zoneVolumes.map((z) => [
    z.label,
    formatNum(fromSqM(z.areaSqM, outAreaKey), 2),
    formatNum(fromMm(z.depthMm, outDu), 2),
    formatNum(z.liters, 2),
    formatNum(z.liters / LITERS_PER_GAL, 2),
  ]);

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Depth zones & compound yield"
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
      diagramTitle="Depth-weighted fill profile"
      diagramSvg={<LevelingZonesSvg result={result} unit={submittedUnit} svgRef={svgRef} />}
      diagramTextEquivalent={`Combined floor leveling estimate: ${formatNum(fromSqM(result.totalAreaSqM, outAreaKey), 2)} ${outAu} at ${formatNum(fromMm(result.weightedMeanDepthMm, outDu), 2)} ${outDu} weighted mean depth, totaling ${formatNum(result.targetLiters, 2)} L and ${result.bags} bags.`}
      kpis={[
        { label: 'Bags needed', value: String(result.bags), sublabel: result.totalCost > 0 ? formatCurrency(result.totalCost) : undefined },
        { label: 'Compound volume', value: `${formatNum(result.targetLiters, 1)} L`, sublabel: `${formatNum(result.targetLiters / LITERS_PER_GAL, 1)} gal` },
        { label: 'Mean depth', value: `${formatNum(fromMm(result.weightedMeanDepthMm, outDu), 2)} ${outDu}` },
        { label: 'Total area', value: `${formatNum(fromSqM(result.totalAreaSqM, outAreaKey), 2)} ${outAu}` },
      ]}
      assumptions={[
        '1 m² × 1 mm depth equals 1 liter of mixed self-leveling compound',
        `Yield mode: ${form.yieldMode === 'liters-per-bag' ? 'Mixed liters/gal per bag' : 'Powder kg/m²/mm & bag weight'}`,
        'Verify minimum/maximum single-pour thickness and primer on product datasheet',
      ]}
      breakdownTable={{ headers, rows }}
      onDownloadCustomCsv={() => downloadCsv(headers, rows, 'floor-leveling-zones.csv')}
      pdfInputs={[
        { label: 'Zones', value: form.zones.map((z) => `${z.label}: ${z.area} ${au} @ ${z.depth} ${du}`).join('; ') },
        { label: 'Yield mode', value: form.yieldMode },
        { label: 'Reserve / bag price', value: `${form.reservePct}% / ${formatCurrency(Number(form.pricePerBag) || 0)}` },
      ]}
      workedExampleDiagram={
        <LevelingZonesSvg result={computeLevelingForm(TOOL18_EXAMPLE, 'metric')} unit="metric" compact />
      }
      formContent={
        <>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#101828]">Subfloor depth zones</span>
              <button
                type="button"
                onClick={() =>
                  state.updateForm((p) => ({
                    ...p,
                    zones: [...p.zones, { id: `z-${p.zones.length + 1}`, label: `Zone ${p.zones.length + 1}`, area: '4', depth: '4' }],
                  }))
                }
                className="min-h-[44px] px-2 text-[13px] font-semibold text-[#087B72] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" /> Add zone
              </button>
            </div>
            {form.zones.map((z, idx) => (
              <div key={z.id} className="p-2.5 border border-[#DCE3E8] rounded-[8px] bg-[#FAFBFD] space-y-2 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <input
                    type="text"
                    aria-label={`Zone ${idx + 1} name`}
                    value={z.label}
                    onChange={(e) => {
                      const val = e.target.value;
                      state.updateForm((p) => ({ ...p, zones: p.zones.map((x, i) => (i === idx ? { ...x, label: val } : x)) }));
                    }}
                    className="flex-1 min-w-0 h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px]"
                  />
                  <button
                    type="button"
                    aria-label={`Remove zone ${idx + 1}`}
                    disabled={form.zones.length <= 1}
                    onClick={() => state.updateForm((p) => ({ ...p, zones: p.zones.filter((_, i) => i !== idx) }))}
                    className="h-11 w-11 shrink-0 inline-flex items-center justify-center text-[#667085] hover:text-[#B42318] disabled:opacity-30 cursor-pointer rounded-[6px]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 min-w-0">
                  <div className="min-w-0 space-y-0.5">
                    <span className="block text-[11px] font-medium text-[#475467]">Area ({au})</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`Zone ${idx + 1} area (${au})`}
                      value={z.area}
                      onChange={(e) => {
                        const val = e.target.value;
                        state.updateForm((p) => ({ ...p, zones: p.zones.map((x, i) => (i === idx ? { ...x, area: val } : x)) }));
                      }}
                      placeholder={au}
                      className={`w-full min-w-0 h-11 px-2.5 rounded-[6px] border bg-white text-[16px] sm:text-[13px] tabular-nums ${errors[`z_area_${idx}`] ? 'border-[#B42318]' : 'border-[#DCE3E8]'}`}
                    />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <span className="block text-[11px] font-medium text-[#475467]">Depth ({du})</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`Zone ${idx + 1} depth (${du})`}
                      value={z.depth}
                      onChange={(e) => {
                        const val = e.target.value;
                        state.updateForm((p) => ({ ...p, zones: p.zones.map((x, i) => (i === idx ? { ...x, depth: val } : x)) }));
                      }}
                      placeholder={du}
                      className={`w-full min-w-0 h-11 px-2.5 rounded-[6px] border bg-white text-[16px] sm:text-[13px] tabular-nums ${errors[`z_depth_${idx}`] ? 'border-[#B42318]' : 'border-[#DCE3E8]'}`}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <SelectField
            label="Yield input mode"
            value={form.yieldMode}
            onChange={(v) => state.updateForm((p) => ({ ...p, yieldMode: v as 'liters-per-bag' | 'kg-per-m2-mm' }))}
            options={[
              { value: 'liters-per-bag', label: 'Mixed volume per bag' },
              { value: 'kg-per-m2-mm', label: 'Powder rate (kg/m²/mm)' },
            ]}
          />
          {form.yieldMode === 'liters-per-bag' ? (
            <UnitInput
              label="Mixed yield per bag"
              value={form.litersPerBag}
              onChange={(v) => state.updateForm((p) => ({ ...p, litersPerBag: v }))}
              unit={unitSystem === 'imperial' ? 'gal' : 'L'}
              error={errors.litersPerBag}
            />
          ) : (
            <>
              <UnitInput label="Powder coverage rate" value={form.kgPerSqMMm} onChange={(v) => state.updateForm((p) => ({ ...p, kgPerSqMMm: v }))} unit="kg/m²/mm" error={errors.kgPerSqMMm} />
              <UnitInput
                label="Bag weight"
                value={form.bagWeightKg}
                onChange={(v) => state.updateForm((p) => ({ ...p, bagWeightKg: v }))}
                unit={unitSystem === 'imperial' ? 'lb' : 'kg'}
                error={errors.bagWeightKg}
              />
            </>
          )}
          <UnitInput label="Reserve allowance" value={form.reservePct} onChange={(v) => state.updateForm((p) => ({ ...p, reservePct: v }))} unit="%" error={errors.reservePct} />
          <UnitInput label="Price per bag" value={form.pricePerBag} onChange={(v) => state.updateForm((p) => ({ ...p, pricePerBag: v }))} unit="$" error={errors.pricePerBag} />
        </>
      }
    />
  );
};

// ============================================================================
// TOOL 19: Skirting Board Calculator
// ============================================================================

interface SkirtingWallForm {
  id: string;
  label: string;
  wallLength: string;
  hasDoor: boolean;
  doorOffset: string;
  doorWidth: string;
}

interface SkirtingForm {
  walls: SkirtingWallForm[];
  stockLength: string;
  kerf: string;
  endAllowance: string;
  jointPolicy: 'no-joints' | 'allow-joints';
  pricePerBoard: string;
}

const TOOL19_EXAMPLE: SkirtingForm = {
  walls: [
    { id: 'w1', label: 'Wall A', wallLength: '2.4', hasDoor: false, doorOffset: '0.4', doorWidth: '0.9' },
    { id: 'w2', label: 'Wall B', wallLength: '2.4', hasDoor: false, doorOffset: '0.4', doorWidth: '0.9' },
    { id: 'w3', label: 'Wall C', wallLength: '0.6', hasDoor: false, doorOffset: '0', doorWidth: '0' },
    { id: 'w4', label: 'Wall D', wallLength: '0.6', hasDoor: false, doorOffset: '0', doorWidth: '0' },
  ],
  stockLength: '3.0',
  kerf: '0',
  endAllowance: '0',
  jointPolicy: 'no-joints',
  pricePerBoard: '18',
};

const TOOL19_EMPTY: SkirtingForm = {
  ...TOOL19_EXAMPLE,
  walls: [{ id: 'w1', label: 'Wall 1', wallLength: '', hasDoor: false, doorOffset: '0.4', doorWidth: '0.9' }],
  stockLength: '',
  pricePerBoard: '0',
};

function validateSkirtingForm(f: SkirtingForm, unit: UnitSystem): ValidationMap {
  const err: ValidationMap = {};
  const lu = unit === 'imperial' ? 'ft' : 'm';
  const s = parseNumberOrFraction(f.stockLength, { label: 'Stock board length', allowFeetInches: true });
  if (!s.ok) err.stockLength = s.error;
  const k = parseNumberOrFraction(f.kerf, { label: 'Saw kerf', allowZero: true });
  if (!k.ok) err.kerf = k.error;
  const ea = parseNumberOrFraction(f.endAllowance, { label: 'End allowance', allowZero: true });
  if (!ea.ok) err.endAllowance = ea.error;
  const pr = parseNumberOrFraction(f.pricePerBoard, { label: 'Price per board', allowZero: true });
  if (!pr.ok) err.pricePerBoard = pr.error;

  f.walls.forEach((w, i) => {
    const wl = parseNumberOrFraction(w.wallLength, { label: `Wall ${i + 1} length`, allowFeetInches: true });
    if (!wl.ok) err[`w_len_${i}`] = wl.error;
    if (w.hasDoor) {
      const doff = parseNumberOrFraction(w.doorOffset, { label: `Wall ${i + 1} door offset`, allowZero: true, allowFeetInches: true });
      const dw = parseNumberOrFraction(w.doorWidth, { label: `Wall ${i + 1} door width`, allowFeetInches: true });
      if (!doff.ok) err[`w_doff_${i}`] = doff.error;
      if (!dw.ok) err[`w_dw_${i}`] = dw.error;
      if (wl.ok && doff.ok && dw.ok) {
        if (toMm(doff.value!, lu) + toMm(dw.value!, lu) > toMm(wl.value!, lu) + 1e-4) {
          err[`w_dw_${i}`] = 'Door offset + width exceeds wall length.';
        }
      }
    }
  });
  return err;
}

function computeSkirtingForm(f: SkirtingForm, unit: UnitSystem): SkirtingResult {
  const lu = unit === 'imperial' ? 'ft' : 'm';
  const su = unit === 'imperial' ? 'in' : 'mm';
  return calculateSkirting({
    walls: f.walls.map((w) => ({
      id: w.id,
      label: w.label || 'Wall',
      wallLengthMm: toMm(parseNumberOrFraction(w.wallLength, { allowFeetInches: true }).value!, lu),
      hasDoor: w.hasDoor,
      doorOffsetMm: w.hasDoor ? toMm(parseNumberOrFraction(w.doorOffset, { allowZero: true, allowFeetInches: true }).value!, lu) : 0,
      doorWidthMm: w.hasDoor ? toMm(parseNumberOrFraction(w.doorWidth, { allowFeetInches: true }).value!, lu) : 0,
    })),
    stockLengthMm: toMm(parseNumberOrFraction(f.stockLength, { allowFeetInches: true }).value!, lu),
    kerfMm: toMm(parseNumberOrFraction(f.kerf, { allowZero: true }).value!, su),
    endAllowanceMm: toMm(parseNumberOrFraction(f.endAllowance, { allowZero: true }).value!, su),
    jointPolicy: f.jointPolicy,
    pricePerBoard: parseNumberOrFraction(f.pricePerBoard, { allowZero: true }).value!,
  });
}

function convertSkirtingForm(f: SkirtingForm, from: UnitSystem, to: UnitSystem): SkirtingForm {
  const lFrom = from === 'imperial' ? 'ft' : 'm';
  const lTo = to === 'imperial' ? 'ft' : 'm';
  const sFrom = from === 'imperial' ? 'in' : 'mm';
  const sTo = to === 'imperial' ? 'in' : 'mm';
  return {
    ...f,
    stockLength: convertLengthString(f.stockLength, lFrom, lTo, 2),
    kerf: convertLengthString(f.kerf, sFrom, sTo, 2),
    endAllowance: convertLengthString(f.endAllowance, sFrom, sTo, 2),
    walls: f.walls.map((w) => ({
      ...w,
      wallLength: convertLengthString(w.wallLength, lFrom, lTo, 2),
      doorOffset: convertLengthString(w.doorOffset, lFrom, lTo, 2),
      doorWidth: convertLengthString(w.doorWidth, lFrom, lTo, 2),
    })),
  };
}

export const SkirtingBoardSvg: React.FC<{
  result: SkirtingResult;
  stockLengthMm: number;
  unit: UnitSystem;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ result, stockLengthMm, unit, svgRef, compact = false }) => {
  const boards = result.boardPlans.slice(0, compact ? 4 : 12);
  const lu = unit === 'imperial' ? 'ft' : 'm';
  const rowH = compact ? 24 : 28;
  const gap = compact ? 10 : 12;
  const vbW = compact ? 340 : 540;
  const padL = compact ? 58 : 74;
  const padR = 20;
  const vbH = Math.max(100, 32 + boards.length * (rowH + gap));
  const barW = vbW - padL - padR;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${vbW} ${vbH}`}
      className="w-full max-w-[560px] h-auto"
      role="img"
      aria-label={`Baseboard cut schedule using ${result.boardsRequired} stock boards`}
    >
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      {boards.map((b, bi) => {
        const y = 16 + bi * (rowH + gap);
        let xOff = padL;
        return (
          <g key={b.boardNumber}>
            <text x={padL - 8} y={y + rowH / 2 + 4} textAnchor="end" fontSize={compact ? 9 : 11} fontWeight="600" fill="#101828">
              Board {b.boardNumber}
            </text>
            <rect x={padL} y={y} width={barW} height={rowH} fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1" />
            {b.cuts.map((c, ci) => {
              const cw = (c.cutLengthMm / Math.max(stockLengthMm, 1)) * barW;
              const kw = (c.kerfMm / Math.max(stockLengthMm, 1)) * barW;
              const sx = xOff + kw;
              xOff = sx + cw;
              return (
                <g key={ci}>
                  <rect x={sx} y={y} width={Math.max(1, cw)} height={rowH} fill="#087B72" stroke="#FFFFFF" strokeWidth="1" />
                  {!compact && cw > 44 && (
                    <text x={sx + cw / 2} y={y + rowH / 2 + 3.5} textAnchor="middle" fontSize="9.5" fill="#FFFFFF">
                      {formatNum(fromMm(c.cutLengthMm, lu), 2)} {lu}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
};

export const SkirtingBoardTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<SkirtingForm, SkirtingResult>({
    slug: tool.slug,
    exampleUnit: 'metric',
    exampleForm: TOOL19_EXAMPLE,
    emptyForm: TOOL19_EMPTY,
    validate: validateSkirtingForm,
    compute: computeSkirtingForm,
    convertFormUnits: convertSkirtingForm,
    formatAnnouncement: (res, unit) => {
      const lu = unit === 'imperial' ? 'ft' : 'm';
      return `Skirting cut schedule updated: ${res.boardsRequired} stock boards for ${formatNum(fromMm(res.netLengthMm, lu), 2)} ${lu}.`;
    },
  });

  const { form, submittedForm, errors, unitSystem, result, submittedUnit } = state;
  const lu = unitSystem === 'imperial' ? 'ft' : 'm';
  const su = unitSystem === 'imperial' ? 'in' : 'mm';
  const outLu = submittedUnit === 'imperial' ? 'ft' : 'm';
  const stockMm = toMm(parseNumberOrFraction(submittedForm.stockLength, { allowFeetInches: true }).value || 3, outLu);

  const headers = ['Board #', 'Assigned wall cuts', `Used (${outLu})`, `Leftover (${outLu})`];
  const rows = result.boardPlans.map((b) => [
    `Board ${b.boardNumber}`,
    b.cuts.map((c) => `${c.label} (${formatNum(fromMm(c.cutLengthMm, outLu), 2)} ${outLu})`).join(' + '),
    formatNum(fromMm(b.usedMm, outLu), 2),
    formatNum(fromMm(b.leftoverMm, outLu), 2),
  ]);

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Walls, doorways & stock board"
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
      diagramTitle="Baseboard stock packing map"
      diagramSvg={<SkirtingBoardSvg result={result} stockLengthMm={stockMm} unit={submittedUnit} svgRef={svgRef} />}
      diagramTextEquivalent={`Skirting schedule covers ${formatNum(fromMm(result.netLengthMm, outLu), 2)} ${outLu} net length using ${result.boardsRequired} stock boards with ${formatNum(fromMm(result.totalLeftoverMm, outLu), 2)} ${outLu} leftover.`}
      kpis={[
        { label: 'Stock boards', value: String(result.boardsRequired), sublabel: result.totalCost > 0 ? formatCurrency(result.totalCost) : undefined },
        { label: 'Net finished length', value: `${formatNum(fromMm(result.netLengthMm, outLu), 2)} ${outLu}` },
        { label: 'Total cut length', value: `${formatNum(fromMm(result.totalCutLengthMm, outLu), 2)} ${outLu}` },
        { label: 'Total leftover', value: `${formatNum(fromMm(result.totalLeftoverMm, outLu), 2)} ${outLu}` },
      ]}
      warnings={result.impossibleRuns}
      assumptions={[
        `Joint policy: ${form.jointPolicy === 'no-joints' ? 'No mid-wall joins' : 'Scarf joins allowed'}`,
        `Saw kerf: ${form.kerf} ${su}; end allowance: ${form.endAllowance} ${su}`,
      ]}
      breakdownTable={{ headers, rows }}
      onDownloadCustomCsv={() => downloadCsv(headers, rows, 'skirting-board-cut-list.csv')}
      pdfInputs={[
        { label: 'Stock board length', value: `${form.stockLength} ${lu}` },
        { label: 'Kerf / end allowance', value: `${form.kerf} / ${form.endAllowance} ${su}` },
        { label: 'Walls', value: form.walls.map((w) => `${w.label} (${w.wallLength} ${lu})`).join(', ') },
      ]}
      workedExampleDiagram={
        <SkirtingBoardSvg result={computeSkirtingForm(TOOL19_EXAMPLE, 'metric')} stockLengthMm={3000} unit="metric" compact />
      }
      formContent={
        <>
          <UnitInput label="Stock board length" value={form.stockLength} onChange={(v) => state.updateForm((p) => ({ ...p, stockLength: v }))} unit={lu} error={errors.stockLength} />
          <UnitInput label="Saw kerf" value={form.kerf} onChange={(v) => state.updateForm((p) => ({ ...p, kerf: v }))} unit={su} error={errors.kerf} />
          <UnitInput label="Miter / end allowance" value={form.endAllowance} onChange={(v) => state.updateForm((p) => ({ ...p, endAllowance: v }))} unit={su} error={errors.endAllowance} />
          <SelectField
            label="Joint policy"
            value={form.jointPolicy}
            onChange={(v) => state.updateForm((p) => ({ ...p, jointPolicy: v as 'no-joints' | 'allow-joints' }))}
            options={[
              { value: 'no-joints', label: 'No mid-wall joints' },
              { value: 'allow-joints', label: 'Allow scarf joints' },
            ]}
          />
          <UnitInput label="Price per board" value={form.pricePerBoard} onChange={(v) => state.updateForm((p) => ({ ...p, pricePerBoard: v }))} unit="$" error={errors.pricePerBoard} />

          <div className="pt-2 border-t border-[#DCE3E8] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#101828]">Wall runs</span>
              <button
                type="button"
                onClick={() =>
                  state.updateForm((p) => ({
                    ...p,
                    walls: [...p.walls, { id: `w-${p.walls.length + 1}`, label: `Wall ${p.walls.length + 1}`, wallLength: '2.0', hasDoor: false, doorOffset: '0.4', doorWidth: '0.9' }],
                  }))
                }
                className="min-h-[44px] px-2 text-[13px] font-semibold text-[#087B72] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" /> Add wall
              </button>
            </div>
            {form.walls.map((w, idx) => (
              <div key={w.id} className="p-2.5 border border-[#DCE3E8] rounded-[8px] space-y-2 bg-[#FAFBFD] min-w-0">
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
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={`Wall ${idx + 1} length (${lu})`}
                    value={w.wallLength}
                    onChange={(e) => {
                      const val = e.target.value;
                      state.updateForm((p) => ({ ...p, walls: p.walls.map((x, i) => (i === idx ? { ...x, wallLength: val } : x)) }));
                    }}
                    placeholder={lu}
                    className={`w-24 min-w-0 h-11 px-2.5 rounded-[6px] border bg-white text-[16px] sm:text-[13px] tabular-nums ${errors[`w_len_${idx}`] ? 'border-[#B42318]' : 'border-[#DCE3E8]'}`}
                  />
                  <button
                    type="button"
                    aria-label={`Remove wall ${idx + 1}`}
                    disabled={form.walls.length <= 1}
                    onClick={() => state.updateForm((p) => ({ ...p, walls: p.walls.filter((_, i) => i !== idx) }))}
                    className="h-11 w-11 shrink-0 inline-flex items-center justify-center text-[#667085] hover:text-[#B42318] disabled:opacity-30 cursor-pointer rounded-[6px]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <label className="flex items-center gap-2 min-h-[36px] text-[13px] text-[#344054] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={w.hasDoor}
                    onChange={(e) => {
                      const chk = e.target.checked;
                      state.updateForm((p) => ({ ...p, walls: p.walls.map((x, i) => (i === idx ? { ...x, hasDoor: chk } : x)) }));
                    }}
                    className="w-4 h-4 accent-[#087B72]"
                  />
                  <span>Wall includes a doorway opening</span>
                </label>
                {w.hasDoor && (
                  <div className="grid grid-cols-2 gap-2 min-w-0">
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`Wall ${idx + 1} door offset (${lu})`}
                      value={w.doorOffset}
                      onChange={(e) => {
                        const val = e.target.value;
                        state.updateForm((p) => ({ ...p, walls: p.walls.map((x, i) => (i === idx ? { ...x, doorOffset: val } : x)) }));
                      }}
                      placeholder={`Offset (${lu})`}
                      className="w-full min-w-0 h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px] tabular-nums"
                    />
                    <input
                      type="text"
                      inputMode="decimal"
                      aria-label={`Wall ${idx + 1} door width (${lu})`}
                      value={w.doorWidth}
                      onChange={(e) => {
                        const val = e.target.value;
                        state.updateForm((p) => ({ ...p, walls: p.walls.map((x, i) => (i === idx ? { ...x, doorWidth: val } : x)) }));
                      }}
                      placeholder={`Door width (${lu})`}
                      className="w-full min-w-0 h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px] tabular-nums"
                    />
                  </div>
                )}
                {(errors[`w_len_${idx}`] || errors[`w_doff_${idx}`] || errors[`w_dw_${idx}`]) && (
                  <p className="text-[12px] text-[#B42318]">
                    {errors[`w_len_${idx}`] || errors[`w_doff_${idx}`] || errors[`w_dw_${idx}`]}
                  </p>
                )}
              </div>
            ))}
          </div>
        </>
      }
    />
  );
};

// ============================================================================
// TOOL 20: Carpet Roll Calculator
// ============================================================================

interface CarpetRollForm {
  outerDiameter: string;
  coreDiameter: string;
  compressedThickness: string;
  rollWidth: string;
  damagedEnd: string;
}

const TOOL20_EXAMPLE: CarpetRollForm = {
  outerDiameter: '500',
  coreDiameter: '100',
  compressedThickness: '10',
  rollWidth: '4',
  damagedEnd: '0',
};

const TOOL20_EMPTY: CarpetRollForm = {
  outerDiameter: '',
  coreDiameter: '',
  compressedThickness: '',
  rollWidth: '',
  damagedEnd: '0',
};

function validateCarpetRollForm(f: CarpetRollForm, unit: UnitSystem): ValidationMap {
  const err: ValidationMap = {};
  const du = unit === 'imperial' ? 'in' : 'mm';
  const D = parseNumberOrFraction(f.outerDiameter, { label: 'Outer diameter (D)' });
  const d = parseNumberOrFraction(f.coreDiameter, { label: 'Core outer diameter (d)', allowZero: true });
  const t = parseNumberOrFraction(f.compressedThickness, { label: 'Compressed thickness (t)' });
  const rw = parseNumberOrFraction(f.rollWidth, { label: 'Roll width', allowFeetInches: true });
  const dmg = parseNumberOrFraction(f.damagedEnd, { label: 'Damaged end', allowZero: true, allowFeetInches: true });

  if (!D.ok) err.outerDiameter = D.error;
  if (!d.ok) err.coreDiameter = d.error;
  if (!t.ok) err.compressedThickness = t.error;
  if (!rw.ok) err.rollWidth = rw.error;
  if (!dmg.ok) err.damagedEnd = dmg.error;

  if (D.ok && d.ok && toMm(D.value!, du) < toMm(d.value!, du)) {
    err.outerDiameter = 'Outer diameter D must be at least core outer diameter d.';
  }
  return err;
}

function computeCarpetRollForm(f: CarpetRollForm, unit: UnitSystem): CarpetRollResult {
  const du = unit === 'imperial' ? 'in' : 'mm';
  const lu = unit === 'imperial' ? 'ft' : 'm';
  return calculateCarpetRoll({
    outerDiameterMm: toMm(parseNumberOrFraction(f.outerDiameter).value!, du),
    coreDiameterMm: toMm(parseNumberOrFraction(f.coreDiameter, { allowZero: true }).value!, du),
    compressedThicknessMm: toMm(parseNumberOrFraction(f.compressedThickness).value!, du),
    rollWidthM: fromMm(toMm(parseNumberOrFraction(f.rollWidth, { allowFeetInches: true }).value!, lu), 'm'),
    damagedEndM: fromMm(toMm(parseNumberOrFraction(f.damagedEnd, { allowZero: true, allowFeetInches: true }).value!, lu), 'm'),
  });
}

function convertCarpetRollForm(f: CarpetRollForm, from: UnitSystem, to: UnitSystem): CarpetRollForm {
  const dFrom = from === 'imperial' ? 'in' : 'mm';
  const dTo = to === 'imperial' ? 'in' : 'mm';
  const lFrom = from === 'imperial' ? 'ft' : 'm';
  const lTo = to === 'imperial' ? 'ft' : 'm';
  return {
    outerDiameter: convertLengthString(f.outerDiameter, dFrom, dTo, 2),
    coreDiameter: convertLengthString(f.coreDiameter, dFrom, dTo, 2),
    compressedThickness: convertLengthString(f.compressedThickness, dFrom, dTo, 3),
    rollWidth: convertLengthString(f.rollWidth, lFrom, lTo, 2),
    damagedEnd: convertLengthString(f.damagedEnd, lFrom, lTo, 2),
  };
}

export const CarpetRollCrossSectionSvg: React.FC<{
  outerDiameterMm: number;
  coreDiameterMm: number;
  result: CarpetRollResult;
  unit: UnitSystem;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ outerDiameterMm, coreDiameterMm, result, unit, svgRef, compact = false }) => {
  const vbW = compact ? 320 : 500;
  const vbH = compact ? 210 : 300;
  const cx = vbW * 0.42;
  const cy = vbH / 2;
  const maxR = compact ? 74 : 108;
  const outerR = maxR;
  const coreR = outerDiameterMm > 0 ? Math.max(8, (coreDiameterMm / outerDiameterMm) * outerR) : 20;
  const du = unit === 'imperial' ? 'in' : 'mm';
  const lu = unit === 'imperial' ? 'ft' : 'm';

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${vbW} ${vbH}`}
      className="w-full max-w-[520px] h-auto"
      role="img"
      aria-label={`Carpet roll cross section D=${formatNum(fromMm(outerDiameterMm, du), 1)} ${du}, d=${formatNum(fromMm(coreDiameterMm, du), 1)} ${du}, remaining ${formatNum(fromMm(result.netLengthM * 1000, lu), 2)} ${lu}`}
    >
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      {/* Outer wound annulus */}
      <circle cx={cx} cy={cy} r={outerR} fill="#CBE5E1" stroke="#087B72" strokeWidth="2" />
      <circle cx={cx} cy={cy} r={(outerR + coreR) / 2} fill="none" stroke="#5CA49B" strokeWidth="1" strokeDasharray="3 3" />
      {/* Core */}
      <circle cx={cx} cy={cy} r={coreR} fill="#E2E8F0" stroke="#475467" strokeWidth="2" />
      <circle cx={cx} cy={cy} r={Math.max(4, coreR * 0.72)} fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />

      {/* Callouts */}
      <line x1={cx - outerR} y1={cy + outerR + 14} x2={cx + outerR} y2={cy + outerR + 14} stroke="#101828" strokeWidth="1.2" />
      <text x={cx} y={cy + outerR + 28} textAnchor="middle" fontSize={compact ? 9.5 : 11} fontWeight="600" fill="#101828">
        D = {formatNum(fromMm(outerDiameterMm, du), 1)} {du}
      </text>
      <text x={cx} y={cy + 3} textAnchor="middle" fontSize={compact ? 8.5 : 10} fontWeight="600" fill="#344054">
        d = {formatNum(fromMm(coreDiameterMm, du), 1)}
      </text>

      {!compact && (
        <g transform={`translate(${cx + outerR + 24}, ${cy - 34})`}>
          <text x="0" y="0" fontSize="12" fontWeight="700" fill="#101828">
            {formatNum(fromMm(result.netLengthM * 1000, lu), 2)} {lu}
          </text>
          <text x="0" y="16" fontSize="10.5" fill="#475467">Net usable length</text>
          <text x="0" y="42" fontSize="11" fontWeight="600" fill="#087B72">
            {formatNum(fromMm(result.lowBoundLengthM * 1000, lu), 2)} – {formatNum(fromMm(result.highBoundLengthM * 1000, lu), 2)} {lu}
          </text>
          <text x="0" y="57" fontSize="10.5" fill="#475467">±10% thickness range</text>
        </g>
      )}
    </svg>
  );
};

export const CarpetRollTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<CarpetRollForm, CarpetRollResult>({
    slug: tool.slug,
    exampleUnit: 'metric',
    exampleForm: TOOL20_EXAMPLE,
    emptyForm: TOOL20_EMPTY,
    validate: validateCarpetRollForm,
    compute: computeCarpetRollForm,
    convertFormUnits: convertCarpetRollForm,
    formatAnnouncement: (res, unit) => {
      const lu = unit === 'imperial' ? 'ft' : 'm';
      return `Estimated remaining carpet roll length: ${formatNum(fromMm(res.netLengthM * 1000, lu), 2)} ${lu}.`;
    },
  });

  const { form, submittedForm, errors, unitSystem, result, submittedUnit } = state;
  const du = unitSystem === 'imperial' ? 'in' : 'mm';
  const lu = unitSystem === 'imperial' ? 'ft' : 'm';
  const outDu = submittedUnit === 'imperial' ? 'in' : 'mm';
  const outLu = submittedUnit === 'imperial' ? 'ft' : 'm';
  const outAu = submittedUnit === 'imperial' ? 'sq ft' : 'm²';
  const outAreaKey = submittedUnit === 'imperial' ? 'sq_ft' : 'sq_m';

  const dMm = toMm(parseNumberOrFraction(submittedForm.outerDiameter).value || 500, outDu);
  const coreMm = toMm(parseNumberOrFraction(submittedForm.coreDiameter, { allowZero: true }).value || 100, outDu);

  const tableRows = [
    ['Gross wound length', `${formatNum(fromMm(result.grossLengthM * 1000, outLu), 2)} ${outLu}`],
    ['Net usable length', `${formatNum(fromMm(result.netLengthM * 1000, outLu), 2)} ${outLu}`],
    ['Usable area', `${formatNum(fromSqM(result.usableAreaSqM, outAreaKey), 2)} ${outAu}`],
    ['Conservative (+10% t)', `${formatNum(fromMm(result.lowBoundLengthM * 1000, outLu), 2)} ${outLu}`],
    ['Optimistic (-10% t)', `${formatNum(fromMm(result.highBoundLengthM * 1000, outLu), 2)} ${outLu}`],
    ['Approximate wraps', `${formatNum(result.wrapCountApprox, 1)} turns`],
  ];

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Roll dimensions"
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
      diagramTitle="Wound roll cross section"
      diagramSvg={<CarpetRollCrossSectionSvg outerDiameterMm={dMm} coreDiameterMm={coreMm} result={result} unit={submittedUnit} svgRef={svgRef} />}
      diagramTextEquivalent={`Annular roll estimate: ${formatNum(fromMm(result.netLengthM * 1000, outLu), 2)} ${outLu} net length and ${formatNum(fromSqM(result.usableAreaSqM, outAreaKey), 2)} ${outAu} usable area.`}
      kpis={[
        { label: 'Net usable length', value: `${formatNum(fromMm(result.netLengthM * 1000, outLu), 2)} ${outLu}` },
        { label: 'Usable area', value: `${formatNum(fromSqM(result.usableAreaSqM, outAreaKey), 2)} ${outAu}` },
        { label: 'Gross length', value: `${formatNum(fromMm(result.grossLengthM * 1000, outLu), 2)} ${outLu}` },
        { label: '±10% sensitivity', value: `${formatNum(fromMm(result.lowBoundLengthM * 1000, outLu), 1)}–${formatNum(fromMm(result.highBoundLengthM * 1000, outLu), 1)} ${outLu}` },
      ]}
      assumptions={[
        'Formula: L = π × (D² − d²) / (4 × t) using outer core diameter d',
        'Assumes uniform winding tension and constant compressed pile thickness t',
      ]}
      breakdownTable={{ headers: ['Metric', 'Value'], rows: tableRows }}
      pdfInputs={[
        { label: 'Outer diameter (D)', value: `${form.outerDiameter} ${du}` },
        { label: 'Core outer diameter (d)', value: `${form.coreDiameter} ${du}` },
        { label: 'Compressed thickness (t)', value: `${form.compressedThickness} ${du}` },
        { label: 'Roll width / damaged end', value: `${form.rollWidth} / ${form.damagedEnd} ${lu}` },
      ]}
      workedExampleDiagram={
        <CarpetRollCrossSectionSvg
          outerDiameterMm={500}
          coreDiameterMm={100}
          result={computeCarpetRollForm(TOOL20_EXAMPLE, 'metric')}
          unit="metric"
          compact
        />
      }
      formContent={
        <>
          <UnitInput label="Outer diameter (D)" value={form.outerDiameter} onChange={(v) => state.updateForm((p) => ({ ...p, outerDiameter: v }))} unit={du} error={errors.outerDiameter} />
          <UnitInput label="Core outer diameter (d)" value={form.coreDiameter} onChange={(v) => state.updateForm((p) => ({ ...p, coreDiameter: v }))} unit={du} error={errors.coreDiameter} />
          <UnitInput label="Compressed thickness (t)" value={form.compressedThickness} onChange={(v) => state.updateForm((p) => ({ ...p, compressedThickness: v }))} unit={du} error={errors.compressedThickness} />
          <UnitInput label="Roll width" value={form.rollWidth} onChange={(v) => state.updateForm((p) => ({ ...p, rollWidth: v }))} unit={lu} error={errors.rollWidth} />
          <UnitInput label="Damaged outer end" value={form.damagedEnd} onChange={(v) => state.updateForm((p) => ({ ...p, damagedEnd: v }))} unit={lu} error={errors.damagedEnd} />
        </>
      }
    />
  );
};

// ============================================================================
// TOOL 22: Sheet Vinyl Planner
// ============================================================================

interface SheetVinylForm {
  span: string;
  run: string;
  rollWidth: string;
  sideTrim: string;
  seamOverlap: string;
  endTrim: string;
  patternRepeat: string;
  sellingIncrement: string;
  hasForbiddenZone: boolean;
  forbiddenStart: string;
  forbiddenEnd: string;
  pricePerLinear: string;
}

const TOOL22_EXAMPLE: SheetVinylForm = {
  span: '5.8',
  run: '4.1',
  rollWidth: '3',
  sideTrim: '0',
  seamOverlap: '0.1',
  endTrim: '0',
  patternRepeat: '0.5',
  sellingIncrement: '0',
  hasForbiddenZone: false,
  forbiddenStart: '2.5',
  forbiddenEnd: '3.2',
  pricePerLinear: '45',
};

const TOOL22_EMPTY: SheetVinylForm = {
  ...TOOL22_EXAMPLE,
  span: '',
  run: '',
  rollWidth: '',
  pricePerLinear: '0',
};

function validateSheetVinylForm(f: SheetVinylForm, unit: UnitSystem): ValidationMap {
  const err: ValidationMap = {};
  const lu = unit === 'imperial' ? 'ft' : 'm';
  const su = unit === 'imperial' ? 'in' : 'm';
  const span = parseNumberOrFraction(f.span, { label: 'Room span', allowFeetInches: true });
  const run = parseNumberOrFraction(f.run, { label: 'Room run', allowFeetInches: true });
  const rw = parseNumberOrFraction(f.rollWidth, { label: 'Roll width', allowFeetInches: true });
  const st = parseNumberOrFraction(f.sideTrim, { label: 'Side trim', allowZero: true });
  const ov = parseNumberOrFraction(f.seamOverlap, { label: 'Seam overlap', allowZero: true });
  const et = parseNumberOrFraction(f.endTrim, { label: 'End trim', allowZero: true });
  const pr = parseNumberOrFraction(f.patternRepeat, { label: 'Pattern repeat', allowZero: true });
  const inc = parseNumberOrFraction(f.sellingIncrement, { label: 'Selling increment', allowZero: true });
  const cost = parseNumberOrFraction(f.pricePerLinear, { label: 'Price per linear unit', allowZero: true });

  if (!span.ok) err.span = span.error;
  if (!run.ok) err.run = run.error;
  if (!rw.ok) err.rollWidth = rw.error;
  if (!st.ok) err.sideTrim = st.error;
  if (!ov.ok) err.seamOverlap = ov.error;
  if (!et.ok) err.endTrim = et.error;
  if (!pr.ok) err.patternRepeat = pr.error;
  if (!inc.ok) err.sellingIncrement = inc.error;
  if (!cost.ok) err.pricePerLinear = cost.error;

  if (rw.ok && st.ok && ov.ok) {
    const usableMm = toMm(rw.value!, lu) - toMm(st.value!, su);
    if (usableMm <= 0) err.sideTrim = 'Side trim consumes entire roll width.';
    else if (toMm(ov.value!, su) >= usableMm) err.seamOverlap = 'Seam overlap must be smaller than usable sheet width.';
  }

  if (f.hasForbiddenZone) {
    const fs = parseNumberOrFraction(f.forbiddenStart, { label: 'Zone start', allowZero: true, allowFeetInches: true });
    const fe = parseNumberOrFraction(f.forbiddenEnd, { label: 'Zone end', allowFeetInches: true });
    if (!fs.ok) err.forbiddenStart = fs.error;
    if (!fe.ok) err.forbiddenEnd = fe.error;
    if (fs.ok && fe.ok && toMm(fe.value!, lu) < toMm(fs.value!, lu)) {
      err.forbiddenEnd = 'Zone end must be greater than or equal to zone start.';
    }
  }
  return err;
}

function computeSheetVinylForm(f: SheetVinylForm, unit: UnitSystem): SheetVinylResult {
  const lu = unit === 'imperial' ? 'ft' : 'm';
  const su = unit === 'imperial' ? 'in' : 'm';
  const priceRaw = parseNumberOrFraction(f.pricePerLinear, { allowZero: true }).value!;
  return calculateSheetVinyl({
    spanM: fromMm(toMm(parseNumberOrFraction(f.span, { allowFeetInches: true }).value!, lu), 'm'),
    runM: fromMm(toMm(parseNumberOrFraction(f.run, { allowFeetInches: true }).value!, lu), 'm'),
    rollWidthM: fromMm(toMm(parseNumberOrFraction(f.rollWidth, { allowFeetInches: true }).value!, lu), 'm'),
    sideTrimM: fromMm(toMm(parseNumberOrFraction(f.sideTrim, { allowZero: true }).value!, su), 'm'),
    seamOverlapM: fromMm(toMm(parseNumberOrFraction(f.seamOverlap, { allowZero: true }).value!, su), 'm'),
    endTrimM: fromMm(toMm(parseNumberOrFraction(f.endTrim, { allowZero: true }).value!, su), 'm'),
    patternRepeatM: fromMm(toMm(parseNumberOrFraction(f.patternRepeat, { allowZero: true }).value!, su), 'm'),
    sellingIncrementM: fromMm(toMm(parseNumberOrFraction(f.sellingIncrement, { allowZero: true }).value!, lu), 'm'),
    hasForbiddenZone: f.hasForbiddenZone,
    forbiddenStartM: f.hasForbiddenZone ? fromMm(toMm(parseNumberOrFraction(f.forbiddenStart, { allowZero: true, allowFeetInches: true }).value!, lu), 'm') : 0,
    forbiddenEndM: f.hasForbiddenZone ? fromMm(toMm(parseNumberOrFraction(f.forbiddenEnd, { allowFeetInches: true }).value!, lu), 'm') : 0,
    pricePerLinearM: unit === 'imperial' ? priceRaw / 0.3048 : priceRaw,
  });
}

function convertSheetVinylForm(f: SheetVinylForm, from: UnitSystem, to: UnitSystem): SheetVinylForm {
  const lFrom = from === 'imperial' ? 'ft' : 'm';
  const lTo = to === 'imperial' ? 'ft' : 'm';
  const sFrom = from === 'imperial' ? 'in' : 'm';
  const sTo = to === 'imperial' ? 'in' : 'm';
  return {
    ...f,
    span: convertLengthString(f.span, lFrom, lTo, 2),
    run: convertLengthString(f.run, lFrom, lTo, 2),
    rollWidth: convertLengthString(f.rollWidth, lFrom, lTo, 2),
    sideTrim: convertLengthString(f.sideTrim, sFrom, sTo, 2),
    seamOverlap: convertLengthString(f.seamOverlap, sFrom, sTo, 2),
    endTrim: convertLengthString(f.endTrim, sFrom, sTo, 2),
    patternRepeat: convertLengthString(f.patternRepeat, sFrom, sTo, 2),
    sellingIncrement: convertLengthString(f.sellingIncrement, lFrom, lTo, 2),
    forbiddenStart: convertLengthString(f.forbiddenStart, lFrom, lTo, 2),
    forbiddenEnd: convertLengthString(f.forbiddenEnd, lFrom, lTo, 2),
    pricePerLinear: convertPricePerLinearString(f.pricePerLinear, from, to),
  };
}

export const SheetVinylSvg: React.FC<{
  result: SheetVinylResult;
  spanM: number;
  runM: number;
  hasForbidden: boolean;
  forbiddenStartM: number;
  forbiddenEndM: number;
  unit: UnitSystem;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ result, spanM, runM, hasForbidden, forbiddenStartM, forbiddenEndM, unit, svgRef, compact = false }) => {
  const lu = unit === 'imperial' ? 'ft' : 'm';
  const vbW = compact ? 340 : 540;
  const vbH = compact ? 220 : 320;
  const padL = compact ? 42 : 58;
  const padT = compact ? 28 : 40;
  const padR = 22;
  const padB = 26;
  const availW = vbW - padL - padR;
  const availH = vbH - padT - padB;
  const scale = Math.min(availW / Math.max(spanM, 0.1), availH / Math.max(runM, 0.1));
  const rx = padL + (availW - spanM * scale) / 2;
  const ry = padT + (availH - runM * scale) / 2;
  const rw = spanM * scale;
  const rh = runM * scale;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${vbW} ${vbH}`}
      className="w-full max-w-[560px] h-auto"
      role="img"
      aria-label={`Sheet vinyl seam diagram with ${result.dropsCount} drops and ${result.seamCentersM.length} seams`}
    >
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <text x={rx + rw / 2} y={ry - 14} textAnchor="middle" fontSize={compact ? 10 : 12} fontWeight="600" fill="#101828">
        Span: {formatNum(fromMm(spanM * 1000, lu), 2)} {lu}
      </text>
      <text
        x={rx - 18}
        y={ry + rh / 2}
        textAnchor="middle"
        fontSize={compact ? 10 : 12}
        fontWeight="600"
        fill="#101828"
        transform={`rotate(-90 ${rx - 18} ${ry + rh / 2})`}
      >
        Run: {formatNum(fromMm(runM * 1000, lu), 2)} {lu}
      </text>

      {result.drops.map((d) => {
        const sx = rx + d.startSpanM * scale;
        const sw = (Math.min(spanM, d.endSpanM) - d.startSpanM) * scale;
        return (
          <rect
            key={d.dropNumber}
            x={sx}
            y={ry}
            width={Math.max(1, sw)}
            height={rh}
            fill={d.dropNumber % 2 === 1 ? '#E6F4F3' : '#CBE5E1'}
            fillOpacity="0.8"
            stroke="#087B72"
            strokeWidth="1"
          />
        );
      })}

      {hasForbidden && (
        <rect
          x={rx + forbiddenStartM * scale}
          y={ry}
          width={Math.max(2, (forbiddenEndM - forbiddenStartM) * scale)}
          height={rh}
          fill="#FDE68A"
          fillOpacity="0.45"
          stroke="#D97706"
          strokeDasharray="3 2"
        />
      )}

      {result.seamCentersM.map((sc, idx) => {
        const sx = rx + sc * scale;
        const hit = result.forbiddenSeamHits.includes(sc);
        return (
          <g key={idx}>
            <line x1={sx} y1={ry - 4} x2={sx} y2={ry + rh + 4} stroke={hit ? '#D97706' : '#B42318'} strokeWidth="2.2" strokeDasharray="5 3" />
            {!compact && (
              <text x={sx + 4} y={ry + rh + 16} fontSize="10" fontWeight="600" fill={hit ? '#B45309' : '#B42318'}>
                Seam @ {formatNum(fromMm(sc * 1000, lu), 2)} {lu}
              </text>
            )}
          </g>
        );
      })}

      <rect x={rx} y={ry} width={rw} height={rh} fill="none" stroke="#101828" strokeWidth="1.8" />
    </svg>
  );
};

export const SheetVinylPlannerTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<SheetVinylForm, SheetVinylResult>({
    slug: tool.slug,
    exampleUnit: 'metric',
    exampleForm: TOOL22_EXAMPLE,
    emptyForm: TOOL22_EMPTY,
    validate: validateSheetVinylForm,
    compute: computeSheetVinylForm,
    convertFormUnits: convertSheetVinylForm,
    formatAnnouncement: (res, unit) => {
      const lu = unit === 'imperial' ? 'ft' : 'm';
      return `Sheet vinyl plan updated: ${res.dropsCount} drops, ${formatNum(fromMm(res.billedLinearM * 1000, lu), 2)} linear ${lu}.`;
    },
  });

  const { form, submittedForm, errors, unitSystem, result, submittedUnit } = state;
  const lu = unitSystem === 'imperial' ? 'ft' : 'm';
  const su = unitSystem === 'imperial' ? 'in' : 'm';
  const outLu = submittedUnit === 'imperial' ? 'ft' : 'm';
  const outAu = submittedUnit === 'imperial' ? 'sq ft' : 'm²';
  const outAreaKey = submittedUnit === 'imperial' ? 'sq_ft' : 'sq_m';

  const spanM = fromMm(toMm(parseNumberOrFraction(submittedForm.span, { allowFeetInches: true }).value || 5.8, outLu), 'm');
  const runM = fromMm(toMm(parseNumberOrFraction(submittedForm.run, { allowFeetInches: true }).value || 4.1, outLu), 'm');
  const fStartM = fromMm(toMm(parseNumberOrFraction(submittedForm.forbiddenStart, { allowZero: true, allowFeetInches: true }).value || 0, outLu), 'm');
  const fEndM = fromMm(toMm(parseNumberOrFraction(submittedForm.forbiddenEnd, { allowZero: true, allowFeetInches: true }).value || 0, outLu), 'm');

  const headers = ['Drop #', `Span range (${outLu})`, `Overlap (${outLu})`, `Cut length (${outLu})`];
  const rows = result.drops.map((d) => [
    `Drop ${d.dropNumber}`,
    `${formatNum(fromMm(d.startSpanM * 1000, outLu), 2)} – ${formatNum(fromMm(d.endSpanM * 1000, outLu), 2)}`,
    formatNum(fromMm(d.overlapWithPrevM * 1000, outLu), 2),
    formatNum(fromMm(d.cutLengthM * 1000, outLu), 2),
  ]);

  const warnings = result.forbiddenSeamHits.map(
    (s) => `Seam at ${formatNum(fromMm(s * 1000, outLu), 2)} ${outLu} falls inside your forbidden doorway/traffic zone.`
  );

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Sheet roll & seam rules"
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
      diagramTitle={`Sheet vinyl drops (${result.dropsCount} ${result.dropsCount === 1 ? 'drop' : 'drops'})`}
      diagramSvg={
        <SheetVinylSvg
          result={result}
          spanM={spanM}
          runM={runM}
          hasForbidden={form.hasForbiddenZone}
          forbiddenStartM={fStartM}
          forbiddenEndM={fEndM}
          unit={submittedUnit}
          svgRef={svgRef}
        />
      }
      diagramTextEquivalent={`Sheet vinyl plan needs ${result.dropsCount} drops totaling ${formatNum(fromMm(result.billedLinearM * 1000, outLu), 2)} linear ${outLu} (${formatNum(fromSqM(result.billedAreaSqM, outAreaKey), 2)} ${outAu}).`}
      kpis={[
        { label: 'Sheet drops', value: String(result.dropsCount), sublabel: `${result.seamCentersM.length} seam(s)` },
        { label: 'Billed linear length', value: `${formatNum(fromMm(result.billedLinearM * 1000, outLu), 2)} ${outLu}` },
        { label: 'Billed area', value: `${formatNum(fromSqM(result.billedAreaSqM, outAreaKey), 2)} ${outAu}` },
        { label: 'Estimated cost', value: formatCurrency(result.totalCost) },
      ]}
      warnings={warnings}
      assumptions={[
        'Overlap deducts from effective span on second and subsequent sheets only',
        'Each drop rounds individually to the straight-match pattern repeat',
      ]}
      breakdownTable={{ headers, rows }}
      onDownloadCustomCsv={() => downloadCsv(headers, rows, 'sheet-vinyl-drops.csv')}
      pdfInputs={[
        { label: 'Room (span × run)', value: `${form.span} × ${form.run} ${lu}` },
        { label: 'Roll width', value: `${form.rollWidth} ${lu}` },
        { label: 'Side trim / overlap', value: `${form.sideTrim} / ${form.seamOverlap} ${su}` },
        { label: 'Pattern repeat / end trim', value: `${form.patternRepeat} / ${form.endTrim} ${su}` },
      ]}
      workedExampleDiagram={
        <SheetVinylSvg
          result={computeSheetVinylForm(TOOL22_EXAMPLE, 'metric')}
          spanM={5.8}
          runM={4.1}
          hasForbidden={false}
          forbiddenStartM={0}
          forbiddenEndM={0}
          unit="metric"
          compact
        />
      }
      formContent={
        <>
          <UnitInput label="Room span (across sheets)" value={form.span} onChange={(v) => state.updateForm((p) => ({ ...p, span: v }))} unit={lu} error={errors.span} />
          <UnitInput label="Room run (along roll)" value={form.run} onChange={(v) => state.updateForm((p) => ({ ...p, run: v }))} unit={lu} error={errors.run} />
          <UnitInput label="Roll width" value={form.rollWidth} onChange={(v) => state.updateForm((p) => ({ ...p, rollWidth: v }))} unit={lu} error={errors.rollWidth} />
          <UnitInput label="Side trim" value={form.sideTrim} onChange={(v) => state.updateForm((p) => ({ ...p, sideTrim: v }))} unit={su} error={errors.sideTrim} />
          <UnitInput label="Seam overlap" value={form.seamOverlap} onChange={(v) => state.updateForm((p) => ({ ...p, seamOverlap: v }))} unit={su} error={errors.seamOverlap} />
          <UnitInput label="End trim per drop" value={form.endTrim} onChange={(v) => state.updateForm((p) => ({ ...p, endTrim: v }))} unit={su} error={errors.endTrim} />
          <UnitInput label="Pattern repeat" value={form.patternRepeat} onChange={(v) => state.updateForm((p) => ({ ...p, patternRepeat: v }))} unit={su} error={errors.patternRepeat} />
          <UnitInput label="Selling increment" value={form.sellingIncrement} onChange={(v) => state.updateForm((p) => ({ ...p, sellingIncrement: v }))} unit={lu} error={errors.sellingIncrement} />
          <UnitInput label={`Price per linear ${lu}`} value={form.pricePerLinear} onChange={(v) => state.updateForm((p) => ({ ...p, pricePerLinear: v }))} unit="$" error={errors.pricePerLinear} />

          <label className="flex items-center gap-2 text-[13px] text-[#344054] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={form.hasForbiddenZone}
              onChange={(e) => state.updateForm((p) => ({ ...p, hasForbiddenZone: e.target.checked }))}
              className="w-4 h-4 accent-[#087B72]"
            />
            <span>Highlight forbidden doorway / traffic seam zone</span>
          </label>
          {form.hasForbiddenZone && (
            <div className="grid grid-cols-2 gap-2">
              <UnitInput label="Zone start" value={form.forbiddenStart} onChange={(v) => state.updateForm((p) => ({ ...p, forbiddenStart: v }))} unit={lu} error={errors.forbiddenStart} />
              <UnitInput label="Zone end" value={form.forbiddenEnd} onChange={(v) => state.updateForm((p) => ({ ...p, forbiddenEnd: v }))} unit={lu} error={errors.forbiddenEnd} />
            </div>
          )}
        </>
      }
    />
  );
};
