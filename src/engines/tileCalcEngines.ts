import { nearZero, roundTo, safeCeil } from '../lib/units';

// ============================================================================
// TOOL 03: Tile Calculator
// ============================================================================

export interface TileCalcInput {
  surfaceType: 'floor' | 'wall';
  surfaceLengthMm: number;
  surfaceWidthMm: number;
  openingsAreaSqM: number;
  tileLengthMm: number;
  tileWidthMm: number;
  jointMm: number;
  reservePct: number;
  tilesPerBox: number;
  pricingMode: 'per-tile' | 'per-box';
  priceValue: number;
}

export interface TileCalcResult {
  grossAreaSqM: number;
  netAreaSqM: number;
  singleTileAreaSqM: number;
  baseTilesAreaBasis: number;
  gridCols: number;
  gridRows: number;
  gridBaseTiles: number;
  activeBaseTiles: number;
  orderingBasisLabel: string;
  targetTiles: number;
  boxes: number;
  purchasedTiles: number;
  spareTiles: number;
  totalCost: number;
  warnings: string[];
}

export function calculateTiles(input: TileCalcInput): TileCalcResult {
  const grossAreaSqM = (input.surfaceLengthMm * input.surfaceWidthMm) / 1_000_000;
  const netAreaSqM = Math.max(0, grossAreaSqM - input.openingsAreaSqM);
  const singleTileAreaSqM = (input.tileLengthMm * input.tileWidthMm) / 1_000_000;

  const baseTilesAreaBasis = netAreaSqM / singleTileAreaSqM;

  // Grid estimate with internal joints only: N * tile + (N - 1) * joint >= span => N = ceil((span + joint) / (tile + joint))
  const gridCols = safeCeil((input.surfaceLengthMm + input.jointMm) / (input.tileLengthMm + input.jointMm));
  const gridRows = safeCeil((input.surfaceWidthMm + input.jointMm) / (input.tileWidthMm + input.jointMm));
  const rawGridTiles = gridCols * gridRows;
  const openingRatio = grossAreaSqM > 0 ? netAreaSqM / grossAreaSqM : 1;
  const gridBaseTiles = rawGridTiles * openingRatio;

  const isZeroJoint = nearZero(input.jointMm, 1e-6);
  const activeBaseTiles = isZeroJoint ? baseTilesAreaBasis : gridBaseTiles;
  const orderingBasisLabel = isZeroJoint
    ? 'Tile face area basis (0 joint)'
    : 'Straight-grid internal-joint pitch basis';

  const targetTiles = activeBaseTiles * (1 + input.reservePct / 100);
  const boxes = safeCeil(targetTiles / input.tilesPerBox);
  const purchasedTiles = boxes * input.tilesPerBox;
  const spareTiles = Math.max(0, purchasedTiles - Math.ceil(activeBaseTiles - 1e-9));
  const totalCost =
    input.pricingMode === 'per-tile' ? purchasedTiles * input.priceValue : boxes * input.priceValue;

  const warnings: string[] = [];
  if (!isZeroJoint) {
    warnings.push(
      `Grid count assumes straight cuts (${gridCols} × ${gridRows} grid cells). Narrow perimeter cuts can require extra whole tiles if offcuts cannot be reused.`
    );
  }
  if (input.openingsAreaSqM > 0) {
    warnings.push('Verify openings do not overlap so untiled area is never subtracted twice.');
  }

  return {
    grossAreaSqM: roundTo(grossAreaSqM, 6),
    netAreaSqM: roundTo(netAreaSqM, 6),
    singleTileAreaSqM: roundTo(singleTileAreaSqM, 6),
    baseTilesAreaBasis: roundTo(baseTilesAreaBasis, 2),
    gridCols,
    gridRows,
    gridBaseTiles: roundTo(gridBaseTiles, 2),
    activeBaseTiles: roundTo(activeBaseTiles, 2),
    orderingBasisLabel,
    targetTiles: roundTo(targetTiles, 2),
    boxes,
    purchasedTiles,
    spareTiles,
    totalCost: roundTo(totalCost, 2),
    warnings,
  };
}

// ============================================================================
// TOOL 04: Grout Calculator
// ============================================================================

export interface GroutCalcInput {
  mode: 'formula' | 'direct-coverage';
  tiledAreaSqM: number;
  tileAMm: number;
  tileBMm: number;
  jointDepthMm: number;
  jointWidthMm: number;
  consumptionFactorF: number;
  directCoverageSqMPerPack: number;
  extraPct: number;
  packWeightKg: number;
  pricePerPack: number;
}

export interface GroutCalcResult {
  rateKgPerSqM: number;
  baseMassKg: number;
  totalMassKg: number;
  packs: number;
  purchasedKg: number;
  surplusKg: number;
  totalCost: number;
  warnings: string[];
}

export function calculateGrout(input: GroutCalcInput): GroutCalcResult {
  const warnings: string[] = [];
  let rateKgPerSqM = 0;

  if (input.mode === 'formula') {
    if (nearZero(input.jointWidthMm, 1e-6)) {
      rateKgPerSqM = 0;
      warnings.push(
        'Joint width is 0 mm, giving 0 kg modeled grout consumption. Rigid tiles typically require manufacturer-specified movement joints.'
      );
    } else {
      rateKgPerSqM =
        ((input.tileAMm + input.tileBMm) / (input.tileAMm * input.tileBMm)) *
        input.jointDepthMm *
        input.jointWidthMm *
        input.consumptionFactorF;
    }
  } else {
    rateKgPerSqM = input.packWeightKg / input.directCoverageSqMPerPack;
  }

  const baseMassKg = input.tiledAreaSqM * rateKgPerSqM;
  const totalMassKg = baseMassKg * (1 + input.extraPct / 100);
  const packs = totalMassKg <= 1e-9 ? 0 : safeCeil(totalMassKg / input.packWeightKg);
  const purchasedKg = packs * input.packWeightKg;
  const surplusKg = Math.max(0, purchasedKg - totalMassKg);
  const totalCost = packs * input.pricePerPack;

  return {
    rateKgPerSqM: roundTo(rateKgPerSqM, 4),
    baseMassKg: roundTo(baseMassKg, 4),
    totalMassKg: roundTo(totalMassKg, 4),
    packs,
    purchasedKg: roundTo(purchasedKg, 4),
    surplusKg: roundTo(surplusKg, 4),
    totalCost: roundTo(totalCost, 2),
    warnings,
  };
}

// ============================================================================
// TOOL 08: Backsplash Calculator
// ============================================================================

export interface BacksplashWall {
  id: string;
  label: string;
  widthM: number;
  heightM: number;
  outlets: number;
}

export interface BacksplashWindow {
  id: string;
  wallId: string;
  xM: number;
  yM: number;
  widthM: number;
  heightM: number;
}

export interface BacksplashInput {
  walls: BacksplashWall[];
  windows: BacksplashWindow[];
  manualExclusionsSqM: number;
  sheetCoverageSqM: number;
  allowancePct: number;
  sheetsPerPack: number;
  pricePerPack: number;
}

export interface BacksplashWallSummary {
  id: string;
  label: string;
  widthM: number;
  heightM: number;
  grossSqM: number;
  windowDeductionSqM: number;
  netSqM: number;
  outlets: number;
  clippedWindows: { xM: number; yM: number; widthM: number; heightM: number }[];
}

export interface BacksplashResult {
  wallSummaries: BacksplashWallSummary[];
  grossAreaSqM: number;
  windowDeductionSqM: number;
  netAreaSqM: number;
  targetAreaSqM: number;
  sheetsNeeded: number;
  packs: number;
  purchasedSheets: number;
  totalOutlets: number;
  totalCost: number;
}

export function rectUnionArea(rects: { x0: number; y0: number; x1: number; y1: number }[]): number {
  const valid = rects.filter((r) => r.x1 > r.x0 + 1e-9 && r.y1 > r.y0 + 1e-9);
  if (valid.length === 0) return 0;

  const xs = Array.from(new Set(valid.flatMap((r) => [r.x0, r.x1]))).sort((a, b) => a - b);
  let total = 0;

  for (let i = 0; i < xs.length - 1; i++) {
    const xStart = xs[i];
    const xEnd = xs[i + 1];
    const dx = xEnd - xStart;
    if (dx <= 1e-9) continue;

    const intervals: [number, number][] = [];
    for (const r of valid) {
      if (r.x0 <= xStart + 1e-9 && r.x1 >= xEnd - 1e-9) {
        intervals.push([r.y0, r.y1]);
      }
    }
    if (intervals.length === 0) continue;
    intervals.sort((a, b) => a[0] - b[0]);

    let coveredY = 0;
    let [curStart, curEnd] = intervals[0];
    for (let k = 1; k < intervals.length; k++) {
      const [s, e] = intervals[k];
      if (s <= curEnd) {
        curEnd = Math.max(curEnd, e);
      } else {
        coveredY += curEnd - curStart;
        curStart = s;
        curEnd = e;
      }
    }
    coveredY += curEnd - curStart;
    total += dx * coveredY;
  }

  return total;
}

export function calculateBacksplash(input: BacksplashInput): BacksplashResult {
  const wallSummaries: BacksplashWallSummary[] = input.walls.map((w) => {
    const grossSqM = w.widthM * w.heightM;
    const clipped = input.windows
      .filter((win) => win.wallId === w.id)
      .map((win) => {
        const x0 = Math.max(0, win.xM);
        const y0 = Math.max(0, win.yM);
        const x1 = Math.min(w.widthM, win.xM + win.widthM);
        const y1 = Math.min(w.heightM, win.yM + win.heightM);
        return { x0, y0, x1, y1 };
      })
      .filter((r) => r.x1 > r.x0 + 1e-7 && r.y1 > r.y0 + 1e-7);

    const windowDeductionSqM = rectUnionArea(clipped);
    const netSqM = Math.max(0, grossSqM - windowDeductionSqM);

    return {
      id: w.id,
      label: w.label,
      widthM: w.widthM,
      heightM: w.heightM,
      grossSqM: roundTo(grossSqM, 6),
      windowDeductionSqM: roundTo(windowDeductionSqM, 6),
      netSqM: roundTo(netSqM, 6),
      outlets: w.outlets,
      clippedWindows: clipped.map((r) => ({
        xM: r.x0,
        yM: r.y0,
        widthM: r.x1 - r.x0,
        heightM: r.y1 - r.y0,
      })),
    };
  });

  const grossAreaSqM = wallSummaries.reduce((s, w) => s + w.grossSqM, 0);
  const windowDeductionSqM = wallSummaries.reduce((s, w) => s + w.windowDeductionSqM, 0);
  const netBeforeManual = wallSummaries.reduce((s, w) => s + w.netSqM, 0);
  const netAreaSqM = Math.max(0, netBeforeManual - input.manualExclusionsSqM);

  const targetAreaSqM = netAreaSqM * (1 + input.allowancePct / 100);
  const sheetsNeeded = safeCeil(targetAreaSqM / input.sheetCoverageSqM);
  const packs = safeCeil(sheetsNeeded / input.sheetsPerPack);
  const purchasedSheets = packs * input.sheetsPerPack;
  const totalOutlets = input.walls.reduce((s, w) => s + w.outlets, 0);

  return {
    wallSummaries,
    grossAreaSqM: roundTo(grossAreaSqM, 6),
    windowDeductionSqM: roundTo(windowDeductionSqM, 6),
    netAreaSqM: roundTo(netAreaSqM, 6),
    targetAreaSqM: roundTo(targetAreaSqM, 6),
    sheetsNeeded,
    packs,
    purchasedSheets,
    totalOutlets,
    totalCost: roundTo(packs * input.pricePerPack, 2),
  };
}

// ============================================================================
// TOOL 09: Tile Adhesive Calculator
// ============================================================================

export interface AdhesiveCalcInput {
  areaSqM: number;
  rateMode: 'kg-per-m2' | 'm2-per-bag';
  kgPerSqM: number;
  sqMPerBag: number;
  bagWeightKg: number;
  allowancePct: number;
  pricePerBag: number;
  productLabel: string;
}

export interface AdhesiveCalcResult {
  effectiveKgPerSqM: number;
  effectiveSqMPerBag: number;
  baseMassKg: number;
  requiredMassKg: number;
  bags: number;
  purchasedMassKg: number;
  spareMassKg: number;
  totalCost: number;
}

export function calculateAdhesive(input: AdhesiveCalcInput): AdhesiveCalcResult {
  const effectiveKgPerSqM =
    input.rateMode === 'kg-per-m2' ? input.kgPerSqM : input.bagWeightKg / input.sqMPerBag;
  const effectiveSqMPerBag =
    input.rateMode === 'm2-per-bag' ? input.sqMPerBag : input.bagWeightKg / input.kgPerSqM;

  const baseMassKg = input.areaSqM * effectiveKgPerSqM;
  const requiredMassKg = baseMassKg * (1 + input.allowancePct / 100);
  const bags = safeCeil(requiredMassKg / input.bagWeightKg);
  const purchasedMassKg = bags * input.bagWeightKg;
  const spareMassKg = Math.max(0, purchasedMassKg - requiredMassKg);

  return {
    effectiveKgPerSqM: roundTo(effectiveKgPerSqM, 4),
    effectiveSqMPerBag: roundTo(effectiveSqMPerBag, 4),
    baseMassKg: roundTo(baseMassKg, 4),
    requiredMassKg: roundTo(requiredMassKg, 4),
    bags,
    purchasedMassKg: roundTo(purchasedMassKg, 4),
    spareMassKg: roundTo(spareMassKg, 4),
    totalCost: roundTo(bags * input.pricePerBag, 2),
  };
}

// ============================================================================
// TOOL 17: Tile Cost Calculator
// ============================================================================

export interface TileCostInput {
  surfaceArea: number; // in display units (sq ft or m²)
  tileBoxes: number;
  pricePerBox: number;
  groutPacks: number;
  pricePerGroutPack: number;
  adhesiveBags: number;
  pricePerAdhesiveBag: number;
  trimCost: number;
  membraneAndExtras: number;
  laborRatePerArea: number;
}

export interface TileCostResult {
  tileTotal: number;
  groutTotal: number;
  adhesiveTotal: number;
  trimTotal: number;
  extrasTotal: number;
  materialSubtotal: number;
  laborTotal: number;
  grandTotal: number;
  costPerArea: number;
  unpricedItems: string[];
}

export function calculateTileCost(input: TileCostInput): TileCostResult {
  const tileTotal = roundTo(input.tileBoxes * input.pricePerBox, 2);
  const groutTotal = roundTo(input.groutPacks * input.pricePerGroutPack, 2);
  const adhesiveTotal = roundTo(input.adhesiveBags * input.pricePerAdhesiveBag, 2);
  const trimTotal = roundTo(input.trimCost, 2);
  const extrasTotal = roundTo(input.membraneAndExtras, 2);
  const materialSubtotal = roundTo(tileTotal + groutTotal + adhesiveTotal + trimTotal + extrasTotal, 2);
  const laborTotal = roundTo(input.surfaceArea * input.laborRatePerArea, 2);
  const grandTotal = roundTo(materialSubtotal + laborTotal, 2);
  const costPerArea = input.surfaceArea > 0 ? roundTo(grandTotal / input.surfaceArea, 2) : 0;

  const unpricedItems: string[] = [];
  if (input.tileBoxes > 0 && input.pricePerBox === 0) unpricedItems.push('Tile boxes ($0 price)');
  if (input.groutPacks > 0 && input.pricePerGroutPack === 0) unpricedItems.push('Grout packs ($0 price)');
  if (input.adhesiveBags > 0 && input.pricePerAdhesiveBag === 0) unpricedItems.push('Adhesive bags ($0 price)');

  return {
    tileTotal,
    groutTotal,
    adhesiveTotal,
    trimTotal,
    extrasTotal,
    materialSubtotal,
    laborTotal,
    grandTotal,
    costPerArea,
    unpricedItems,
  };
}
