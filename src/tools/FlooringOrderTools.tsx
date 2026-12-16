import React, { useEffect, useRef } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ToolDefinition, ValidationMap } from '../lib/types';
import {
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
import { SegmentedField, SelectField, UnitInput } from '../components/FormControls';
import {
  FlooringCalcResult,
  FlooringCostResult,
  HardwoodCalcResult,
  LaminateCalcResult,
  MultiRoomResult,
  VinylComparisonResult,
  calculateFlooringBoxes,
  calculateFlooringCost,
  calculateHardwoodMixedWidths,
  calculateLaminate,
  calculateMultiRoom,
  calculateVinylComparison,
} from '../engines/flooringOrderEngines';
import { downloadCsv } from '../lib/export';

interface CommonToolProps {
  tool: ToolDefinition;
  onNavigate?: (path: string) => void;
}

// ============================================================================
// TOOL 02: Flooring Calculator
// ============================================================================

interface FlooringForm {
  mode: 'dimensions' | 'known-area';
  roomLength: string;
  roomWidth: string;
  knownArea: string;
  exclusionArea: string;
  cartonCoverage: string;
  allowancePct: string;
  pricingMode: 'per-carton' | 'per-area';
  priceValue: string;
}

const TOOL02_EXAMPLE: FlooringForm = {
  mode: 'dimensions',
  roomLength: '15',
  roomWidth: '12',
  knownArea: '180',
  exclusionArea: '0',
  cartonCoverage: '22',
  allowancePct: '10',
  pricingMode: 'per-carton',
  priceValue: '48',
};

const TOOL02_EMPTY: FlooringForm = {
  ...TOOL02_EXAMPLE,
  roomLength: '',
  roomWidth: '',
  knownArea: '',
  cartonCoverage: '',
  priceValue: '0',
};

function validateFlooringForm(f: FlooringForm): ValidationMap {
  const err: ValidationMap = {};
  let gross = 0;
  if (f.mode === 'dimensions') {
    const l = parseNumberOrFraction(f.roomLength, { label: 'Room length', allowFeetInches: true });
    const w = parseNumberOrFraction(f.roomWidth, { label: 'Room width', allowFeetInches: true });
    if (!l.ok) err.roomLength = l.error;
    if (!w.ok) err.roomWidth = w.error;
    if (l.ok && w.ok) gross = l.value! * w.value!;
  } else {
    const a = parseNumberOrFraction(f.knownArea, { label: 'Known area' });
    if (!a.ok) err.knownArea = a.error;
    else gross = a.value!;
  }
  const ex = parseNumberOrFraction(f.exclusionArea, { label: 'Exclusion area', allowZero: true });
  if (!ex.ok) err.exclusionArea = ex.error;
  else if (gross > 0 && ex.value! >= gross) err.exclusionArea = 'Exclusions must be smaller than floor area.';

  const cov = parseNumberOrFraction(f.cartonCoverage, { label: 'Carton coverage' });
  if (!cov.ok) err.cartonCoverage = cov.error;
  const allow = parseNumberOrFraction(f.allowancePct, { label: 'Allowance %', allowZero: true, max: 100 });
  if (!allow.ok) err.allowancePct = allow.error;
  const price = parseNumberOrFraction(f.priceValue, { label: 'Price', allowZero: true });
  if (!price.ok) err.priceValue = price.error;
  return err;
}

function computeFlooringForm(f: FlooringForm, unit: UnitSystem): FlooringCalcResult {
  const lenUnit = unit === 'imperial' ? 'ft' : 'm';
  const areaUnit = unit === 'imperial' ? 'sq_ft' : 'sq_m';
  return calculateFlooringBoxes({
    mode: f.mode,
    roomLengthM: f.mode === 'dimensions' ? fromMm(toMm(parseNumberOrFraction(f.roomLength, { allowFeetInches: true }).value!, lenUnit), 'm') : 0,
    roomWidthM: f.mode === 'dimensions' ? fromMm(toMm(parseNumberOrFraction(f.roomWidth, { allowFeetInches: true }).value!, lenUnit), 'm') : 0,
    knownAreaSqM: f.mode === 'known-area' ? toSqM(parseNumberOrFraction(f.knownArea).value!, areaUnit) : 0,
    exclusionAreaSqM: toSqM(parseNumberOrFraction(f.exclusionArea, { allowZero: true }).value!, areaUnit),
    cartonCoverageSqM: toSqM(parseNumberOrFraction(f.cartonCoverage).value!, areaUnit),
    allowancePct: parseNumberOrFraction(f.allowancePct, { allowZero: true }).value!,
    pricingMode: f.pricingMode,
    priceValue: parseNumberOrFraction(f.priceValue, { allowZero: true }).value!,
  });
}

function convertFlooringForm(f: FlooringForm, from: UnitSystem, to: UnitSystem): FlooringForm {
  const lFrom = from === 'imperial' ? 'ft' : 'm';
  const lTo = to === 'imperial' ? 'ft' : 'm';
  const aFrom = from === 'imperial' ? 'sq_ft' : 'sq_m';
  const aTo = to === 'imperial' ? 'sq_ft' : 'sq_m';
  return {
    ...f,
    roomLength: convertLengthString(f.roomLength, lFrom, lTo, 2),
    roomWidth: convertLengthString(f.roomWidth, lFrom, lTo, 2),
    knownArea: convertAreaString(f.knownArea, aFrom, aTo, 2),
    exclusionArea: convertAreaString(f.exclusionArea, aFrom, aTo, 2),
    cartonCoverage: convertAreaString(f.cartonCoverage, aFrom, aTo, 3),
  };
}

const FlooringCoverageSvg: React.FC<{
  res: FlooringCalcResult;
  unit: UnitSystem;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ res, unit, svgRef, compact = false }) => {
  const areaUnit = unit === 'imperial' ? 'sq_ft' : 'sq_m';
  const areaLbl = unit === 'imperial' ? 'sq ft' : 'm²';
  const net = fromSqM(res.netAreaSqM, areaUnit);
  const target = fromSqM(res.targetAreaSqM, areaUnit);
  const purchased = fromSqM(res.purchasedAreaSqM, areaUnit);
  const maxVal = Math.max(purchased, target, 1);

  const vbW = compact ? 330 : 520;
  const vbH = compact ? 180 : 230;
  const barW = vbW - 60;
  const netW = (net / maxVal) * barW;
  const targetW = (target / maxVal) * barW;
  const purchW = (purchased / maxVal) * barW;

  return (
    <svg ref={svgRef} viewBox={`0 0 ${vbW} ${vbH}`} className="w-full max-w-[540px] h-auto" role="img" aria-label={`Coverage comparison bar: ${formatNum(net, 1)} ${areaLbl} net, ${formatNum(target, 1)} ${areaLbl} target, ${res.cartons} cartons (${formatNum(purchased, 1)} ${areaLbl})`}>
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <text x="30" y="34" fontSize="12" fontWeight="600" fill="#101828">
        Covered footprint vs purchased cartons ({res.cartons} boxes)
      </text>

      {/* Net floor */}
      <text x="30" y="64" fontSize="11" fill="#475467">Net floor area: {formatNum(net, 2)} {areaLbl}</text>
      <rect x="30" y="70" width={Math.max(4, netW)} height="22" rx="4" fill="#087B72" />

      {/* Target with allowance */}
      <text x="30" y="114" fontSize="11" fill="#475467">Target (+allowance): {formatNum(target, 2)} {areaLbl}</text>
      <rect x="30" y="120" width={Math.max(4, targetW)} height="22" rx="4" fill="#5CA49B" />

      {/* Purchased cartons */}
      <text x="30" y="164" fontSize="11" fill="#475467">Purchased ({res.cartons} cartons, last {res.lastCartonFillPct}% filled): {formatNum(purchased, 2)} {areaLbl}</text>
      <rect x="30" y="170" width={Math.max(4, purchW)} height="22" rx="4" fill="#D2A26E" />
    </svg>
  );
};

export const FlooringCalculatorTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<FlooringForm, FlooringCalcResult>({
    slug: tool.slug,
    exampleUnit: 'imperial',
    exampleForm: TOOL02_EXAMPLE,
    emptyForm: TOOL02_EMPTY,
    validate: validateFlooringForm,
    compute: computeFlooringForm,
    convertFormUnits: convertFlooringForm,
    formatAnnouncement: (res) => `Need ${res.cartons} cartons costing ${formatCurrency(res.totalCost)}.`,
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.search) return;
    const params = new URLSearchParams(window.location.search);
    const l = params.get('l');
    const w = params.get('w');
    const cov = params.get('cov');
    const waste = params.get('waste');
    if (l && w) {
      const next: FlooringForm = {
        ...TOOL02_EXAMPLE,
        mode: 'dimensions',
        roomLength: l,
        roomWidth: w,
        cartonCoverage: cov || TOOL02_EXAMPLE.cartonCoverage,
        allowancePct: waste ?? TOOL02_EXAMPLE.allowancePct,
      };
      if (!Object.values(validateFlooringForm(next)).some(Boolean)) {
        state.applyFormAndSubmit(next, 'imperial');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { form, errors, unitSystem, result, submittedUnit } = state;
  const lUnit = unitSystem === 'imperial' ? 'ft' : 'm';
  const aUnit = unitSystem === 'imperial' ? 'sq ft' : 'm²';
  const outAreaType = submittedUnit === 'imperial' ? 'sq_ft' : 'sq_m';
  const outAreaLabel = submittedUnit === 'imperial' ? 'sq ft' : 'm²';

  const netStr = `${formatNum(fromSqM(result.netAreaSqM, outAreaType), 2)} ${outAreaLabel}`;
  const targetStr = `${formatNum(fromSqM(result.targetAreaSqM, outAreaType), 2)} ${outAreaLabel}`;
  const purchStr = `${formatNum(fromSqM(result.purchasedAreaSqM, outAreaType), 2)} ${outAreaLabel}`;
  const spareStr = `${formatNum(fromSqM(result.surplusOverNetSqM, outAreaType), 2)} ${outAreaLabel}`;

  const tableHeaders = ['Item', 'Value'];
  const tableRows = [
    ['Gross floor area', `${formatNum(fromSqM(result.grossAreaSqM, outAreaType), 2)} ${outAreaLabel}`],
    ['Net area (after exclusions)', netStr],
    ['Target area (with allowance)', targetStr],
    ['Complete cartons to buy', `${result.cartons} cartons`],
    ['Purchased coverage', purchStr],
    ['Remaining beyond target', `${formatNum(fromSqM(result.remainingBeyondTargetSqM, outAreaType), 2)} ${outAreaLabel}`],
    ['Total surplus over net floor', spareStr],
    ['Material checkout cost', formatCurrency(result.totalCost)],
  ];

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Floor & carton details"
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
      diagramTitle="Coverage & carton fill breakdown"
      diagramSvg={<FlooringCoverageSvg res={result} unit={submittedUnit} svgRef={svgRef} />}
      diagramTextEquivalent={`Net area ${netStr}, target area ${targetStr}, ordering ${result.cartons} cartons (${purchStr}) for ${formatCurrency(result.totalCost)}.`}
      kpis={[
        { label: 'Net area', value: netStr },
        { label: 'Target area', value: targetStr },
        { label: 'Boxes to order', value: String(result.cartons), sublabel: purchStr },
        { label: 'Checkout cost', value: formatCurrency(result.totalCost), sublabel: `${spareStr} spare` },
      ]}
      assumptions={[
        `Carton coverage: ${form.cartonCoverage} ${aUnit}`,
        `Allowance: ${form.allowancePct}%`,
        `Billing basis: ${form.pricingMode === 'per-carton' ? 'Per full carton' : 'Per purchased area'}`,
      ]}
      breakdownTable={{ headers: tableHeaders, rows: tableRows }}
      pdfInputs={[
        { label: 'Input mode', value: form.mode === 'dimensions' ? `${form.roomLength} × ${form.roomWidth} ${lUnit}` : `${form.knownArea} ${aUnit}` },
        { label: 'Exclusions', value: `${form.exclusionArea} ${aUnit}` },
        { label: 'Carton coverage', value: `${form.cartonCoverage} ${aUnit}` },
        { label: 'Allowance / price', value: `${form.allowancePct}% / $${form.priceValue} (${form.pricingMode})` },
      ]}
      workedExampleDiagram={<FlooringCoverageSvg res={computeFlooringForm(TOOL02_EXAMPLE, 'imperial')} unit="imperial" compact />}
      formContent={
        <>
          <SegmentedField
            label="Area input"
            value={form.mode}
            onChange={(v) => state.updateForm((p) => ({ ...p, mode: v }))}
            options={[
              { value: 'dimensions', label: 'Length × width' },
              { value: 'known-area', label: 'Known area' },
            ]}
          />
          {form.mode === 'dimensions' ? (
            <>
              <UnitInput label="Room length" value={form.roomLength} onChange={(v) => state.updateForm((p) => ({ ...p, roomLength: v }))} unit={lUnit} error={errors.roomLength} />
              <UnitInput label="Room width" value={form.roomWidth} onChange={(v) => state.updateForm((p) => ({ ...p, roomWidth: v }))} unit={lUnit} error={errors.roomWidth} />
            </>
          ) : (
            <UnitInput label="Known gross area" value={form.knownArea} onChange={(v) => state.updateForm((p) => ({ ...p, knownArea: v }))} unit={aUnit} error={errors.knownArea} />
          )}
          <UnitInput label="Built-in exclusions" value={form.exclusionArea} onChange={(v) => state.updateForm((p) => ({ ...p, exclusionArea: v }))} unit={aUnit} error={errors.exclusionArea} />
          <UnitInput label="Carton coverage" value={form.cartonCoverage} onChange={(v) => state.updateForm((p) => ({ ...p, cartonCoverage: v }))} unit={aUnit} error={errors.cartonCoverage} />
          <UnitInput label="Waste allowance" value={form.allowancePct} onChange={(v) => state.updateForm((p) => ({ ...p, allowancePct: v }))} unit="%" error={errors.allowancePct} />
          <SegmentedField
            label="Price unit"
            value={form.pricingMode}
            onChange={(v) => state.updateForm((p) => ({ ...p, pricingMode: v }))}
            options={[
              { value: 'per-carton', label: 'Per carton' },
              { value: 'per-area', label: `Per ${aUnit}` },
            ]}
          />
          <UnitInput label={form.pricingMode === 'per-carton' ? 'Price per carton' : `Price per ${aUnit}`} value={form.priceValue} onChange={(v) => state.updateForm((p) => ({ ...p, priceValue: v }))} unit="$" error={errors.priceValue} />
        </>
      }
    />
  );
};

// ============================================================================
// TOOL 13: Laminate Flooring Calculator
// ============================================================================

interface LaminateForm {
  mode: 'dimensions' | 'known-area';
  roomLength: string;
  roomWidth: string;
  knownArea: string;
  packCoverage: string;
  laminateReservePct: string;
  pricePerPack: string;
  hasAttachedPad: boolean;
  underlayCoverage: string;
  underlayReservePct: string;
  pricePerRoll: string;
}

const TOOL13_EXAMPLE: LaminateForm = {
  mode: 'known-area',
  roomLength: '6',
  roomWidth: '4',
  knownArea: '24',
  packCoverage: '2.2',
  laminateReservePct: '8',
  pricePerPack: '30',
  hasAttachedPad: false,
  underlayCoverage: '10',
  underlayReservePct: '0',
  pricePerRoll: '15',
};

const TOOL13_EMPTY: LaminateForm = {
  ...TOOL13_EXAMPLE,
  knownArea: '',
  roomLength: '',
  roomWidth: '',
  packCoverage: '',
  pricePerPack: '0',
  pricePerRoll: '0',
};

function validateLaminateForm(f: LaminateForm): ValidationMap {
  const err: ValidationMap = {};
  if (f.mode === 'dimensions') {
    const l = parseNumberOrFraction(f.roomLength, { label: 'Length', allowFeetInches: true });
    const w = parseNumberOrFraction(f.roomWidth, { label: 'Width', allowFeetInches: true });
    if (!l.ok) err.roomLength = l.error;
    if (!w.ok) err.roomWidth = w.error;
  } else {
    const a = parseNumberOrFraction(f.knownArea, { label: 'Floor area' });
    if (!a.ok) err.knownArea = a.error;
  }
  const pc = parseNumberOrFraction(f.packCoverage, { label: 'Pack coverage' });
  if (!pc.ok) err.packCoverage = pc.error;
  const lr = parseNumberOrFraction(f.laminateReservePct, { label: 'Laminate reserve', allowZero: true, max: 100 });
  if (!lr.ok) err.laminateReservePct = lr.error;
  const pp = parseNumberOrFraction(f.pricePerPack, { label: 'Pack price', allowZero: true });
  if (!pp.ok) err.pricePerPack = pp.error;
  if (!f.hasAttachedPad) {
    const uc = parseNumberOrFraction(f.underlayCoverage, { label: 'Underlay roll coverage' });
    if (!uc.ok) err.underlayCoverage = uc.error;
    const ur = parseNumberOrFraction(f.underlayReservePct, { label: 'Underlay reserve', allowZero: true, max: 100 });
    if (!ur.ok) err.underlayReservePct = ur.error;
    const pr = parseNumberOrFraction(f.pricePerRoll, { label: 'Roll price', allowZero: true });
    if (!pr.ok) err.pricePerRoll = pr.error;
  }
  return err;
}

function computeLaminateForm(f: LaminateForm, unit: UnitSystem): LaminateCalcResult {
  const lUnit = unit === 'imperial' ? 'ft' : 'm';
  const aUnit = unit === 'imperial' ? 'sq_ft' : 'sq_m';
  return calculateLaminate({
    mode: f.mode,
    roomLengthM: f.mode === 'dimensions' ? fromMm(toMm(parseNumberOrFraction(f.roomLength, { allowFeetInches: true }).value!, lUnit), 'm') : 0,
    roomWidthM: f.mode === 'dimensions' ? fromMm(toMm(parseNumberOrFraction(f.roomWidth, { allowFeetInches: true }).value!, lUnit), 'm') : 0,
    knownAreaSqM: f.mode === 'known-area' ? toSqM(parseNumberOrFraction(f.knownArea).value!, aUnit) : 0,
    packCoverageSqM: toSqM(parseNumberOrFraction(f.packCoverage).value!, aUnit),
    laminateReservePct: parseNumberOrFraction(f.laminateReservePct, { allowZero: true }).value!,
    pricePerPack: parseNumberOrFraction(f.pricePerPack, { allowZero: true }).value!,
    hasAttachedPad: f.hasAttachedPad,
    underlayRollCoverageSqM: f.hasAttachedPad ? 1 : toSqM(parseNumberOrFraction(f.underlayCoverage).value!, aUnit),
    underlayReservePct: f.hasAttachedPad ? 0 : parseNumberOrFraction(f.underlayReservePct, { allowZero: true }).value!,
    pricePerRoll: f.hasAttachedPad ? 0 : parseNumberOrFraction(f.pricePerRoll, { allowZero: true }).value!,
  });
}

function convertLaminateForm(f: LaminateForm, from: UnitSystem, to: UnitSystem): LaminateForm {
  const lF = from === 'imperial' ? 'ft' : 'm';
  const lT = to === 'imperial' ? 'ft' : 'm';
  const aF = from === 'imperial' ? 'sq_ft' : 'sq_m';
  const aT = to === 'imperial' ? 'sq_ft' : 'sq_m';
  return {
    ...f,
    roomLength: convertLengthString(f.roomLength, lF, lT, 2),
    roomWidth: convertLengthString(f.roomWidth, lF, lT, 2),
    knownArea: convertAreaString(f.knownArea, aF, aT, 2),
    packCoverage: convertAreaString(f.packCoverage, aF, aT, 3),
    underlayCoverage: convertAreaString(f.underlayCoverage, aF, aT, 2),
  };
}

const LaminateLayerSvg: React.FC<{
  res: LaminateCalcResult;
  unit: UnitSystem;
  hasAttachedPad: boolean;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ res, unit, hasAttachedPad, svgRef, compact = false }) => {
  const areaT = unit === 'imperial' ? 'sq_ft' : 'sq_m';
  const areaL = unit === 'imperial' ? 'sq ft' : 'm²';
  const vbW = compact ? 330 : 520;
  const vbH = compact ? 165 : 210;

  return (
    <svg ref={svgRef} viewBox={`0 0 ${vbW} ${vbH}`} className="w-full max-w-[540px] h-auto" role="img" aria-label={`Laminate ${res.laminatePacks} packs and ${hasAttachedPad ? 'attached pad' : `${res.underlayRolls} underlay rolls`}`}>
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <text x="24" y="30" fontSize="12" fontWeight="600" fill="#101828">
        Floor assembly & package breakdown
      </text>
      {/* Laminate layer */}
      <rect x="24" y="48" width={vbW - 48} height="34" rx="5" fill="#D2A26E" stroke="#7A5230" />
      <text x="36" y="69" fontSize="11.5" fontWeight="600" fill="#101828">
        Laminate boards: {res.laminatePacks} packs ({formatNum(fromSqM(res.laminatePurchasedSqM, areaT), 2)} {areaL}) · {formatCurrency(res.laminateCost)}
      </text>
      {/* Underlay layer */}
      <rect x="24" y="92" width={vbW - 48} height="28" rx="5" fill={hasAttachedPad ? '#E2E8F0' : '#9ED2C6'} stroke="#475467" strokeDasharray={hasAttachedPad ? '4 3' : undefined} />
      <text x="36" y="110" fontSize="11" fontWeight="600" fill="#101828">
        {hasAttachedPad
          ? 'Attached pad included (no separate underlay rolls)'
          : `Underlayment: ${res.underlayRolls} rolls (${formatNum(fromSqM(res.underlayPurchasedSqM, areaT), 2)} ${areaL}) · ${formatCurrency(res.underlayCost)}`}
      </text>
      {/* Subfloor */}
      <rect x="24" y="128" width={vbW - 48} height="20" rx="4" fill="#CBD5E1" />
      <text x="36" y="142" fontSize="10" fill="#344054">
        Subfloor ({formatNum(fromSqM(res.netAreaSqM, areaT), 2)} {areaL} net)
      </text>
    </svg>
  );
};

export const LaminateCalculatorTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<LaminateForm, LaminateCalcResult>({
    slug: tool.slug,
    exampleUnit: 'metric',
    exampleForm: TOOL13_EXAMPLE,
    emptyForm: TOOL13_EMPTY,
    validate: validateLaminateForm,
    compute: computeLaminateForm,
    convertFormUnits: convertLaminateForm,
    formatAnnouncement: (res) =>
      `Need ${res.laminatePacks} laminate packs${res.underlayRolls > 0 ? ` and ${res.underlayRolls} underlay rolls` : ''}, totaling ${formatCurrency(res.totalCost)}.`,
  });

  const { form, errors, unitSystem, result, submittedUnit, submittedForm } = state;
  const lU = unitSystem === 'imperial' ? 'ft' : 'm';
  const aU = unitSystem === 'imperial' ? 'sq ft' : 'm²';
  const outAreaT = submittedUnit === 'imperial' ? 'sq_ft' : 'sq_m';
  const outAreaL = submittedUnit === 'imperial' ? 'sq ft' : 'm²';

  const rows: string[][] = [
    ['Laminate boards', `${result.laminatePacks} packs`, `${formatNum(fromSqM(result.laminatePurchasedSqM, outAreaT), 2)} ${outAreaL}`, formatCurrency(result.laminateCost)],
  ];
  if (!submittedForm.hasAttachedPad) {
    rows.push(['Separate underlay', `${result.underlayRolls} rolls`, `${formatNum(fromSqM(result.underlayPurchasedSqM, outAreaT), 2)} ${outAreaL}`, formatCurrency(result.underlayCost)]);
  }
  rows.push(['Combined total', '—', `${formatNum(fromSqM(result.netAreaSqM, outAreaT), 2)} ${outAreaL} net`, formatCurrency(result.totalCost)]);

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Laminate & underlay inputs"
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
      diagramTitle="Flooring & underlay assembly"
      diagramSvg={<LaminateLayerSvg res={result} unit={submittedUnit} hasAttachedPad={submittedForm.hasAttachedPad} svgRef={svgRef} />}
      diagramTextEquivalent={`Laminate order: ${result.laminatePacks} packs (${formatCurrency(result.laminateCost)})${!submittedForm.hasAttachedPad ? `, underlay: ${result.underlayRolls} rolls (${formatCurrency(result.underlayCost)})` : ''}. Total ${formatCurrency(result.totalCost)}.`}
      kpis={[
        { label: 'Laminate packs', value: `${result.laminatePacks} packs`, sublabel: formatCurrency(result.laminateCost) },
        { label: 'Underlay rolls', value: submittedForm.hasAttachedPad ? '0 (attached)' : `${result.underlayRolls} rolls`, sublabel: submittedForm.hasAttachedPad ? 'Pad built-in' : formatCurrency(result.underlayCost) },
        { label: 'Laminate target', value: `${formatNum(fromSqM(result.laminateTargetSqM, outAreaT), 2)} ${outAreaL}` },
        { label: 'Combined total', value: formatCurrency(result.totalCost) },
      ]}
      assumptions={[
        `Laminate reserve: ${form.laminateReservePct}%`,
        submittedForm.hasAttachedPad ? 'Attached pad enabled (no extra foam underlay)' : `Underlay reserve: ${form.underlayReservePct}%`,
        'Check manufacturer vapor-barrier rules over concrete subfloors',
      ]}
      breakdownTable={{ headers: ['Layer', 'Quantity', 'Purchased coverage', 'Cost'], rows }}
      pdfInputs={[
        { label: 'Floor area', value: form.mode === 'dimensions' ? `${form.roomLength} × ${form.roomWidth} ${lU}` : `${form.knownArea} ${aU}` },
        { label: 'Laminate pack', value: `${form.packCoverage} ${aU} (${form.laminateReservePct}% extra, $${form.pricePerPack})` },
        ...(submittedForm.hasAttachedPad
          ? [{ label: 'Underlay', value: 'Attached pad (no separate layer)' }]
          : [{ label: 'Underlay roll', value: `${form.underlayCoverage} ${aU} (${form.underlayReservePct}% extra, $${form.pricePerRoll})` }]),
      ]}
      workedExampleDiagram={<LaminateLayerSvg res={computeLaminateForm(TOOL13_EXAMPLE, 'metric')} unit="metric" hasAttachedPad={false} compact />}
      formContent={
        <>
          <SegmentedField
            label="Area input"
            value={form.mode}
            onChange={(v) => state.updateForm((p) => ({ ...p, mode: v }))}
            options={[
              { value: 'known-area', label: 'Known area' },
              { value: 'dimensions', label: 'Length × width' },
            ]}
          />
          {form.mode === 'dimensions' ? (
            <>
              <UnitInput label="Room length" value={form.roomLength} onChange={(v) => state.updateForm((p) => ({ ...p, roomLength: v }))} unit={lU} error={errors.roomLength} />
              <UnitInput label="Room width" value={form.roomWidth} onChange={(v) => state.updateForm((p) => ({ ...p, roomWidth: v }))} unit={lU} error={errors.roomWidth} />
            </>
          ) : (
            <UnitInput label="Floor area" value={form.knownArea} onChange={(v) => state.updateForm((p) => ({ ...p, knownArea: v }))} unit={aU} error={errors.knownArea} />
          )}
          <UnitInput label="Laminate pack coverage" value={form.packCoverage} onChange={(v) => state.updateForm((p) => ({ ...p, packCoverage: v }))} unit={aU} error={errors.packCoverage} />
          <UnitInput label="Laminate reserve" value={form.laminateReservePct} onChange={(v) => state.updateForm((p) => ({ ...p, laminateReservePct: v }))} unit="%" error={errors.laminateReservePct} />
          <UnitInput label="Price per laminate pack" value={form.pricePerPack} onChange={(v) => state.updateForm((p) => ({ ...p, pricePerPack: v }))} unit="$" error={errors.pricePerPack} />

          <div className="pt-2 border-t border-[#DCE3E8]">
            <label className="flex items-center gap-2 text-[14px] font-medium text-[#101828] cursor-pointer py-1">
              <input
                type="checkbox"
                checked={form.hasAttachedPad}
                onChange={(e) => state.updateForm((p) => ({ ...p, hasAttachedPad: e.target.checked }))}
                className="w-4 h-4 accent-[#087B72]"
              />
              <span>Boards include attached underlay pad</span>
            </label>
          </div>
          {!form.hasAttachedPad && (
            <>
              <UnitInput label="Underlay roll coverage" value={form.underlayCoverage} onChange={(v) => state.updateForm((p) => ({ ...p, underlayCoverage: v }))} unit={aU} error={errors.underlayCoverage} />
              <UnitInput label="Underlay reserve" value={form.underlayReservePct} onChange={(v) => state.updateForm((p) => ({ ...p, underlayReservePct: v }))} unit="%" error={errors.underlayReservePct} />
              <UnitInput label="Price per underlay roll" value={form.pricePerRoll} onChange={(v) => state.updateForm((p) => ({ ...p, pricePerRoll: v }))} unit="$" error={errors.pricePerRoll} />
            </>
          )}
        </>
      }
    />
  );
};

// ============================================================================
// TOOL 14: Vinyl Flooring Calculator
// ============================================================================

interface VinylForm {
  roomLength: string;
  roomWidth: string;
  plankPackCoverage: string;
  plankReservePct: string;
  pricePerPack: string;
  rollWidth: string;
  runDirection: 'along-length' | 'along-width';
  sheetExtra: string;
  pricePerLinear: string;
  requireSeamFree: boolean;
}

const TOOL14_EXAMPLE: VinylForm = {
  roomLength: '5',
  roomWidth: '4',
  plankPackCoverage: '2.5',
  plankReservePct: '0',
  pricePerPack: '40',
  rollWidth: '4',
  runDirection: 'along-length',
  sheetExtra: '0',
  pricePerLinear: '55',
  requireSeamFree: true,
};

const TOOL14_EMPTY: VinylForm = {
  ...TOOL14_EXAMPLE,
  roomLength: '',
  roomWidth: '',
  plankPackCoverage: '',
  rollWidth: '',
  pricePerPack: '0',
  pricePerLinear: '0',
};

function validateVinylForm(f: VinylForm): ValidationMap {
  const err: ValidationMap = {};
  if (!parseNumberOrFraction(f.roomLength, { label: 'Length', allowFeetInches: true }).ok) err.roomLength = 'Valid length required.';
  if (!parseNumberOrFraction(f.roomWidth, { label: 'Width', allowFeetInches: true }).ok) err.roomWidth = 'Valid width required.';
  if (!parseNumberOrFraction(f.plankPackCoverage, { label: 'Plank pack coverage' }).ok) err.plankPackCoverage = 'Valid pack coverage required.';
  if (!parseNumberOrFraction(f.plankReservePct, { label: 'Plank reserve', allowZero: true, max: 100 }).ok) err.plankReservePct = 'Invalid reserve.';
  if (!parseNumberOrFraction(f.pricePerPack, { label: 'Pack price', allowZero: true }).ok) err.pricePerPack = 'Invalid price.';
  if (!parseNumberOrFraction(f.rollWidth, { label: 'Roll width' }).ok) err.rollWidth = 'Valid roll width required.';
  if (!parseNumberOrFraction(f.sheetExtra, { label: 'Sheet end trim', allowZero: true }).ok) err.sheetExtra = 'Invalid trim.';
  if (!parseNumberOrFraction(f.pricePerLinear, { label: 'Linear price', allowZero: true }).ok) err.pricePerLinear = 'Invalid linear price.';
  return err;
}

function computeVinylForm(f: VinylForm, unit: UnitSystem): VinylComparisonResult {
  const lU = unit === 'imperial' ? 'ft' : 'm';
  const aU = unit === 'imperial' ? 'sq_ft' : 'sq_m';
  return calculateVinylComparison({
    roomLengthM: fromMm(toMm(parseNumberOrFraction(f.roomLength, { allowFeetInches: true }).value!, lU), 'm'),
    roomWidthM: fromMm(toMm(parseNumberOrFraction(f.roomWidth, { allowFeetInches: true }).value!, lU), 'm'),
    plankPackCoverageSqM: toSqM(parseNumberOrFraction(f.plankPackCoverage).value!, aU),
    plankReservePct: parseNumberOrFraction(f.plankReservePct, { allowZero: true }).value!,
    pricePerPack: parseNumberOrFraction(f.pricePerPack, { allowZero: true }).value!,
    rollWidthM: fromMm(toMm(parseNumberOrFraction(f.rollWidth).value!, lU), 'm'),
    runDirection: f.runDirection,
    sheetExtraM: fromMm(toMm(parseNumberOrFraction(f.sheetExtra, { allowZero: true }).value!, lU), 'm'),
    pricePerLinearM:
      unit === 'imperial'
        ? parseNumberOrFraction(f.pricePerLinear, { allowZero: true }).value! / 0.3048
        : parseNumberOrFraction(f.pricePerLinear, { allowZero: true }).value!,
    requireSeamFree: f.requireSeamFree,
  });
}

function convertVinylForm(f: VinylForm, from: UnitSystem, to: UnitSystem): VinylForm {
  const lF = from === 'imperial' ? 'ft' : 'm';
  const lT = to === 'imperial' ? 'ft' : 'm';
  const aF = from === 'imperial' ? 'sq_ft' : 'sq_m';
  const aT = to === 'imperial' ? 'sq_ft' : 'sq_m';
  const pNum = parseNumberOrFraction(f.pricePerLinear, { allowZero: true }).value;
  let newLinPrice = f.pricePerLinear;
  if (pNum !== undefined) {
    newLinPrice = String(from === 'imperial' ? Math.round((pNum / 0.3048) * 100) / 100 : Math.round(pNum * 0.3048 * 100) / 100);
  }
  return {
    ...f,
    roomLength: convertLengthString(f.roomLength, lF, lT, 2),
    roomWidth: convertLengthString(f.roomWidth, lF, lT, 2),
    plankPackCoverage: convertAreaString(f.plankPackCoverage, aF, aT, 2),
    rollWidth: convertLengthString(f.rollWidth, lF, lT, 2),
    sheetExtra: convertLengthString(f.sheetExtra, lF, lT, 2),
    pricePerLinear: newLinPrice,
  };
}

const VinylSideBySideSvg: React.FC<{
  res: VinylComparisonResult;
  unit: UnitSystem;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ res, unit, svgRef, compact = false }) => {
  const vbW = compact ? 330 : 520;
  const vbH = compact ? 155 : 210;
  return (
    <svg ref={svgRef} viewBox={`0 0 ${vbW} ${vbH}`} className="w-full max-w-[540px] h-auto" role="img" aria-label={`Vinyl comparison: Plank ${formatCurrency(res.plankCost)} vs Sheet ${formatCurrency(res.sheetCost)}`}>
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <g transform="translate(20, 20)">
        <rect x="0" y="0" width={vbW / 2 - 30} height={vbH - 45} rx="6" fill="#FAFBFD" stroke="#DCE3E8" />
        <text x="12" y="22" fontSize="11.5" fontWeight="700" fill="#101828">LVP Plank Boxes</text>
        <text x="12" y="42" fontSize="11" fill="#475467">{res.plankPacks} packs</text>
        <text x="12" y="62" fontSize="14" fontWeight="700" fill="#087B72">{formatCurrency(res.plankCost)}</text>
        <rect x="12" y="80" width={vbW / 2 - 54} height="34" fill="#D2A26E" stroke="#7A5230" />
        <line x1="12" y1="97" x2={vbW / 2 - 42} y2="97" stroke="#7A5230" />
      </g>
      <g transform={`translate(${vbW / 2 + 10}, 20)`}>
        <rect x="0" y="0" width={vbW / 2 - 30} height={vbH - 45} rx="6" fill="#FAFBFD" stroke="#DCE3E8" />
        <text x="12" y="22" fontSize="11.5" fontWeight="700" fill="#101828">Sheet Vinyl Roll</text>
        <text x="12" y="42" fontSize="11" fill="#475467">{res.sheetAllowed ? `${res.sheetDrops} drop(s)` : 'Seam required'}</text>
        <text x="12" y="62" fontSize="14" fontWeight="700" fill="#101828">{res.sheetAllowed ? formatCurrency(res.sheetCost) : 'Blocked'}</text>
        <rect x="12" y="80" width={vbW / 2 - 54} height="34" fill={res.sheetAllowed ? '#9ED2C6' : '#FDE68A'} stroke="#475467" />
        {res.sheetSeams > 0 && <line x1={vbW / 4 - 15} y1="80" x2={vbW / 4 - 15} y2="114" stroke="#B42318" strokeDasharray="3 2" strokeWidth="1.5" />}
      </g>
    </svg>
  );
};

export const VinylCalculatorTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<VinylForm, VinylComparisonResult>({
    slug: tool.slug,
    exampleUnit: 'metric',
    exampleForm: TOOL14_EXAMPLE,
    emptyForm: TOOL14_EMPTY,
    validate: validateVinylForm,
    compute: computeVinylForm,
    convertFormUnits: convertVinylForm,
    formatAnnouncement: (res) => `Plank boxes cost ${formatCurrency(res.plankCost)}; sheet roll costs ${formatCurrency(res.sheetCost)}.`,
  });

  const { form, errors, unitSystem, result, submittedUnit } = state;
  const lU = unitSystem === 'imperial' ? 'ft' : 'm';
  const aU = unitSystem === 'imperial' ? 'sq ft' : 'm²';
  const outL = submittedUnit === 'imperial' ? 'ft' : 'm';
  const outAT = submittedUnit === 'imperial' ? 'sq_ft' : 'sq_m';
  const outAL = submittedUnit === 'imperial' ? 'sq ft' : 'm²';

  const linDisplay = submittedUnit === 'imperial' ? fromMm(result.sheetLinearM * 1000, 'ft') : result.sheetLinearM;

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Room, plank & sheet specs"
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
      diagramTitle="Plank boxes vs sheet vinyl comparison"
      diagramSvg={<VinylSideBySideSvg res={result} unit={submittedUnit} svgRef={svgRef} />}
      diagramTextEquivalent={`Plank boxes: ${result.plankPacks} packs (${formatCurrency(result.plankCost)}). Sheet vinyl: ${formatNum(linDisplay, 2)} linear ${outL} (${formatCurrency(result.sheetCost)}).`}
      kpis={[
        { label: 'Plank boxes', value: `${result.plankPacks} packs`, sublabel: formatCurrency(result.plankCost) },
        { label: 'Sheet roll length', value: result.sheetAllowed ? `${formatNum(linDisplay, 2)} ${outL}` : 'Seam blocked', sublabel: result.sheetAllowed ? formatCurrency(result.sheetCost) : 'Disable seam-free' },
        { label: 'Sheet billed area', value: result.sheetAllowed ? `${formatNum(fromSqM(result.sheetBilledAreaSqM, outAT), 2)} ${outAL}` : '—' },
        { label: 'Price difference', value: result.sheetAllowed ? formatCurrency(result.costDifference) : 'N/A', sublabel: result.cheaperFormat === 'sheet' ? 'Sheet lower' : result.cheaperFormat === 'plank' ? 'Plank lower' : 'Equal / blocked' },
      ]}
      warnings={!result.sheetAllowed ? [`Roll width cannot cover the span in one seamless drop under the selected direction. Uncheck seam-free or rotate direction, or use the Sheet Vinyl Planner.`] : []}
      assumptions={[
        `Net floor: ${formatNum(fromSqM(result.netAreaSqM, outAT), 2)} ${outAL}`,
        'Prices compare material only (excluding adhesive, underlay, and labor)',
      ]}
      breakdownTable={{
        headers: ['Format', 'Quantity', 'Purchased area', 'Unused area', 'Material bill'],
        rows: [
          ['Vinyl planks (boxed)', `${result.plankPacks} packs`, `${formatNum(fromSqM(result.plankPurchasedSqM, outAT), 2)} ${outAL}`, `${formatNum(fromSqM(result.plankUnusedSqM, outAT), 2)} ${outAL}`, formatCurrency(result.plankCost)],
          ['Sheet vinyl (roll)', result.sheetAllowed ? `${result.sheetDrops} drops (${formatNum(linDisplay, 2)} ${outL})` : 'Blocked by seam-free', `${formatNum(fromSqM(result.sheetBilledAreaSqM, outAT), 2)} ${outAL}`, `${formatNum(fromSqM(result.sheetUnusedSqM, outAT), 2)} ${outAL}`, result.sheetAllowed ? formatCurrency(result.sheetCost) : '—'],
        ],
      }}
      pdfInputs={[
        { label: 'Room', value: `${form.roomLength} × ${form.roomWidth} ${lU}` },
        { label: 'Plank pack', value: `${form.plankPackCoverage} ${aU} ($${form.pricePerPack})` },
        { label: 'Sheet roll', value: `${form.rollWidth} ${lU} wide ($${form.pricePerLinear}/${lU})` },
      ]}
      workedExampleDiagram={<VinylSideBySideSvg res={computeVinylForm(TOOL14_EXAMPLE, 'metric')} unit="metric" compact />}
      formContent={
        <>
          <UnitInput label="Room length" value={form.roomLength} onChange={(v) => state.updateForm((p) => ({ ...p, roomLength: v }))} unit={lU} error={errors.roomLength} />
          <UnitInput label="Room width" value={form.roomWidth} onChange={(v) => state.updateForm((p) => ({ ...p, roomWidth: v }))} unit={lU} error={errors.roomWidth} />
          <UnitInput label="Plank pack coverage" value={form.plankPackCoverage} onChange={(v) => state.updateForm((p) => ({ ...p, plankPackCoverage: v }))} unit={aU} error={errors.plankPackCoverage} />
          <UnitInput label="Plank reserve" value={form.plankReservePct} onChange={(v) => state.updateForm((p) => ({ ...p, plankReservePct: v }))} unit="%" error={errors.plankReservePct} />
          <UnitInput label="Price per plank pack" value={form.pricePerPack} onChange={(v) => state.updateForm((p) => ({ ...p, pricePerPack: v }))} unit="$" error={errors.pricePerPack} />
          <UnitInput label="Sheet roll width" value={form.rollWidth} onChange={(v) => state.updateForm((p) => ({ ...p, rollWidth: v }))} unit={lU} error={errors.rollWidth} />
          <SegmentedField
            label="Sheet run"
            value={form.runDirection}
            onChange={(v) => state.updateForm((p) => ({ ...p, runDirection: v }))}
            options={[
              { value: 'along-length', label: 'Along length' },
              { value: 'along-width', label: 'Along width' },
            ]}
          />
          <UnitInput label="Sheet trim extra" value={form.sheetExtra} onChange={(v) => state.updateForm((p) => ({ ...p, sheetExtra: v }))} unit={lU} error={errors.sheetExtra} />
          <UnitInput label={`Sheet price per ${lU}`} value={form.pricePerLinear} onChange={(v) => state.updateForm((p) => ({ ...p, pricePerLinear: v }))} unit="$" error={errors.pricePerLinear} />
          <label className="flex items-center gap-2 text-[13px] text-[#344054] cursor-pointer pt-1">
            <input type="checkbox" checked={form.requireSeamFree} onChange={(e) => state.updateForm((p) => ({ ...p, requireSeamFree: e.target.checked }))} className="w-4 h-4 accent-[#087B72]" />
            <span>Require single-piece seam-free sheet</span>
          </label>
        </>
      }
    />
  );
};

// ============================================================================
// TOOL 15: Hardwood Flooring Calculator
// ============================================================================

interface HardwoodForm {
  widthAcross: string;
  runAlong: string;
  gap: string;
  w1: string;
  w2: string;
  w3: string;
  useW3: boolean;
  cov1: string;
  cov2: string;
  cov3: string;
  extra1: string;
  extra2: string;
  extra3: string;
  price1: string;
  price2: string;
  price3: string;
}

const TOOL15_EXAMPLE: HardwoodForm = {
  widthAcross: '10',
  runAlong: '12',
  gap: '0',
  w1: '3',
  w2: '4',
  w3: '5',
  useW3: true,
  cov1: '20',
  cov2: '20',
  cov3: '20',
  extra1: '0',
  extra2: '0',
  extra3: '0',
  price1: '100',
  price2: '100',
  price3: '100',
};

const TOOL15_EMPTY: HardwoodForm = {
  ...TOOL15_EXAMPLE,
  widthAcross: '',
  runAlong: '',
  w1: '',
  w2: '',
  w3: '',
  price1: '0',
  price2: '0',
  price3: '0',
};

function validateHardwoodForm(f: HardwoodForm, unit: UnitSystem): ValidationMap {
  const err: ValidationMap = {};
  const rU = unit === 'imperial' ? 'ft' : 'm';
  const bU = unit === 'imperial' ? 'in' : 'mm';
  const wA = parseNumberOrFraction(f.widthAcross, { label: 'Width across', allowFeetInches: true });
  const rA = parseNumberOrFraction(f.runAlong, { label: 'Run along', allowFeetInches: true });
  const g = parseNumberOrFraction(f.gap, { label: 'Expansion gap', allowZero: true });
  if (!wA.ok) err.widthAcross = wA.error;
  if (!rA.ok) err.runAlong = rA.error;
  if (!g.ok) err.gap = g.error;
  if (wA.ok && g.ok && toMm(wA.value!, rU) <= 2 * toMm(g.value!, bU)) err.gap = 'Gap exceeds room width.';
  if (!parseNumberOrFraction(f.w1, { label: 'Width 1' }).ok) err.w1 = 'Width 1 required.';
  if (!parseNumberOrFraction(f.w2, { label: 'Width 2' }).ok) err.w2 = 'Width 2 required.';
  if (f.useW3 && !parseNumberOrFraction(f.w3, { label: 'Width 3' }).ok) err.w3 = 'Width 3 required.';
  if (!parseNumberOrFraction(f.cov1, { label: 'Bundle 1 coverage' }).ok) err.cov1 = 'Valid coverage required.';
  if (!parseNumberOrFraction(f.cov2, { label: 'Bundle 2 coverage' }).ok) err.cov2 = 'Valid coverage required.';
  if (f.useW3 && !parseNumberOrFraction(f.cov3, { label: 'Bundle 3 coverage' }).ok) err.cov3 = 'Valid coverage required.';
  return err;
}

function computeHardwoodForm(f: HardwoodForm, unit: UnitSystem): HardwoodCalcResult {
  const rU = unit === 'imperial' ? 'ft' : 'm';
  const bU = unit === 'imperial' ? 'in' : 'mm';
  const aU = unit === 'imperial' ? 'sq_ft' : 'sq_m';
  const gapMm = toMm(parseNumberOrFraction(f.gap, { allowZero: true }).value!, bU);
  const wAcrossMm = toMm(parseNumberOrFraction(f.widthAcross, { allowFeetInches: true }).value!, rU) - 2 * gapMm;
  const rAlongMm = toMm(parseNumberOrFraction(f.runAlong, { allowFeetInches: true }).value!, rU) - 2 * gapMm;

  const bands = [
    {
      label: `${f.w1} ${bU}`,
      faceWidthMm: toMm(parseNumberOrFraction(f.w1).value!, bU),
      bundleCoverageSqM: toSqM(parseNumberOrFraction(f.cov1).value!, aU),
      extraPct: parseNumberOrFraction(f.extra1, { allowZero: true }).value ?? 0,
      pricePerBundle: parseNumberOrFraction(f.price1, { allowZero: true }).value ?? 0,
    },
    {
      label: `${f.w2} ${bU}`,
      faceWidthMm: toMm(parseNumberOrFraction(f.w2).value!, bU),
      bundleCoverageSqM: toSqM(parseNumberOrFraction(f.cov2).value!, aU),
      extraPct: parseNumberOrFraction(f.extra2, { allowZero: true }).value ?? 0,
      pricePerBundle: parseNumberOrFraction(f.price2, { allowZero: true }).value ?? 0,
    },
  ];
  if (f.useW3) {
    bands.push({
      label: `${f.w3} ${bU}`,
      faceWidthMm: toMm(parseNumberOrFraction(f.w3).value!, bU),
      bundleCoverageSqM: toSqM(parseNumberOrFraction(f.cov3).value!, aU),
      extraPct: parseNumberOrFraction(f.extra3, { allowZero: true }).value ?? 0,
      pricePerBundle: parseNumberOrFraction(f.price3, { allowZero: true }).value ?? 0,
    });
  }
  return calculateHardwoodMixedWidths({
    usableWidthAcrossMm: wAcrossMm,
    usableRunAlongMm: rAlongMm,
    bands,
  });
}

function convertHardwoodForm(f: HardwoodForm, from: UnitSystem, to: UnitSystem): HardwoodForm {
  const rF = from === 'imperial' ? 'ft' : 'm';
  const rT = to === 'imperial' ? 'ft' : 'm';
  const bF = from === 'imperial' ? 'in' : 'mm';
  const bT = to === 'imperial' ? 'in' : 'mm';
  const aF = from === 'imperial' ? 'sq_ft' : 'sq_m';
  const aT = to === 'imperial' ? 'sq_ft' : 'sq_m';
  return {
    ...f,
    widthAcross: convertLengthString(f.widthAcross, rF, rT, 2),
    runAlong: convertLengthString(f.runAlong, rF, rT, 2),
    gap: convertLengthString(f.gap, bF, bT, 1),
    w1: convertLengthString(f.w1, bF, bT, 1),
    w2: convertLengthString(f.w2, bF, bT, 1),
    w3: convertLengthString(f.w3, bF, bT, 1),
    cov1: convertAreaString(f.cov1, aF, aT, 2),
    cov2: convertAreaString(f.cov2, aF, aT, 2),
    cov3: convertAreaString(f.cov3, aF, aT, 2),
  };
}

const HardwoodCoursesSvg: React.FC<{
  res: HardwoodCalcResult;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ res, svgRef, compact = false }) => {
  const vbW = compact ? 330 : 520;
  const vbH = compact ? 165 : 220;
  const courses = res.courseSequence.slice(0, 36);
  const totalWidth = Math.max(1, courses.reduce((s, c) => s + c.faceWidthMm, 0));
  const tones = ['#B87C4C', '#D2A26E', '#E3C39D'];
  let y = 24;
  const drawH = vbH - 40;
  const drawW = vbW - 48;

  return (
    <svg ref={svgRef} viewBox={`0 0 ${vbW} ${vbH}`} className="w-full max-w-[540px] h-auto" role="img" aria-label={`Hardwood repeating courses (${res.totalRows} rows total)`}>
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <text x="24" y="16" fontSize="11" fontWeight="600" fill="#101828">Repeating face-width courses ({res.totalRows} total rows)</text>
      {courses.map((c, idx) => {
        const h = Math.max(1.5, (c.faceWidthMm / totalWidth) * drawH);
        const cy = y;
        y += h;
        return (
          <rect
            key={c.row}
            x="24"
            y={cy}
            width={drawW}
            height={h}
            fill={c.ripped ? '#FDE68A' : tones[idx % 3]}
            stroke="#7A5230"
            strokeWidth="0.6"
          />
        );
      })}
    </svg>
  );
};

export const HardwoodCalculatorTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<HardwoodForm, HardwoodCalcResult>({
    slug: tool.slug,
    exampleUnit: 'imperial',
    exampleForm: TOOL15_EXAMPLE,
    emptyForm: TOOL15_EMPTY,
    validate: validateHardwoodForm,
    compute: computeHardwoodForm,
    convertFormUnits: convertHardwoodForm,
    formatAnnouncement: (res) => `${res.totalRows} courses, ${res.totalBundles} total bundles.`,
  });

  const { form, errors, unitSystem, result, submittedUnit } = state;
  const rU = unitSystem === 'imperial' ? 'ft' : 'm';
  const bU = unitSystem === 'imperial' ? 'in' : 'mm';
  const aU = unitSystem === 'imperial' ? 'sq ft' : 'm²';
  const outLU = submittedUnit === 'imperial' ? 'ft' : 'm';
  const outAT = submittedUnit === 'imperial' ? 'sq_ft' : 'sq_m';
  const outAL = submittedUnit === 'imperial' ? 'sq ft' : 'm²';

  const totalLinDisplay = submittedUnit === 'imperial' ? fromMm(result.totalLinearM * 1000, 'ft') : result.totalLinearM;

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Room & board face widths"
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
      diagramTitle="Mixed-width course layout"
      diagramSvg={<HardwoodCoursesSvg res={result} svgRef={svgRef} />}
      diagramTextEquivalent={`${result.totalRows} hardwood courses totaling ${formatNum(totalLinDisplay, 1)} linear ${outLU} and ${result.totalBundles} bundles.`}
      kpis={[
        { label: 'Total courses', value: `${result.totalRows} rows`, sublabel: `${result.fullCycles} full cycles` },
        { label: 'Total linear run', value: `${formatNum(totalLinDisplay, 1)} ${outLU}` },
        { label: 'Purchased face area', value: `${formatNum(fromSqM(result.totalPurchasedAreaSqM, outAT), 1)} ${outAL}` },
        { label: 'Total bundles', value: `${result.totalBundles} bundles`, sublabel: formatCurrency(result.totalCost) },
      ]}
      assumptions={[
        'Exposed face width used (excluding tongue)',
        'Final ripped course bills full board face width',
        'Random-length end trim requires separate extra % per width',
      ]}
      breakdownTable={{
        headers: ['Face width', 'Rows', 'Linear run', 'Net face area', 'Bundles', 'Cost'],
        rows: result.byWidth.map((w) => [
          `${w.label}${w.rippedLastRow ? ' (incl. rip)' : ''}`,
          String(w.rows),
          `${formatNum(submittedUnit === 'imperial' ? fromMm(w.linearM * 1000, 'ft') : w.linearM, 1)} ${outLU}`,
          `${formatNum(fromSqM(w.netFaceAreaSqM, outAT), 2)} ${outAL}`,
          String(w.bundles),
          formatCurrency(w.cost),
        ]),
      }}
      pdfInputs={[
        { label: 'Room (across × run)', value: `${form.widthAcross} × ${form.runAlong} ${rU}` },
        { label: 'Width sequence', value: [form.w1, form.w2, form.useW3 ? form.w3 : null].filter(Boolean).join(', ') + ` ${bU}` },
      ]}
      workedExampleDiagram={<HardwoodCoursesSvg res={computeHardwoodForm(TOOL15_EXAMPLE, 'imperial')} compact />}
      formContent={
        <>
          <UnitInput label="Width across boards" value={form.widthAcross} onChange={(v) => state.updateForm((p) => ({ ...p, widthAcross: v }))} unit={rU} error={errors.widthAcross} />
          <UnitInput label="Run along boards" value={form.runAlong} onChange={(v) => state.updateForm((p) => ({ ...p, runAlong: v }))} unit={rU} error={errors.runAlong} />
          <UnitInput label="Expansion gap" value={form.gap} onChange={(v) => state.updateForm((p) => ({ ...p, gap: v }))} unit={bU} error={errors.gap} />

          <div className="pt-2 border-t border-[#DCE3E8] space-y-2.5">
            <div className="text-[13px] font-semibold text-[#101828]">Repeating width sequence</div>
            <UnitInput label="Width 1" value={form.w1} onChange={(v) => state.updateForm((p) => ({ ...p, w1: v }))} unit={bU} error={errors.w1} />
            <UnitInput label="Width 1 bundle cov." value={form.cov1} onChange={(v) => state.updateForm((p) => ({ ...p, cov1: v }))} unit={aU} error={errors.cov1} />
            <UnitInput label="Width 2" value={form.w2} onChange={(v) => state.updateForm((p) => ({ ...p, w2: v }))} unit={bU} error={errors.w2} />
            <UnitInput label="Width 2 bundle cov." value={form.cov2} onChange={(v) => state.updateForm((p) => ({ ...p, cov2: v }))} unit={aU} error={errors.cov2} />

            <label className="flex items-center gap-2 text-[13px] text-[#344054] cursor-pointer">
              <input type="checkbox" checked={form.useW3} onChange={(e) => state.updateForm((p) => ({ ...p, useW3: e.target.checked }))} className="w-4 h-4 accent-[#087B72]" />
              <span>Include 3rd board width in repeat</span>
            </label>
            {form.useW3 && (
              <>
                <UnitInput label="Width 3" value={form.w3} onChange={(v) => state.updateForm((p) => ({ ...p, w3: v }))} unit={bU} error={errors.w3} />
                <UnitInput label="Width 3 bundle cov." value={form.cov3} onChange={(v) => state.updateForm((p) => ({ ...p, cov3: v }))} unit={aU} error={errors.cov3} />
              </>
            )}
          </div>
          <details className="border border-[#DCE3E8] rounded-[8px] p-3 bg-[#FAFBFD]">
            <summary className="text-[13px] font-semibold text-[#344054] cursor-pointer">Per-width extra % & bundle prices</summary>
            <div className="mt-2.5 space-y-2">
              <UnitInput label="Width 1 extra %" value={form.extra1} onChange={(v) => state.updateForm((p) => ({ ...p, extra1: v }))} unit="%" />
              <UnitInput label="Width 1 price" value={form.price1} onChange={(v) => state.updateForm((p) => ({ ...p, price1: v }))} unit="$" />
              <UnitInput label="Width 2 extra %" value={form.extra2} onChange={(v) => state.updateForm((p) => ({ ...p, extra2: v }))} unit="%" />
              <UnitInput label="Width 2 price" value={form.price2} onChange={(v) => state.updateForm((p) => ({ ...p, price2: v }))} unit="$" />
              {form.useW3 && (
                <>
                  <UnitInput label="Width 3 extra %" value={form.extra3} onChange={(v) => state.updateForm((p) => ({ ...p, extra3: v }))} unit="%" />
                  <UnitInput label="Width 3 price" value={form.price3} onChange={(v) => state.updateForm((p) => ({ ...p, price3: v }))} unit="$" />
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
// TOOL 16: Flooring Cost Calculator
// ============================================================================

interface CostForm {
  netArea: string;
  purchasedQtyA: string;
  matRateA: string;
  laborRateA: string;
  removalA: string;
  prepA: string;
  deliveryA: string;
  fixedA: string;
  discountA: string;
  taxPctA: string;
  taxBasisA: 'materials-only' | 'all-taxable';
  compareB: boolean;
  purchasedQtyB: string;
  matRateB: string;
  laborRateB: string;
  removalB: string;
  prepB: string;
  deliveryB: string;
}

const TOOL16_EXAMPLE: CostForm = {
  netArea: '200',
  purchasedQtyA: '220',
  matRateA: '3',
  laborRateA: '2',
  removalA: '100',
  prepA: '0',
  deliveryA: '40',
  fixedA: '0',
  discountA: '0',
  taxPctA: '0',
  taxBasisA: 'materials-only',
  compareB: false,
  purchasedQtyB: '220',
  matRateB: '3.5',
  laborRateB: '1.8',
  removalB: '120',
  prepB: '50',
  deliveryB: '0',
};

const TOOL16_EMPTY: CostForm = {
  ...TOOL16_EXAMPLE,
  netArea: '',
  purchasedQtyA: '',
  matRateA: '0',
  laborRateA: '0',
  removalA: '0',
  deliveryA: '0',
};

function validateCostForm(f: CostForm): ValidationMap {
  const err: ValidationMap = {};
  if (!parseNumberOrFraction(f.netArea, { label: 'Net installed area' }).ok) err.netArea = 'Net installed area must exceed 0.';
  if (!parseNumberOrFraction(f.purchasedQtyA, { label: 'Purchased qty', allowZero: true }).ok) err.purchasedQtyA = 'Invalid quantity.';
  if (!parseNumberOrFraction(f.matRateA, { label: 'Material price', allowZero: true }).ok) err.matRateA = 'Invalid price.';
  if (!parseNumberOrFraction(f.laborRateA, { label: 'Labor rate', allowZero: true }).ok) err.laborRateA = 'Invalid rate.';
  if (!parseNumberOrFraction(f.removalA, { label: 'Removal', allowZero: true }).ok) err.removalA = 'Invalid removal fee.';
  if (!parseNumberOrFraction(f.deliveryA, { label: 'Delivery', allowZero: true }).ok) err.deliveryA = 'Invalid delivery fee.';
  return err;
}

function computeCostForm(f: CostForm): FlooringCostResult {
  const n = (s: string) => parseNumberOrFraction(s, { allowZero: true }).value ?? 0;
  return calculateFlooringCost({
    netInstalledArea: parseNumberOrFraction(f.netArea).value!,
    quoteA: {
      label: 'Quote A',
      purchasedQtyArea: n(f.purchasedQtyA),
      materialRatePerArea: n(f.matRateA),
      laborRatePerArea: n(f.laborRateA),
      removalCost: n(f.removalA),
      prepCost: n(f.prepA),
      deliveryCost: n(f.deliveryA),
      fixedFees: n(f.fixedA),
      discount: n(f.discountA),
      taxPct: n(f.taxPctA),
      taxBasis: f.taxBasisA,
    },
    compareQuoteB: f.compareB,
    quoteB: {
      label: 'Quote B',
      purchasedQtyArea: n(f.purchasedQtyB),
      materialRatePerArea: n(f.matRateB),
      laborRatePerArea: n(f.laborRateB),
      removalCost: n(f.removalB),
      prepCost: n(f.prepB),
      deliveryCost: n(f.deliveryB),
      fixedFees: 0,
      discount: 0,
      taxPct: n(f.taxPctA),
      taxBasis: f.taxBasisA,
    },
  });
}

function convertCostForm(f: CostForm, from: UnitSystem, to: UnitSystem): CostForm {
  const aF = from === 'imperial' ? 'sq_ft' : 'sq_m';
  const aT = to === 'imperial' ? 'sq_ft' : 'sq_m';
  const factor = from === 'imperial' ? 1 / 0.09290304 : 0.09290304;
  const scaleRate = (s: string) => {
    const v = parseNumberOrFraction(s, { allowZero: true }).value;
    return v === undefined ? s : String(Math.round(v * factor * 100) / 100);
  };
  return {
    ...f,
    netArea: convertAreaString(f.netArea, aF, aT, 2),
    purchasedQtyA: convertAreaString(f.purchasedQtyA, aF, aT, 2),
    purchasedQtyB: convertAreaString(f.purchasedQtyB, aF, aT, 2),
    matRateA: scaleRate(f.matRateA),
    laborRateA: scaleRate(f.laborRateA),
    matRateB: scaleRate(f.matRateB),
    laborRateB: scaleRate(f.laborRateB),
  };
}

const StackedBudgetChartSvg: React.FC<{
  res: FlooringCostResult;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ res, svgRef, compact = false }) => {
  const quotes = res.quoteB ? [res.quoteA, res.quoteB] : [res.quoteA];
  const maxTotal = Math.max(1, ...quotes.map((q) => q.totalCost));
  const vbW = compact ? 330 : 520;
  const vbH = compact ? 155 : 210;
  const barW = vbW - 140;

  return (
    <svg ref={svgRef} viewBox={`0 0 ${vbW} ${vbH}`} className="w-full max-w-[540px] h-auto" role="img" aria-label={`Stacked flooring budget chart totaling ${formatCurrency(res.quoteA.totalCost)}`}>
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <text x="20" y="24" fontSize="12" fontWeight="600" fill="#101828">Stacked project cost breakdown</text>
      {quotes.map((q, idx) => {
        const y = 46 + idx * 62;
        const mW = (q.materialCost / maxTotal) * barW;
        const lW = (q.laborCost / maxTotal) * barW;
        const aW = ((q.additionsCost + q.taxAmount) / maxTotal) * barW;
        return (
          <g key={q.label}>
            <text x="20" y={y + 18} fontSize="11.5" fontWeight="600" fill="#101828">{q.label}</text>
            <rect x="85" y={y} width={Math.max(0, mW)} height="26" fill="#087B72" />
            <rect x={85 + mW} y={y} width={Math.max(0, lW)} height="26" fill="#D2A26E" />
            <rect x={85 + mW + lW} y={y} width={Math.max(0, aW)} height="26" fill="#64748B" />
            <text x={85 + mW + lW + aW + 8} y={y + 18} fontSize="12" fontWeight="700" fill="#101828">
              {formatCurrency(q.totalCost)}
            </text>
          </g>
        );
      })}
      <g transform={`translate(20, ${vbH - 26})`} fontSize="10.5" fill="#475467">
        <rect x="0" y="-9" width="10" height="10" fill="#087B72" />
        <text x="14" y="0">Materials</text>
        <rect x="82" y="-9" width="10" height="10" fill="#D2A26E" />
        <text x="96" y="0">Labor</text>
        <rect x="144" y="-9" width="10" height="10" fill="#64748B" />
        <text x="158" y="0">Removal / prep / delivery / tax</text>
      </g>
    </svg>
  );
};

export const FlooringCostTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<CostForm, FlooringCostResult>({
    slug: tool.slug,
    exampleUnit: 'imperial',
    exampleForm: TOOL16_EXAMPLE,
    emptyForm: TOOL16_EMPTY,
    validate: validateCostForm,
    compute: (f) => computeCostForm(f),
    convertFormUnits: convertCostForm,
    formatAnnouncement: (res) => `Quote A total ${formatCurrency(res.quoteA.totalCost)}, ${formatCurrency(res.quoteA.costPerNetArea)} per installed unit.`,
  });

  const { form, errors, unitSystem, result, submittedUnit } = state;
  const aU = unitSystem === 'imperial' ? 'sq ft' : 'm²';
  const outAL = submittedUnit === 'imperial' ? 'sq ft' : 'm²';
  const qA = result.quoteA;
  const qB = result.quoteB;

  const rows: string[][] = [
    ['Purchased materials', formatCurrency(qA.materialCost), ...(qB ? [formatCurrency(qB.materialCost)] : [])],
    ['Installation labor (net area)', formatCurrency(qA.laborCost), ...(qB ? [formatCurrency(qB.laborCost)] : [])],
    ['Removal, prep, delivery & fees', formatCurrency(qA.additionsCost), ...(qB ? [formatCurrency(qB.additionsCost)] : [])],
    ['Discounts', `-${formatCurrency(qA.discount)}`, ...(qB ? [`-${formatCurrency(qB.discount)}`] : [])],
    ['Tax', formatCurrency(qA.taxAmount), ...(qB ? [formatCurrency(qB.taxAmount)] : [])],
    ['Total project bill', formatCurrency(qA.totalCost), ...(qB ? [formatCurrency(qB.totalCost)] : [])],
    [`Cost per net ${outAL}`, formatCurrency(qA.costPerNetArea), ...(qB ? [formatCurrency(qB.costPerNetArea)] : [])],
  ];

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Materials, labor & additions"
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
      diagramTitle="Budget breakdown chart"
      diagramSvg={<StackedBudgetChartSvg res={result} svgRef={svgRef} />}
      diagramTextEquivalent={`Quote A total ${formatCurrency(qA.totalCost)} (${formatCurrency(qA.materialCost)} materials, ${formatCurrency(qA.laborCost)} labor, ${formatCurrency(qA.additionsCost)} additions).`}
      kpis={[
        { label: 'Material subtotal', value: formatCurrency(qA.materialCost) },
        { label: 'Labor + additions', value: formatCurrency(qA.laborCost + qA.additionsCost) },
        { label: 'Quote A total', value: formatCurrency(qA.totalCost), sublabel: qB ? `Quote B: ${formatCurrency(qB.totalCost)}` : undefined },
        { label: `Cost per ${outAL}`, value: formatCurrency(qA.costPerNetArea) },
      ]}
      assumptions={[
        'Material charged on purchased quantity; labor charged on net installed area',
        `Tax basis: ${form.taxBasisA === 'materials-only' ? 'Materials only' : 'All taxable items'}`,
        'Enter local editable rates—no automatic regional price assumptions',
      ]}
      breakdownTable={{ headers: qB ? ['Cost category', 'Quote A', 'Quote B'] : ['Cost category', 'Quote A'], rows }}
      pdfInputs={[
        { label: 'Net installed area', value: `${form.netArea} ${aU}` },
        { label: 'Purchased material', value: `${form.purchasedQtyA} ${aU} × $${form.matRateA}` },
        { label: 'Labor rate', value: `$${form.laborRateA}/${aU}` },
      ]}
      workedExampleDiagram={<StackedBudgetChartSvg res={computeCostForm(TOOL16_EXAMPLE)} compact />}
      formContent={
        <>
          <UnitInput label="Net installed area" value={form.netArea} onChange={(v) => state.updateForm((p) => ({ ...p, netArea: v }))} unit={aU} error={errors.netArea} />
          <UnitInput label="Purchased material qty" value={form.purchasedQtyA} onChange={(v) => state.updateForm((p) => ({ ...p, purchasedQtyA: v }))} unit={aU} error={errors.purchasedQtyA} />
          <UnitInput label={`Material price per ${aU}`} value={form.matRateA} onChange={(v) => state.updateForm((p) => ({ ...p, matRateA: v }))} unit="$" error={errors.matRateA} />
          <UnitInput label={`Labor rate per ${aU}`} value={form.laborRateA} onChange={(v) => state.updateForm((p) => ({ ...p, laborRateA: v }))} unit="$" error={errors.laborRateA} />
          <UnitInput label="Old floor removal" value={form.removalA} onChange={(v) => state.updateForm((p) => ({ ...p, removalA: v }))} unit="$" error={errors.removalA} />
          <UnitInput label="Subfloor prep" value={form.prepA} onChange={(v) => state.updateForm((p) => ({ ...p, prepA: v }))} unit="$" />
          <UnitInput label="Delivery fee" value={form.deliveryA} onChange={(v) => state.updateForm((p) => ({ ...p, deliveryA: v }))} unit="$" error={errors.deliveryA} />

          <details className="border border-[#DCE3E8] rounded-[8px] p-3 bg-[#FAFBFD]">
            <summary className="text-[13px] font-semibold text-[#344054] cursor-pointer">Discounts, tax & Quote B comparison</summary>
            <div className="mt-2.5 space-y-2.5">
              <UnitInput label="Fixed fees" value={form.fixedA} onChange={(v) => state.updateForm((p) => ({ ...p, fixedA: v }))} unit="$" />
              <UnitInput label="Discount" value={form.discountA} onChange={(v) => state.updateForm((p) => ({ ...p, discountA: v }))} unit="$" />
              <UnitInput label="Tax rate" value={form.taxPctA} onChange={(v) => state.updateForm((p) => ({ ...p, taxPctA: v }))} unit="%" />
              <SelectField
                label="Tax basis"
                value={form.taxBasisA}
                onChange={(v) => state.updateForm((p) => ({ ...p, taxBasisA: v as 'materials-only' | 'all-taxable' }))}
                options={[
                  { value: 'materials-only', label: 'Materials only' },
                  { value: 'all-taxable', label: 'Materials + labor + fees' },
                ]}
              />
              <label className="flex items-center gap-2 text-[13px] text-[#344054] cursor-pointer pt-1">
                <input type="checkbox" checked={form.compareB} onChange={(e) => state.updateForm((p) => ({ ...p, compareB: e.target.checked }))} className="w-4 h-4 accent-[#087B72]" />
                <span>Compare against Quote B</span>
              </label>
              {form.compareB && (
                <>
                  <UnitInput label="Quote B qty" value={form.purchasedQtyB} onChange={(v) => state.updateForm((p) => ({ ...p, purchasedQtyB: v }))} unit={aU} />
                  <UnitInput label="Quote B material $/unit" value={form.matRateB} onChange={(v) => state.updateForm((p) => ({ ...p, matRateB: v }))} unit="$" />
                  <UnitInput label="Quote B labor $/unit" value={form.laborRateB} onChange={(v) => state.updateForm((p) => ({ ...p, laborRateB: v }))} unit="$" />
                  <UnitInput label="Quote B removal" value={form.removalB} onChange={(v) => state.updateForm((p) => ({ ...p, removalB: v }))} unit="$" />
                  <UnitInput label="Quote B prep" value={form.prepB} onChange={(v) => state.updateForm((p) => ({ ...p, prepB: v }))} unit="$" />
                  <UnitInput label="Quote B delivery" value={form.deliveryB} onChange={(v) => state.updateForm((p) => ({ ...p, deliveryB: v }))} unit="$" />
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
// TOOL 24: Multi-Room Flooring Planner
// ============================================================================

interface MultiRoomRowForm {
  id: string;
  name: string;
  area: string;
  exclusion: string;
  reservePct: string;
  sku: string;
  batch: string;
  boxCoverage: string;
  pricePerBox: string;
}

interface MultiRoomForm {
  poolingEnabled: boolean;
  rooms: MultiRoomRowForm[];
}

const TOOL24_EXAMPLE: MultiRoomForm = {
  poolingEnabled: true,
  rooms: [
    { id: 'r1', name: 'Study', area: '81', exclusion: '0', reservePct: '0', sku: 'OAK-01', batch: 'Lot A', boxCoverage: '20', pricePerBox: '50' },
    { id: 'r2', name: 'Hallway', area: '79', exclusion: '0', reservePct: '0', sku: 'OAK-01', batch: 'Lot A', boxCoverage: '20', pricePerBox: '50' },
  ],
};

const TOOL24_EMPTY: MultiRoomForm = {
  poolingEnabled: true,
  rooms: [{ id: 'r1', name: 'Room 1', area: '', exclusion: '0', reservePct: '10', sku: 'SKU-1', batch: 'Lot 1', boxCoverage: '', pricePerBox: '0' }],
};

function validateMultiRoomForm(f: MultiRoomForm): ValidationMap {
  const err: ValidationMap = {};
  if (f.rooms.length === 0) err.rooms = 'Add at least one room.';
  const skuCov = new Map<string, number>();
  f.rooms.forEach((r, i) => {
    const a = parseNumberOrFraction(r.area, { label: `Room ${i + 1} area` });
    const c = parseNumberOrFraction(r.boxCoverage, { label: `Room ${i + 1} box coverage` });
    if (!a.ok) err[`area_${i}`] = a.error;
    if (!c.ok) err[`cov_${i}`] = c.error;
    if (c.ok) {
      const k = r.sku.trim().toUpperCase();
      const prev = skuCov.get(k);
      if (prev !== undefined && Math.abs(prev - c.value!) > 1e-4) {
        err[`cov_${i}`] = `Coverage for SKU "${r.sku}" conflicts with another room.`;
      } else {
        skuCov.set(k, c.value!);
      }
    }
  });
  return err;
}

function computeMultiRoomForm(f: MultiRoomForm, unit: UnitSystem): MultiRoomResult {
  const aT = unit === 'imperial' ? 'sq_ft' : 'sq_m';
  return calculateMultiRoom({
    poolingEnabled: f.poolingEnabled,
    rooms: f.rooms.map((r) => ({
      id: r.id,
      name: r.name || 'Room',
      netAreaSqM: toSqM(parseNumberOrFraction(r.area).value!, aT),
      exclusionSqM: toSqM(parseNumberOrFraction(r.exclusion, { allowZero: true }).value ?? 0, aT),
      reservePct: parseNumberOrFraction(r.reservePct, { allowZero: true }).value ?? 0,
      sku: r.sku || 'SKU',
      batch: r.batch || 'Default',
      boxCoverageSqM: toSqM(parseNumberOrFraction(r.boxCoverage).value!, aT),
      pricePerBox: parseNumberOrFraction(r.pricePerBox, { allowZero: true }).value ?? 0,
    })),
  });
}

function convertMultiRoomForm(f: MultiRoomForm, from: UnitSystem, to: UnitSystem): MultiRoomForm {
  const aF = from === 'imperial' ? 'sq_ft' : 'sq_m';
  const aT = to === 'imperial' ? 'sq_ft' : 'sq_m';
  return {
    ...f,
    rooms: f.rooms.map((r) => ({
      ...r,
      area: convertAreaString(r.area, aF, aT, 2),
      exclusion: convertAreaString(r.exclusion, aF, aT, 2),
      boxCoverage: convertAreaString(r.boxCoverage, aF, aT, 2),
    })),
  };
}

const MultiRoomSvg: React.FC<{
  res: MultiRoomResult;
  unit: UnitSystem;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  compact?: boolean;
}> = ({ res, unit, svgRef, compact = false }) => {
  const aT = unit === 'imperial' ? 'sq_ft' : 'sq_m';
  const aL = unit === 'imperial' ? 'sq ft' : 'm²';
  const vbW = compact ? 330 : 520;
  const vbH = compact ? 160 : Math.max(180, 50 + res.groups.length * 56);

  return (
    <svg ref={svgRef} viewBox={`0 0 ${vbW} ${vbH}`} className="w-full max-w-[540px] h-auto" role="img" aria-label={`Multi-room order: ${res.activeTotalBoxes} boxes (${res.boxesSaved} saved by pooling)`}>
      <rect width={vbW} height={vbH} fill="#FFFFFF" />
      <text x="20" y="24" fontSize="12" fontWeight="600" fill="#101828">
        SKU & batch box grouping ({res.boxesSaved} box{res.boxesSaved === 1 ? '' : 'es'} saved)
      </text>
      {res.groups.map((g, idx) => {
        const y = 42 + idx * 54;
        return (
          <g key={g.groupKey} transform={`translate(20, ${y})`}>
            <rect x="0" y="0" width={vbW - 40} height="44" rx="6" fill="#F8FAFC" stroke="#DCE3E8" />
            <text x="12" y="18" fontSize="11.5" fontWeight="600" fill="#101828">
              {g.sku} · {g.batch} ({g.roomNames.join(' + ')})
            </text>
            <text x="12" y="34" fontSize="10.5" fill="#475467">
              {formatNum(fromSqM(g.totalTargetAreaSqM, aT), 1)} {aL} target · Separate: {g.separateBoxes} → Active: {g.activeBoxes} boxes ({formatCurrency(g.activeCost)})
            </text>
          </g>
        );
      })}
    </svg>
  );
};

export const MultiRoomPlannerTool: React.FC<CommonToolProps> = ({ tool, onNavigate }) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const state = useToolState<MultiRoomForm, MultiRoomResult>({
    slug: tool.slug,
    exampleUnit: 'imperial',
    exampleForm: TOOL24_EXAMPLE,
    emptyForm: TOOL24_EMPTY,
    validate: validateMultiRoomForm,
    compute: computeMultiRoomForm,
    convertFormUnits: convertMultiRoomForm,
    formatAnnouncement: (res) => `${res.activeTotalBoxes} total boxes costing ${formatCurrency(res.activeTotalCost)}.`,
  });

  const { form, errors, unitSystem, result, submittedUnit } = state;
  const aU = unitSystem === 'imperial' ? 'sq ft' : 'm²';
  const outAT = submittedUnit === 'imperial' ? 'sq_ft' : 'sq_m';
  const outAL = submittedUnit === 'imperial' ? 'sq ft' : 'm²';

  const groupHeaders = ['SKU', 'Batch', 'Rooms', `Target (${outAL})`, 'Separate boxes', 'Active boxes', 'Cost'];
  const groupRows = result.groups.map((g) => [
    g.sku,
    g.batch,
    g.roomNames.join(', '),
    formatNum(fromSqM(g.totalTargetAreaSqM, outAT), 2),
    String(g.separateBoxes),
    String(g.activeBoxes),
    formatCurrency(g.activeCost),
  ]);

  const handleDownloadRoomCsv = () => {
    downloadCsv(
      ['Room', 'SKU', 'Batch', `Net (${outAL})`, `Target (${outAL})`, 'Separate boxes', 'Separate cost'],
      result.rooms.map((r) => [
        r.name,
        r.sku,
        r.batch,
        formatNum(fromSqM(r.netAreaSqM, outAT), 2),
        formatNum(fromSqM(r.targetAreaSqM, outAT), 2),
        r.separateBoxes,
        r.separateCost,
      ]),
      'multi-room-breakdown.csv'
    );
  };

  return (
    <ToolShell
      tool={tool}
      unitSystem={unitSystem}
      onToggleUnitSystem={state.toggleUnitSystem}
      fieldsetLegend="Rooms & product SKUs"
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
      diagramTitle="Grouped room & carton summary"
      diagramSvg={<MultiRoomSvg res={result} unit={submittedUnit} svgRef={svgRef} />}
      diagramTextEquivalent={`Total ${result.activeTotalBoxes} boxes across ${result.groups.length} SKU/batch groups (${result.boxesSaved} saved vs separate rounding).`}
      kpis={[
        { label: 'Total target area', value: `${formatNum(fromSqM(result.totalTargetAreaSqM, outAT), 1)} ${outAL}` },
        { label: 'Separate boxes', value: String(result.totalSeparateBoxes), sublabel: formatCurrency(result.totalSeparateCost) },
        { label: 'Active order', value: `${result.activeTotalBoxes} boxes`, sublabel: formatCurrency(result.activeTotalCost) },
        { label: 'Pooling savings', value: `${result.boxesSaved} box`, sublabel: formatCurrency(result.dollarsSaved) },
      ]}
      warnings={result.conflictingSkuMessages}
      assumptions={[
        form.poolingEnabled ? 'Compatible SKU + Batch rooms pool target area before rounding up once' : 'Separate per-room box rounding',
        'Per-room reserve % applied before grouping; cut remnants are not transferred across rooms',
      ]}
      breakdownTable={{ headers: groupHeaders, rows: groupRows }}
      onDownloadCustomCsv={() => {
        downloadCsv(groupHeaders, groupRows, 'multi-room-product-orders.csv');
        handleDownloadRoomCsv();
      }}
      pdfInputs={form.rooms.map((r) => ({
        label: r.name,
        value: `${r.area} ${aU}, ${r.reservePct}% extra, SKU ${r.sku} (${r.batch})`,
      }))}
      workedExampleDiagram={<MultiRoomSvg res={computeMultiRoomForm(TOOL24_EXAMPLE, 'imperial')} unit="imperial" compact />}
      formContent={
        <>
          <label className="flex items-center gap-2 text-[14px] font-medium text-[#101828] cursor-pointer">
            <input
              type="checkbox"
              checked={form.poolingEnabled}
              onChange={(e) => state.updateForm((p) => ({ ...p, poolingEnabled: e.target.checked }))}
              className="w-4 h-4 accent-[#087B72]"
            />
            <span>Pool rooms sharing the same SKU & batch</span>
          </label>

          <div className="space-y-3 pt-2 border-t border-[#DCE3E8]">
            {form.rooms.map((room, idx) => (
              <div key={room.id} className="p-3 border border-[#DCE3E8] rounded-[8px] bg-[#FAFBFD] space-y-2">
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <input
                    type="text"
                    aria-label={`Room ${idx + 1} name`}
                    value={room.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      state.updateForm((p) => ({ ...p, rooms: p.rooms.map((x, i) => (i === idx ? { ...x, name: val } : x)) }));
                    }}
                    className="h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px] font-semibold text-[#101828] flex-1 min-w-0"
                  />
                  <button
                    type="button"
                    aria-label={`Remove ${room.name}`}
                    disabled={form.rooms.length <= 1}
                    onClick={() => state.updateForm((p) => ({ ...p, rooms: p.rooms.filter((_, i) => i !== idx) }))}
                    className="h-11 w-11 inline-flex items-center justify-center text-[#667085] hover:text-[#B42318] disabled:opacity-30 cursor-pointer shrink-0 rounded-[6px]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 min-w-0">
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={`${room.name} area (${aU})`}
                    value={room.area}
                    placeholder={`Area (${aU})`}
                    onChange={(e) => {
                      const val = e.target.value;
                      state.updateForm((p) => ({ ...p, rooms: p.rooms.map((x, i) => (i === idx ? { ...x, area: val } : x)) }));
                    }}
                    className="w-full min-w-0 h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px] tabular-nums"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={`${room.name} reserve %`}
                    value={room.reservePct}
                    placeholder="Extra %"
                    onChange={(e) => {
                      const val = e.target.value;
                      state.updateForm((p) => ({ ...p, rooms: p.rooms.map((x, i) => (i === idx ? { ...x, reservePct: val } : x)) }));
                    }}
                    className="w-full min-w-0 h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px] tabular-nums"
                  />
                  <input
                    type="text"
                    aria-label={`${room.name} SKU`}
                    value={room.sku}
                    placeholder="SKU"
                    onChange={(e) => {
                      const val = e.target.value;
                      state.updateForm((p) => ({ ...p, rooms: p.rooms.map((x, i) => (i === idx ? { ...x, sku: val } : x)) }));
                    }}
                    className="w-full min-w-0 h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px]"
                  />
                  <input
                    type="text"
                    aria-label={`${room.name} Batch`}
                    value={room.batch}
                    placeholder="Batch"
                    onChange={(e) => {
                      const val = e.target.value;
                      state.updateForm((p) => ({ ...p, rooms: p.rooms.map((x, i) => (i === idx ? { ...x, batch: val } : x)) }));
                    }}
                    className="w-full min-w-0 h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px]"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={`${room.name} box coverage (${aU})`}
                    value={room.boxCoverage}
                    placeholder={`Box (${aU})`}
                    onChange={(e) => {
                      const val = e.target.value;
                      state.updateForm((p) => ({ ...p, rooms: p.rooms.map((x, i) => (i === idx ? { ...x, boxCoverage: val } : x)) }));
                    }}
                    className="w-full min-w-0 h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px] tabular-nums"
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={`${room.name} price per box ($)`}
                    value={room.pricePerBox}
                    placeholder="$/box"
                    onChange={(e) => {
                      const val = e.target.value;
                      state.updateForm((p) => ({ ...p, rooms: p.rooms.map((x, i) => (i === idx ? { ...x, pricePerBox: val } : x)) }));
                    }}
                    className="w-full min-w-0 h-11 px-2.5 rounded-[6px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[13px] tabular-nums"
                  />
                </div>
                {(errors[`area_${idx}`] || errors[`cov_${idx}`]) && (
                  <p role="alert" className="text-[12px] text-[#B42318]">
                    {errors[`area_${idx}`] || errors[`cov_${idx}`]}
                  </p>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                state.updateForm((p) => ({
                  ...p,
                  rooms: [
                    ...p.rooms,
                    {
                      id: `r${Date.now()}`,
                      name: `Room ${p.rooms.length + 1}`,
                      area: '100',
                      exclusion: '0',
                      reservePct: '10',
                      sku: p.rooms[0]?.sku || 'OAK-01',
                      batch: p.rooms[0]?.batch || 'Lot A',
                      boxCoverage: p.rooms[0]?.boxCoverage || '20',
                      pricePerBox: p.rooms[0]?.pricePerBox || '50',
                    },
                  ],
                }))
              }
              className="text-[13px] font-semibold text-[#087B72] inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" /> Add room
            </button>
          </div>
        </>
      }
    />
  );
};
