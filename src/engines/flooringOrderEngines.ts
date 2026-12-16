import { nearZero, roundTo, safeCeil } from '../lib/units';

// ============================================================================
// TOOL 02: Flooring Calculator
// ============================================================================

export interface FlooringCalcInput {
  mode: 'dimensions' | 'known-area';
  roomLengthM: number;
  roomWidthM: number;
  knownAreaSqM: number;
  exclusionAreaSqM: number;
  cartonCoverageSqM: number;
  allowancePct: number;
  pricingMode: 'per-carton' | 'per-area';
  priceValue: number;
}

export interface FlooringCalcResult {
  grossAreaSqM: number;
  netAreaSqM: number;
  targetAreaSqM: number;
  cartons: number;
  purchasedAreaSqM: number;
  remainingBeyondTargetSqM: number;
  surplusOverNetSqM: number;
  totalCost: number;
  lastCartonFillPct: number;
}

export function calculateFlooringBoxes(input: FlooringCalcInput): FlooringCalcResult {
  const grossAreaSqM = input.mode === 'dimensions' ? input.roomLengthM * input.roomWidthM : input.knownAreaSqM;
  const netAreaSqM = Math.max(0, grossAreaSqM - input.exclusionAreaSqM);
  const targetAreaSqM = netAreaSqM * (1 + input.allowancePct / 100);
  const rawCartons = targetAreaSqM / input.cartonCoverageSqM;
  const cartons = safeCeil(rawCartons);
  const purchasedAreaSqM = cartons * input.cartonCoverageSqM;
  const remainingBeyondTargetSqM = Math.max(0, purchasedAreaSqM - targetAreaSqM);
  const surplusOverNetSqM = Math.max(0, purchasedAreaSqM - netAreaSqM);
  const totalCost =
    input.pricingMode === 'per-carton' ? cartons * input.priceValue : purchasedAreaSqM * input.priceValue;

  const frac = rawCartons - Math.floor(rawCartons);
  const lastCartonFillPct = cartons === 0 ? 0 : nearZero(frac, 1e-7) ? 100 : roundTo(frac * 100, 1);

  return {
    grossAreaSqM: roundTo(grossAreaSqM, 6),
    netAreaSqM: roundTo(netAreaSqM, 6),
    targetAreaSqM: roundTo(targetAreaSqM, 6),
    cartons,
    purchasedAreaSqM: roundTo(purchasedAreaSqM, 6),
    remainingBeyondTargetSqM: roundTo(remainingBeyondTargetSqM, 6),
    surplusOverNetSqM: roundTo(surplusOverNetSqM, 6),
    totalCost: roundTo(totalCost, 2),
    lastCartonFillPct,
  };
}

// ============================================================================
// TOOL 13: Laminate Flooring Calculator
// ============================================================================

export interface LaminateCalcInput {
  mode: 'dimensions' | 'known-area';
  roomLengthM: number;
  roomWidthM: number;
  knownAreaSqM: number;
  packCoverageSqM: number;
  laminateReservePct: number;
  pricePerPack: number;
  hasAttachedPad: boolean;
  underlayRollCoverageSqM: number;
  underlayReservePct: number;
  pricePerRoll: number;
}

export interface LaminateCalcResult {
  netAreaSqM: number;
  laminateTargetSqM: number;
  laminatePacks: number;
  laminatePurchasedSqM: number;
  laminateCost: number;
  underlayTargetSqM: number;
  underlayRolls: number;
  underlayPurchasedSqM: number;
  underlayCost: number;
  totalCost: number;
}

export function calculateLaminate(input: LaminateCalcInput): LaminateCalcResult {
  const netAreaSqM = input.mode === 'dimensions' ? input.roomLengthM * input.roomWidthM : input.knownAreaSqM;
  const laminateTargetSqM = netAreaSqM * (1 + input.laminateReservePct / 100);
  const laminatePacks = safeCeil(laminateTargetSqM / input.packCoverageSqM);
  const laminatePurchasedSqM = laminatePacks * input.packCoverageSqM;
  const laminateCost = laminatePacks * input.pricePerPack;

  let underlayTargetSqM = 0;
  let underlayRolls = 0;
  let underlayPurchasedSqM = 0;
  let underlayCost = 0;

  if (!input.hasAttachedPad) {
    underlayTargetSqM = netAreaSqM * (1 + input.underlayReservePct / 100);
    underlayRolls = safeCeil(underlayTargetSqM / input.underlayRollCoverageSqM);
    underlayPurchasedSqM = underlayRolls * input.underlayRollCoverageSqM;
    underlayCost = underlayRolls * input.pricePerRoll;
  }

  return {
    netAreaSqM: roundTo(netAreaSqM, 6),
    laminateTargetSqM: roundTo(laminateTargetSqM, 6),
    laminatePacks,
    laminatePurchasedSqM: roundTo(laminatePurchasedSqM, 6),
    laminateCost: roundTo(laminateCost, 2),
    underlayTargetSqM: roundTo(underlayTargetSqM, 6),
    underlayRolls,
    underlayPurchasedSqM: roundTo(underlayPurchasedSqM, 6),
    underlayCost: roundTo(underlayCost, 2),
    totalCost: roundTo(laminateCost + underlayCost, 2),
  };
}

// ============================================================================
// TOOL 14: Vinyl Flooring Calculator
// ============================================================================

export interface VinylComparisonInput {
  roomLengthM: number;
  roomWidthM: number;
  plankPackCoverageSqM: number;
  plankReservePct: number;
  pricePerPack: number;
  rollWidthM: number;
  runDirection: 'along-length' | 'along-width';
  sheetExtraM: number;
  pricePerLinearM: number;
  requireSeamFree: boolean;
}

export interface VinylComparisonResult {
  netAreaSqM: number;
  plankPacks: number;
  plankPurchasedSqM: number;
  plankUnusedSqM: number;
  plankCost: number;
  sheetAllowed: boolean;
  sheetDrops: number;
  sheetSeams: number;
  sheetDropLengthM: number;
  sheetLinearM: number;
  sheetBilledAreaSqM: number;
  sheetUnusedSqM: number;
  sheetCost: number;
  costDifference: number;
  cheaperFormat: 'plank' | 'sheet' | 'equal' | 'plank-only';
}

export function calculateVinylComparison(input: VinylComparisonInput): VinylComparisonResult {
  const netAreaSqM = input.roomLengthM * input.roomWidthM;
  const plankTargetSqM = netAreaSqM * (1 + input.plankReservePct / 100);
  const plankPacks = safeCeil(plankTargetSqM / input.plankPackCoverageSqM);
  const plankPurchasedSqM = plankPacks * input.plankPackCoverageSqM;
  const plankUnusedSqM = Math.max(0, plankPurchasedSqM - netAreaSqM);
  const plankCost = roundTo(plankPacks * input.pricePerPack, 2);

  const spanM = input.runDirection === 'along-length' ? input.roomWidthM : input.roomLengthM;
  const runM = input.runDirection === 'along-length' ? input.roomLengthM : input.roomWidthM;

  const sheetDrops = safeCeil(spanM / input.rollWidthM);
  const sheetAllowed = !input.requireSeamFree || sheetDrops <= 1;
  const sheetSeams = Math.max(0, sheetDrops - 1);
  const sheetDropLengthM = runM + input.sheetExtraM;
  const sheetLinearM = sheetDrops * sheetDropLengthM;
  const sheetBilledAreaSqM = sheetLinearM * input.rollWidthM;
  const sheetUnusedSqM = Math.max(0, sheetBilledAreaSqM - netAreaSqM);
  const sheetCost = roundTo(sheetLinearM * input.pricePerLinearM, 2);

  const costDifference = roundTo(Math.abs(plankCost - sheetCost), 2);
  let cheaperFormat: VinylComparisonResult['cheaperFormat'] = 'equal';
  if (!sheetAllowed) {
    cheaperFormat = 'plank-only';
  } else if (plankCost < sheetCost - 0.005) {
    cheaperFormat = 'plank';
  } else if (sheetCost < plankCost - 0.005) {
    cheaperFormat = 'sheet';
  }

  return {
    netAreaSqM: roundTo(netAreaSqM, 6),
    plankPacks,
    plankPurchasedSqM: roundTo(plankPurchasedSqM, 6),
    plankUnusedSqM: roundTo(plankUnusedSqM, 6),
    plankCost,
    sheetAllowed,
    sheetDrops,
    sheetSeams,
    sheetDropLengthM: roundTo(sheetDropLengthM, 4),
    sheetLinearM: roundTo(sheetLinearM, 4),
    sheetBilledAreaSqM: roundTo(sheetBilledAreaSqM, 6),
    sheetUnusedSqM: roundTo(sheetUnusedSqM, 6),
    sheetCost,
    costDifference,
    cheaperFormat,
  };
}

// ============================================================================
// TOOL 15: Hardwood Flooring Calculator
// ============================================================================

export interface HardwoodWidthBand {
  label: string;
  faceWidthMm: number;
  bundleCoverageSqM: number;
  extraPct: number;
  pricePerBundle: number;
}

export interface HardwoodCalcInput {
  usableWidthAcrossMm: number;
  usableRunAlongMm: number;
  bands: HardwoodWidthBand[];
}

export interface HardwoodWidthBreakdown {
  label: string;
  faceWidthMm: number;
  rows: number;
  rippedLastRow: boolean;
  linearM: number;
  netFaceAreaSqM: number;
  targetFaceAreaSqM: number;
  bundles: number;
  purchasedAreaSqM: number;
  cost: number;
}

export interface HardwoodCalcResult {
  totalRows: number;
  fullCycles: number;
  netRoomAreaSqM: number;
  totalLinearM: number;
  totalPurchasedAreaSqM: number;
  totalBundles: number;
  totalCost: number;
  byWidth: HardwoodWidthBreakdown[];
  courseSequence: { row: number; label: string; faceWidthMm: number; ripped: boolean }[];
}

export function calculateHardwoodMixedWidths(input: HardwoodCalcInput): HardwoodCalcResult {
  const activeBands = input.bands.filter((b) => b.faceWidthMm > 0);
  const cycleSpanMm = activeBands.reduce((s, b) => s + b.faceWidthMm, 0);
  const fullCycles = cycleSpanMm > 0 ? Math.floor((input.usableWidthAcrossMm + 1e-6) / cycleSpanMm) : 0;

  const rowCounts = new Array<number>(activeBands.length).fill(0);
  const rippedFlags = new Array<boolean>(activeBands.length).fill(false);
  const courseSequence: { row: number; label: string; faceWidthMm: number; ripped: boolean }[] = [];

  let accWidth = 0;
  let rowIdx = 0;
  while (accWidth < input.usableWidthAcrossMm - 1e-6 && activeBands.length > 0 && rowIdx < 5000) {
    const bandIdx = rowIdx % activeBands.length;
    const band = activeBands[bandIdx];
    const nextAcc = accWidth + band.faceWidthMm;
    const ripped = nextAcc > input.usableWidthAcrossMm + 1e-6;
    rowCounts[bandIdx]++;
    if (ripped) rippedFlags[bandIdx] = true;
    courseSequence.push({
      row: rowIdx + 1,
      label: band.label,
      faceWidthMm: band.faceWidthMm,
      ripped,
    });
    accWidth = nextAcc;
    rowIdx++;
  }

  const runM = input.usableRunAlongMm / 1000;
  const byWidth: HardwoodWidthBreakdown[] = activeBands.map((b, idx) => {
    const rows = rowCounts[idx];
    const linearM = rows * runM;
    const netFaceAreaSqM = linearM * (b.faceWidthMm / 1000);
    const targetFaceAreaSqM = netFaceAreaSqM * (1 + b.extraPct / 100);
    const bundles = safeCeil(targetFaceAreaSqM / b.bundleCoverageSqM);
    const purchasedAreaSqM = bundles * b.bundleCoverageSqM;
    return {
      label: b.label,
      faceWidthMm: b.faceWidthMm,
      rows,
      rippedLastRow: rippedFlags[idx],
      linearM: roundTo(linearM, 4),
      netFaceAreaSqM: roundTo(netFaceAreaSqM, 6),
      targetFaceAreaSqM: roundTo(targetFaceAreaSqM, 6),
      bundles,
      purchasedAreaSqM: roundTo(purchasedAreaSqM, 6),
      cost: roundTo(bundles * b.pricePerBundle, 2),
    };
  });

  return {
    totalRows: rowIdx,
    fullCycles,
    netRoomAreaSqM: roundTo((input.usableWidthAcrossMm * input.usableRunAlongMm) / 1_000_000, 6),
    totalLinearM: roundTo(byWidth.reduce((s, x) => s + x.linearM, 0), 4),
    totalPurchasedAreaSqM: roundTo(byWidth.reduce((s, x) => s + x.purchasedAreaSqM, 0), 6),
    totalBundles: byWidth.reduce((s, x) => s + x.bundles, 0),
    totalCost: roundTo(byWidth.reduce((s, x) => s + x.cost, 0), 2),
    byWidth,
    courseSequence,
  };
}

// ============================================================================
// TOOL 16: Flooring Cost Calculator
// ============================================================================

export interface CostQuoteInput {
  label: string;
  purchasedQtyArea: number; // in display area units (sq ft or m²)
  materialRatePerArea: number;
  laborRatePerArea: number;
  removalCost: number;
  prepCost: number;
  deliveryCost: number;
  fixedFees: number;
  discount: number;
  taxPct: number;
  taxBasis: 'materials-only' | 'all-taxable';
}

export interface FlooringCostInput {
  netInstalledArea: number;
  quoteA: CostQuoteInput;
  compareQuoteB: boolean;
  quoteB: CostQuoteInput;
}

export interface CostQuoteResult {
  label: string;
  materialCost: number;
  laborCost: number;
  additionsCost: number;
  discount: number;
  preTaxSubtotal: number;
  taxAmount: number;
  totalCost: number;
  costPerNetArea: number;
}

export interface FlooringCostResult {
  quoteA: CostQuoteResult;
  quoteB?: CostQuoteResult;
  difference: number;
}

function computeQuote(netArea: number, q: CostQuoteInput): CostQuoteResult {
  const materialCost = roundTo(q.purchasedQtyArea * q.materialRatePerArea, 2);
  const laborCost = roundTo(netArea * q.laborRatePerArea, 2);
  const additionsCost = roundTo(q.removalCost + q.prepCost + q.deliveryCost + q.fixedFees, 2);
  const preTaxSubtotal = roundTo(Math.max(0, materialCost + laborCost + additionsCost - q.discount), 2);
  const taxableBase =
    q.taxBasis === 'materials-only' ? Math.max(0, materialCost - Math.min(q.discount, materialCost)) : preTaxSubtotal;
  const taxAmount = roundTo(taxableBase * (q.taxPct / 100), 2);
  const totalCost = roundTo(preTaxSubtotal + taxAmount, 2);
  const costPerNetArea = netArea > 0 ? roundTo(totalCost / netArea, 2) : 0;

  return {
    label: q.label,
    materialCost,
    laborCost,
    additionsCost,
    discount: roundTo(q.discount, 2),
    preTaxSubtotal,
    taxAmount,
    totalCost,
    costPerNetArea,
  };
}

export function calculateFlooringCost(input: FlooringCostInput): FlooringCostResult {
  const quoteA = computeQuote(input.netInstalledArea, input.quoteA);
  const quoteB = input.compareQuoteB ? computeQuote(input.netInstalledArea, input.quoteB) : undefined;
  return {
    quoteA,
    quoteB,
    difference: quoteB ? roundTo(quoteB.totalCost - quoteA.totalCost, 2) : 0,
  };
}

// ============================================================================
// TOOL 24: Multi-Room Flooring Planner
// ============================================================================

export interface MultiRoomEntry {
  id: string;
  name: string;
  netAreaSqM: number;
  exclusionSqM: number;
  reservePct: number;
  sku: string;
  batch: string;
  boxCoverageSqM: number;
  pricePerBox: number;
}

export interface MultiRoomInput {
  poolingEnabled: boolean;
  rooms: MultiRoomEntry[];
}

export interface MultiRoomComputedRow {
  id: string;
  name: string;
  sku: string;
  batch: string;
  netAreaSqM: number;
  targetAreaSqM: number;
  separateBoxes: number;
  separateCost: number;
  groupKey: string;
}

export interface MultiRoomGroupSummary {
  groupKey: string;
  sku: string;
  batch: string;
  roomNames: string[];
  totalNetAreaSqM: number;
  totalTargetAreaSqM: number;
  boxCoverageSqM: number;
  pricePerBox: number;
  separateBoxes: number;
  pooledBoxes: number;
  activeBoxes: number;
  separateCost: number;
  pooledCost: number;
  activeCost: number;
  boxesSaved: number;
  dollarsSaved: number;
}

export interface MultiRoomResult {
  rooms: MultiRoomComputedRow[];
  groups: MultiRoomGroupSummary[];
  totalNetAreaSqM: number;
  totalTargetAreaSqM: number;
  totalSeparateBoxes: number;
  totalPooledBoxes: number;
  activeTotalBoxes: number;
  totalSeparateCost: number;
  totalPooledCost: number;
  activeTotalCost: number;
  boxesSaved: number;
  dollarsSaved: number;
  conflictingSkuMessages: string[];
}

export function calculateMultiRoom(input: MultiRoomInput): MultiRoomResult {
  const skuCoverages = new Map<string, number>();
  const conflictingSkuMessages: string[] = [];

  for (const r of input.rooms) {
    const skuKey = r.sku.trim().toUpperCase();
    const existing = skuCoverages.get(skuKey);
    if (existing !== undefined && Math.abs(existing - r.boxCoverageSqM) > 1e-5) {
      conflictingSkuMessages.push(
        `SKU "${r.sku}" has conflicting carton coverages across rooms.`
      );
    } else {
      skuCoverages.set(skuKey, r.boxCoverageSqM);
    }
  }

  const computedRooms: MultiRoomComputedRow[] = input.rooms.map((r) => {
    const effectiveNet = Math.max(0, r.netAreaSqM - r.exclusionSqM);
    const targetAreaSqM = effectiveNet * (1 + r.reservePct / 100);
    const separateBoxes = safeCeil(targetAreaSqM / r.boxCoverageSqM);
    const separateCost = roundTo(separateBoxes * r.pricePerBox, 2);
    const groupKey = `${r.sku.trim().toUpperCase()}__${r.batch.trim().toUpperCase()}`;
    return {
      id: r.id,
      name: r.name,
      sku: r.sku.trim(),
      batch: r.batch.trim(),
      netAreaSqM: roundTo(effectiveNet, 6),
      targetAreaSqM: roundTo(targetAreaSqM, 6),
      separateBoxes,
      separateCost,
      groupKey,
    };
  });

  const groupMap = new Map<string, MultiRoomEntry[]>();
  for (const r of input.rooms) {
    const key = `${r.sku.trim().toUpperCase()}__${r.batch.trim().toUpperCase()}`;
    const arr = groupMap.get(key) ?? [];
    arr.push(r);
    groupMap.set(key, arr);
  }

  const groups: MultiRoomGroupSummary[] = [];
  for (const [groupKey, members] of groupMap.entries()) {
    const first = members[0];
    const memberRows = computedRooms.filter((c) => c.groupKey === groupKey);
    const totalNet = memberRows.reduce((s, m) => s + m.netAreaSqM, 0);
    const totalTarget = memberRows.reduce((s, m) => s + m.targetAreaSqM, 0);
    const separateBoxes = memberRows.reduce((s, m) => s + m.separateBoxes, 0);
    const pooledBoxes = safeCeil(totalTarget / first.boxCoverageSqM);
    const activeBoxes = input.poolingEnabled ? pooledBoxes : separateBoxes;
    const separateCost = roundTo(separateBoxes * first.pricePerBox, 2);
    const pooledCost = roundTo(pooledBoxes * first.pricePerBox, 2);
    const activeCost = input.poolingEnabled ? pooledCost : separateCost;

    groups.push({
      groupKey,
      sku: first.sku.trim(),
      batch: first.batch.trim(),
      roomNames: members.map((m) => m.name),
      totalNetAreaSqM: roundTo(totalNet, 6),
      totalTargetAreaSqM: roundTo(totalTarget, 6),
      boxCoverageSqM: first.boxCoverageSqM,
      pricePerBox: first.pricePerBox,
      separateBoxes,
      pooledBoxes,
      activeBoxes,
      separateCost,
      pooledCost,
      activeCost,
      boxesSaved: Math.max(0, separateBoxes - pooledBoxes),
      dollarsSaved: roundTo(Math.max(0, separateCost - pooledCost), 2),
    });
  }

  const totalSeparateBoxes = groups.reduce((s, g) => s + g.separateBoxes, 0);
  const totalPooledBoxes = groups.reduce((s, g) => s + g.pooledBoxes, 0);
  const totalSeparateCost = roundTo(groups.reduce((s, g) => s + g.separateCost, 2), 2);
  const totalPooledCost = roundTo(groups.reduce((s, g) => s + g.pooledCost, 2), 2);

  return {
    rooms: computedRooms,
    groups,
    totalNetAreaSqM: roundTo(computedRooms.reduce((s, r) => s + r.netAreaSqM, 0), 6),
    totalTargetAreaSqM: roundTo(computedRooms.reduce((s, r) => s + r.targetAreaSqM, 0), 6),
    totalSeparateBoxes,
    totalPooledBoxes,
    activeTotalBoxes: input.poolingEnabled ? totalPooledBoxes : totalSeparateBoxes,
    totalSeparateCost,
    totalPooledCost,
    activeTotalCost: input.poolingEnabled ? totalPooledCost : totalSeparateCost,
    boxesSaved: input.poolingEnabled ? Math.max(0, totalSeparateBoxes - totalPooledBoxes) : 0,
    dollarsSaved: input.poolingEnabled ? roundTo(Math.max(0, totalSeparateCost - totalPooledCost), 2) : 0,
    conflictingSkuMessages: Array.from(new Set(conflictingSkuMessages)),
  };
}
