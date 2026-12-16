import test from 'node:test';
import assert from 'node:assert/strict';
import {
  toMm,
  fromMm,
  toSqM,
  fromSqM,
  parseNumberOrFraction,
  safeCeil,
  convertLengthString,
} from '../src/lib/units';
import { calculatePlankLayout, calculateWasteOptimizer } from '../src/engines/plankEngines';
import {
  calculateFlooringBoxes,
  calculateLaminate,
  calculateVinylComparison,
  calculateHardwoodMixedWidths,
  calculateFlooringCost,
  calculateMultiRoom,
} from '../src/engines/flooringOrderEngines';
import {
  calculateTiles,
  calculateGrout,
  calculateBacksplash,
  calculateAdhesive,
  calculateTileCost,
} from '../src/engines/tileCalcEngines';
import {
  calculateTileLayout,
  calculateHerringbone,
  calculateHexagonLayout,
  calculateSubwayLayout,
  generateTilePattern,
} from '../src/engines/tileGeometryEngines';
import {
  calculateCarpet,
  calculateStairCarpet,
  calculateFloorLeveling,
  calculateSkirting,
  calculateCarpetRoll,
  calculateSheetVinyl,
} from '../src/engines/carpetFinishingEngines';
import {
  DEFAULT_PRODUCTION_ORIGIN,
  getAllIndexablePaths,
  getRouteSeoMeta,
  resolveSiteOrigin,
  validatePublicSiteUrl,
} from '../src/lib/siteConfig';

test('Units & parsing: fractions, feet+inches, boundaries, rejection', () => {
  assert.equal(parseNumberOrFraction('1/4').value, 0.25);
  assert.equal(parseNumberOrFraction('1 1/2').value, 1.5);
  assert.equal(parseNumberOrFraction('12-1/2').value, 12.5);
  assert.equal(parseNumberOrFraction("12' 6\"", { allowFeetInches: true }).value, 12.5);
  assert.equal(parseNumberOrFraction('').ok, false);
  assert.equal(parseNumberOrFraction('1/0').ok, false);
  assert.equal(parseNumberOrFraction('-3').ok, false);
  assert.equal(parseNumberOrFraction('0', { allowZero: false }).ok, false);
  assert.equal(parseNumberOrFraction('0', { allowZero: true }).ok, true);

  assert.equal(safeCeil(198 / 22), 9);
  assert.equal(safeCeil(198.01 / 22), 10);
  assert.equal(convertLengthString('12', 'ft', 'm', 4), '3.6576');
  assert.ok(Math.abs(fromMm(toMm(12, 'ft'), 'in') - 144) < 1e-6);
});

test('Tool 01: Flooring Layout Planner worked example (12x10 ft, 48x6 in, 1/3 stagger)', () => {
  const res = calculatePlankLayout({
    roomLengthMm: toMm(12, 'ft'),
    roomWidthMm: toMm(10, 'ft'),
    hasCutout: false,
    cutoutLengthMm: 0,
    cutoutWidthMm: 0,
    plankLengthMm: toMm(48, 'in'),
    plankWidthMm: toMm(6, 'in'),
    direction: 'along-length',
    stagger: '1/3',
    gapMm: 0,
    minStarterMm: 0,
    minJointSepMm: 0,
    minReusableMm: 0,
    kerfMm: 0,
    reservePct: 0,
    packCount: 10,
    pricePerBox: 45,
  });

  assert.equal(res.primary.rowCount, 20);
  assert.ok(Math.abs(fromSqM(res.primary.installedAreaSqM, 'sq_ft') - 120) < 1e-4);
  assert.equal(res.primary.stockPlanks, 60);
  assert.equal(res.primary.boxes, 6);
  assert.ok(Math.abs(res.primary.unusedAreaSqM) < 1e-5);

  // Boundary check: room just 1 in longer than 1 plank creates cut, not extra row
  const boundary = calculatePlankLayout({
    roomLengthMm: toMm(49, 'in'),
    roomWidthMm: toMm(12, 'in'),
    hasCutout: false,
    cutoutLengthMm: 0,
    cutoutWidthMm: 0,
    plankLengthMm: toMm(48, 'in'),
    plankWidthMm: toMm(6, 'in'),
    direction: 'along-length',
    stagger: '1/2',
    gapMm: 0,
    minStarterMm: 0,
    minJointSepMm: 0,
    minReusableMm: 0,
    kerfMm: 0,
    reservePct: 0,
    packCount: 10,
    pricePerBox: 40,
  });
  assert.equal(boundary.primary.rowCount, 2);
  assert.equal(boundary.primary.rows[0].pieces.length, 2);
});

test('Tool 02: Flooring Calculator worked example & boundary', () => {
  const res = calculateFlooringBoxes({
    mode: 'dimensions',
    roomLengthM: fromMm(toMm(15, 'ft'), 'm'),
    roomWidthM: fromMm(toMm(12, 'ft'), 'm'),
    knownAreaSqM: 0,
    exclusionAreaSqM: 0,
    cartonCoverageSqM: toSqM(22, 'sq_ft'),
    allowancePct: 10,
    pricingMode: 'per-carton',
    priceValue: 48,
  });
  assert.ok(Math.abs(fromSqM(res.netAreaSqM, 'sq_ft') - 180) < 1e-4);
  assert.ok(Math.abs(fromSqM(res.targetAreaSqM, 'sq_ft') - 198) < 1e-4);
  assert.equal(res.cartons, 9);
  assert.equal(res.totalCost, 432);

  // 198.01 sq ft target at 22 per box => 10 cartons
  const over = calculateFlooringBoxes({
    mode: 'known-area',
    roomLengthM: 0,
    roomWidthM: 0,
    knownAreaSqM: toSqM(198.01, 'sq_ft'),
    exclusionAreaSqM: 0,
    cartonCoverageSqM: toSqM(22, 'sq_ft'),
    allowancePct: 0,
    pricingMode: 'per-carton',
    priceValue: 48,
  });
  assert.equal(over.cartons, 10);
});

test('Tool 03: Tile Calculator worked example', () => {
  const res = calculateTiles({
    surfaceType: 'floor',
    surfaceLengthMm: toMm(12, 'ft'),
    surfaceWidthMm: toMm(10, 'ft'),
    openingsAreaSqM: 0,
    tileLengthMm: toMm(12, 'in'),
    tileWidthMm: toMm(12, 'in'),
    jointMm: 0,
    reservePct: 10,
    tilesPerBox: 10,
    pricingMode: 'per-tile',
    priceValue: 3,
  });
  assert.ok(Math.abs(fromSqM(res.netAreaSqM, 'sq_ft') - 120) < 1e-4);
  assert.equal(res.activeBaseTiles, 120);
  assert.equal(res.targetTiles, 132);
  assert.equal(res.boxes, 14);
  assert.equal(res.purchasedTiles, 140);
  assert.equal(res.totalCost, 420);
});

test('Tool 04: Grout Calculator worked example & zero-width warning', () => {
  const res = calculateGrout({
    mode: 'formula',
    tiledAreaSqM: 10,
    tileAMm: 300,
    tileBMm: 300,
    jointDepthMm: 8,
    jointWidthMm: 3,
    consumptionFactorF: 1.6,
    directCoverageSqMPerPack: 5,
    extraPct: 0,
    packWeightKg: 2,
    pricePerPack: 18,
  });
  assert.equal(res.rateKgPerSqM, 0.256);
  assert.equal(res.totalMassKg, 2.56);
  assert.equal(res.packs, 2);

  const zeroJoint = calculateGrout({
    mode: 'formula',
    tiledAreaSqM: 10,
    tileAMm: 300,
    tileBMm: 300,
    jointDepthMm: 8,
    jointWidthMm: 0,
    consumptionFactorF: 1.6,
    directCoverageSqMPerPack: 5,
    extraPct: 0,
    packWeightKg: 2,
    pricePerPack: 18,
  });
  assert.equal(zeroJoint.totalMassKg, 0);
  assert.equal(zeroJoint.warnings.length, 1);
});

test('Tool 05: Tile Layout Planner worked example (310x240 cm, 30 cm tile)', () => {
  const res = calculateTileLayout({
    surfaceWidthMm: 3100,
    surfaceHeightMm: 2400,
    tileWidthMm: 300,
    tileHeightMm: 300,
    jointMm: 0,
    clearanceMm: 0,
    originModeX: 'centered-tile',
    originModeY: 'wall-start',
    customOffsetXMm: 0,
    customOffsetYMm: 0,
    minEdgeCutMm: 50,
  });
  assert.equal(res.selected.fullTiles, 72);
  assert.equal(res.selected.cutPieces, 16);
  assert.equal(res.selected.leftEdgeMm, 200);
  assert.equal(res.selected.rightEdgeMm, 200);
  assert.equal(res.selected.topEdgeMm, 300);
  assert.equal(res.selected.bottomEdgeMm, 300);
  assert.equal(res.selected.narrowCount, 0);

  const wallStart = res.comparisons.find((c) => c.modeX === 'wall-start' && c.modeY === 'wall-start')!;
  assert.equal(wallStart.rightEdgeMm, 100);
  assert.equal(wallStart.cutPieces, 8);
});

test('Tool 06: Carpet Calculator worked example (5x4 m, 3 m roll)', () => {
  const res = calculateCarpet({
    roomLengthM: 4,
    roomWidthM: 5,
    rollWidthM: 3,
    runDirection: 'along-length',
    allowRotation: false,
    trimPerDropM: 0,
    patternRepeatM: 0,
    sellingIncrementM: 0,
    pricePerSqM: 15,
  });
  assert.equal(res.primary.drops, 2);
  assert.equal(res.primary.seams, 1);
  assert.equal(res.primary.linearLengthM, 8);
  assert.equal(res.primary.billedAreaSqM, 24);
  assert.equal(res.primary.cost, 360);
});

test('Tool 07: Stair Carpet Calculator worked example', () => {
  const res = calculateStairCarpet({
    runnerWidthM: 0.8,
    pricePerSqM: 40,
    flights: [
      {
        label: 'Main flight',
        treadCount: 12,
        treadDepthM: 0.25,
        riserCount: 13,
        riserHeightM: 0.18,
        perStepReturnM: 0,
        landingRunM: 1,
        extraLengthM: 0.16,
      },
    ],
  });
  assert.equal(res.totalRunnerLengthM, 6.5);
  assert.equal(res.totalAreaSqM, 5.2);
});

test('Tool 08: Backsplash Calculator worked example + overlapping window union', () => {
  const res = calculateBacksplash({
    walls: [
      { id: 'w1', label: 'Sink run', widthM: fromMm(toMm(8, 'ft'), 'm'), heightM: fromMm(toMm(2, 'ft'), 'm'), outlets: 2 },
      { id: 'w2', label: 'Side run', widthM: fromMm(toMm(4, 'ft'), 'm'), heightM: fromMm(toMm(2, 'ft'), 'm'), outlets: 1 },
    ],
    windows: [
      { id: 'win1', wallId: 'w1', xM: 0.5, yM: 0, widthM: fromMm(toMm(2, 'ft'), 'm'), heightM: fromMm(toMm(2, 'ft'), 'm') },
    ],
    manualExclusionsSqM: 0,
    sheetCoverageSqM: toSqM(1, 'sq_ft'),
    allowancePct: 10,
    sheetsPerPack: 10,
    pricePerPack: 65,
  });
  assert.ok(Math.abs(fromSqM(res.netAreaSqM, 'sq_ft') - 20) < 1e-4);
  assert.equal(res.sheetsNeeded, 22);
  assert.equal(res.packs, 3);
  assert.equal(res.totalOutlets, 3);

  // Identical overlapping window must not double deduct
  const overlap = calculateBacksplash({
    walls: [{ id: 'w1', label: 'Wall', widthM: 4, heightM: 1, outlets: 0 }],
    windows: [
      { id: 'a', wallId: 'w1', xM: 1, yM: 0, widthM: 1, heightM: 1 },
      { id: 'b', wallId: 'w1', xM: 1, yM: 0, widthM: 1, heightM: 1 },
    ],
    manualExclusionsSqM: 0,
    sheetCoverageSqM: 1,
    allowancePct: 0,
    sheetsPerPack: 1,
    pricePerPack: 10,
  });
  assert.equal(overlap.netAreaSqM, 3);
});

test('Tool 09: Tile Adhesive Calculator worked example + mode equivalence', () => {
  const res = calculateAdhesive({
    areaSqM: 18,
    rateMode: 'kg-per-m2',
    kgPerSqM: 4,
    sqMPerBag: 5,
    bagWeightKg: 20,
    allowancePct: 5,
    pricePerBag: 21,
    productLabel: 'Standard thinset',
  });
  assert.equal(res.requiredMassKg, 75.6);
  assert.equal(res.bags, 4);
  assert.equal(res.spareMassKg, 4.4);
  assert.equal(res.totalCost, 84);

  const equiv = calculateAdhesive({
    areaSqM: 18,
    rateMode: 'm2-per-bag',
    kgPerSqM: 4,
    sqMPerBag: 5,
    bagWeightKg: 20,
    allowancePct: 5,
    pricePerBag: 21,
    productLabel: 'Standard thinset',
  });
  assert.equal(equiv.effectiveKgPerSqM, 4);
  assert.equal(equiv.bags, 4);
});

test('Tool 10: Herringbone Tile Planner worked example & exact area conservation', () => {
  const res = calculateHerringbone({
    roomWidthMm: 4000,
    roomHeightMm: 3000,
    tileLengthMm: 400,
    tileWidthMm: 100,
    jointMm: 0,
    angleDeg: 45,
    centerlineOffsetMm: 0,
    minCutRatio: 0.25,
    reservePct: 10,
  });
  assert.equal(res.isValidModule, true);
  assert.equal(res.moduleRatio, 4);
  assert.equal(res.surfaceAreaSqM, 12);
  assert.equal(res.areaEquivalents, 300);
  assert.equal(res.areaBudgetWithReserve, 330);
  assert.ok(Math.abs(res.clippedTotalAreaSqM - 12) < 1e-4);
});

test('Tool 11: Hexagon Tile Planner worked example & orientation area equality', () => {
  const flat = calculateHexagonLayout({
    measureMode: 'side',
    measureValueMm: 100,
    orientation: 'flat-top',
    jointMm: 0,
    surfaceWidthMm: 1000,
    surfaceHeightMm: 1000,
    offsetXMm: 0,
    offsetYMm: 0,
  });
  assert.ok(Math.abs(flat.acrossPointsMm - 200) < 1e-6);
  assert.ok(Math.abs(flat.acrossFlatsMm - 173.20508) < 1e-4);
  assert.ok(Math.abs(flat.singleHexAreaMm2 - 25980.762) < 1e-2);
  assert.equal(flat.areaLowerBoundTiles, 39);
  assert.ok(Math.abs(flat.clippedTotalAreaSqM - 1) < 1e-4);

  const point = calculateHexagonLayout({
    measureMode: 'across-flats',
    measureValueMm: flat.acrossFlatsMm,
    orientation: 'point-top',
    jointMm: 0,
    surfaceWidthMm: 1000,
    surfaceHeightMm: 1000,
    offsetXMm: 0,
    offsetYMm: 0,
  });
  assert.ok(Math.abs(point.sideMm - 100) < 1e-5);
  assert.ok(Math.abs(point.clippedTotalAreaSqM - 1) < 1e-4);
});

test('Tool 12: Subway Tile Planner worked example (60x12 in, 6x3 in, 1/2 offset)', () => {
  const res = calculateSubwayLayout({
    wallWidthMm: toMm(60, 'in'),
    wallHeightMm: toMm(12, 'in'),
    tileLengthMm: toMm(6, 'in'),
    tileHeightMm: toMm(3, 'in'),
    jointMm: 0,
    offsetMode: '1/2',
    firstRowShiftMm: 0,
    minCutMm: 0,
  });
  assert.equal(res.rowCount, 4);
  assert.equal(res.fullTiles, 38);
  assert.equal(res.cutPieces, 4);
  assert.equal(res.stockNoReuse, 42);
});

test('Tool 13: Laminate Flooring Calculator worked example', () => {
  const res = calculateLaminate({
    mode: 'known-area',
    roomLengthM: 0,
    roomWidthM: 0,
    knownAreaSqM: 24,
    packCoverageSqM: 2.2,
    laminateReservePct: 8,
    pricePerPack: 30,
    hasAttachedPad: false,
    underlayRollCoverageSqM: 10,
    underlayReservePct: 0,
    pricePerRoll: 15,
  });
  assert.equal(res.laminateTargetSqM, 25.92);
  assert.equal(res.laminatePacks, 12);
  assert.equal(res.underlayRolls, 3);
  assert.equal(res.totalCost, 405);
});

test('Tool 14: Vinyl Flooring Calculator worked example', () => {
  const res = calculateVinylComparison({
    roomLengthM: 5,
    roomWidthM: 4,
    plankPackCoverageSqM: 2.5,
    plankReservePct: 0,
    pricePerPack: 40,
    rollWidthM: 4,
    runDirection: 'along-length',
    sheetExtraM: 0,
    pricePerLinearM: 55,
    requireSeamFree: true,
  });
  assert.equal(res.plankPacks, 8);
  assert.equal(res.plankCost, 320);
  assert.equal(res.sheetLinearM, 5);
  assert.equal(res.sheetCost, 275);
  assert.equal(res.costDifference, 45);
});

test('Tool 15: Hardwood Flooring Calculator worked example', () => {
  const res = calculateHardwoodMixedWidths({
    usableWidthAcrossMm: toMm(10, 'ft'),
    usableRunAlongMm: toMm(12, 'ft'),
    bands: [
      { label: '3 in', faceWidthMm: toMm(3, 'in'), bundleCoverageSqM: toSqM(20, 'sq_ft'), extraPct: 0, pricePerBundle: 100 },
      { label: '4 in', faceWidthMm: toMm(4, 'in'), bundleCoverageSqM: toSqM(20, 'sq_ft'), extraPct: 0, pricePerBundle: 100 },
      { label: '5 in', faceWidthMm: toMm(5, 'in'), bundleCoverageSqM: toSqM(20, 'sq_ft'), extraPct: 0, pricePerBundle: 100 },
    ],
  });
  assert.equal(res.totalRows, 30);
  assert.ok(Math.abs(fromSqM(res.byWidth[0].netFaceAreaSqM, 'sq_ft') - 30) < 1e-4);
  assert.ok(Math.abs(fromSqM(res.byWidth[1].netFaceAreaSqM, 'sq_ft') - 40) < 1e-4);
  assert.ok(Math.abs(fromSqM(res.byWidth[2].netFaceAreaSqM, 'sq_ft') - 50) < 1e-4);
});

test('Tool 16: Flooring Cost Calculator worked example', () => {
  const res = calculateFlooringCost({
    netInstalledArea: 200,
    quoteA: {
      label: 'Quote A',
      purchasedQtyArea: 220,
      materialRatePerArea: 3,
      laborRatePerArea: 2,
      removalCost: 100,
      prepCost: 0,
      deliveryCost: 40,
      fixedFees: 0,
      discount: 0,
      taxPct: 0,
      taxBasis: 'materials-only',
    },
    compareQuoteB: false,
    quoteB: {
      label: 'Quote B',
      purchasedQtyArea: 220,
      materialRatePerArea: 3,
      laborRatePerArea: 2,
      removalCost: 0,
      prepCost: 0,
      deliveryCost: 0,
      fixedFees: 0,
      discount: 0,
      taxPct: 0,
      taxBasis: 'materials-only',
    },
  });
  assert.equal(res.quoteA.materialCost, 660);
  assert.equal(res.quoteA.laborCost, 400);
  assert.equal(res.quoteA.totalCost, 1200);
  assert.equal(res.quoteA.costPerNetArea, 6);
});

test('Tool 17: Tile Cost Calculator worked example', () => {
  const res = calculateTileCost({
    surfaceArea: 100,
    tileBoxes: 11,
    pricePerBox: 25,
    groutPacks: 2,
    pricePerGroutPack: 14,
    adhesiveBags: 3,
    pricePerAdhesiveBag: 19,
    trimCost: 40,
    membraneAndExtras: 0,
    laborRatePerArea: 5,
  });
  assert.equal(res.materialSubtotal, 400);
  assert.equal(res.laborTotal, 500);
  assert.equal(res.grandTotal, 900);
  assert.equal(res.costPerArea, 9);
});

test('Tool 18: Floor Leveling Calculator worked example', () => {
  const res = calculateFloorLeveling({
    zones: [
      { id: 'z1', label: 'Shallow', areaSqM: 8, depthMm: 3 },
      { id: 'z2', label: 'Deep', areaSqM: 4, depthMm: 6 },
    ],
    yieldMode: 'liters-per-bag',
    litersPerBag: 12,
    kgPerSqMMm: 1.7,
    bagWeightKg: 20,
    reservePct: 0,
    pricePerBag: 28,
  });
  assert.equal(res.baseLiters, 48);
  assert.equal(res.weightedMeanDepthMm, 4);
  assert.equal(res.bags, 4);
});

test('Tool 19: Skirting Board Calculator worked example + 3 mm kerf sensitivity', () => {
  const zeroKerf = calculateSkirting({
    walls: [
      { id: '1', label: 'Wall A', wallLengthMm: 2400, hasDoor: false, doorOffsetMm: 0, doorWidthMm: 0 },
      { id: '2', label: 'Wall B', wallLengthMm: 2400, hasDoor: false, doorOffsetMm: 0, doorWidthMm: 0 },
      { id: '3', label: 'Wall C', wallLengthMm: 600, hasDoor: false, doorOffsetMm: 0, doorWidthMm: 0 },
      { id: '4', label: 'Wall D', wallLengthMm: 600, hasDoor: false, doorOffsetMm: 0, doorWidthMm: 0 },
    ],
    stockLengthMm: 3000,
    kerfMm: 0,
    endAllowanceMm: 0,
    jointPolicy: 'no-joints',
    pricePerBoard: 18,
  });
  assert.equal(zeroKerf.netLengthMm, 6000);
  assert.equal(zeroKerf.boardsRequired, 2);

  const kerf3 = calculateSkirting({
    walls: [
      { id: '1', label: 'Wall A', wallLengthMm: 2400, hasDoor: false, doorOffsetMm: 0, doorWidthMm: 0 },
      { id: '2', label: 'Wall B', wallLengthMm: 2400, hasDoor: false, doorOffsetMm: 0, doorWidthMm: 0 },
      { id: '3', label: 'Wall C', wallLengthMm: 600, hasDoor: false, doorOffsetMm: 0, doorWidthMm: 0 },
      { id: '4', label: 'Wall D', wallLengthMm: 600, hasDoor: false, doorOffsetMm: 0, doorWidthMm: 0 },
    ],
    stockLengthMm: 3000,
    kerfMm: 3,
    endAllowanceMm: 0,
    jointPolicy: 'no-joints',
    pricePerBoard: 18,
  });
  assert.equal(kerf3.boardsRequired, 3);
});

test('Tool 20: Carpet Roll Calculator worked example & D=d boundary', () => {
  const res = calculateCarpetRoll({
    outerDiameterMm: 500,
    coreDiameterMm: 100,
    compressedThicknessMm: 10,
    rollWidthM: 4,
    damagedEndM: 0,
  });
  assert.ok(Math.abs(res.grossLengthM - 18.8496) < 1e-3);
  assert.ok(Math.abs(res.usableAreaSqM - 75.398) < 1e-2);

  const empty = calculateCarpetRoll({
    outerDiameterMm: 100,
    coreDiameterMm: 100,
    compressedThicknessMm: 10,
    rollWidthM: 4,
    damagedEndM: 0,
  });
  assert.equal(empty.grossLengthM, 0);
});

test('Tool 21: Flooring Waste Optimizer worked example + saving case', () => {
  const res = calculateWasteOptimizer({
    stockLengthMm: 1200,
    kerfMm: 0,
    minRemnantMm: 200,
    cuts: [
      { id: 'Long', lengthMm: 800, qty: 2, edgeType: 'any' },
      { id: 'Short', lengthMm: 400, qty: 2, edgeType: 'any' },
    ],
    offcuts: [{ id: 'Inv', lengthMm: 400, qty: 2, edgeType: 'any' }],
  });
  assert.equal(res.baselineNoInventory.newPlanksUsed, 2);
  assert.equal(res.withInventory.newPlanksUsed, 2);
  assert.equal(res.stockSaved, 0);
  assert.equal(res.withInventory.reusableRemnants.length, 2);

  const saved = calculateWasteOptimizer({
    stockLengthMm: 1200,
    kerfMm: 0,
    minRemnantMm: 200,
    cuts: [{ id: 'Short', lengthMm: 400, qty: 2, edgeType: 'any' }],
    offcuts: [{ id: 'Inv', lengthMm: 400, qty: 2, edgeType: 'any' }],
  });
  assert.equal(saved.baselineNoInventory.newPlanksUsed, 1);
  assert.equal(saved.withInventory.newPlanksUsed, 0);
  assert.equal(saved.stockSaved, 1);
});

test('Tool 22: Sheet Vinyl Planner worked example + exact-width boundary', () => {
  const res = calculateSheetVinyl({
    spanM: 5.8,
    runM: 4.1,
    rollWidthM: 3,
    sideTrimM: 0,
    seamOverlapM: 0.1,
    endTrimM: 0,
    patternRepeatM: 0.5,
    sellingIncrementM: 0,
    hasForbiddenZone: false,
    forbiddenStartM: 0,
    forbiddenEndM: 0,
    pricePerLinearM: 45,
  });
  assert.equal(res.dropsCount, 2);
  assert.equal(res.effectiveSpanCoveredM, 5.9);
  assert.equal(res.dropLengthM, 4.5);
  assert.equal(res.billedLinearM, 9);
  assert.equal(res.billedAreaSqM, 27);

  const exactOne = calculateSheetVinyl({
    spanM: 3,
    runM: 4,
    rollWidthM: 3,
    sideTrimM: 0,
    seamOverlapM: 0.1,
    endTrimM: 0,
    patternRepeatM: 0,
    sellingIncrementM: 0,
    hasForbiddenZone: false,
    forbiddenStartM: 0,
    forbiddenEndM: 0,
    pricePerLinearM: 45,
  });
  assert.equal(exactOne.dropsCount, 1);
});

test('Tool 23: Tile Pattern Generator worked example (7x5 checkerboard)', () => {
  const res = generateTilePattern({
    motifSize: 2,
    motifCells: [
      ['teal', 'ivory'],
      ['ivory', 'teal'],
    ],
    palette: [
      { id: 'teal', name: 'Teal', hex: '#087B72', pricePerTile: 3 },
      { id: 'ivory', name: 'Ivory', hex: '#F3EFE6', pricePerTile: 3 },
    ],
    rotationDeg: 0,
    mirrorX: false,
    mirrorY: false,
    fieldCols: 7,
    fieldRows: 5,
    tileSizeMm: 150,
  });
  assert.equal(res.totalCells, 35);
  assert.equal(res.colorCounts.find((c) => c.id === 'teal')?.count, 18);
  assert.equal(res.colorCounts.find((c) => c.id === 'ivory')?.count, 17);
});

test('Tool 24: Multi-Room Flooring Planner worked example', () => {
  const res = calculateMultiRoom({
    poolingEnabled: true,
    rooms: [
      {
        id: 'r1',
        name: 'Study',
        netAreaSqM: toSqM(81, 'sq_ft'),
        exclusionSqM: 0,
        reservePct: 0,
        sku: 'OAK-01',
        batch: 'Lot A',
        boxCoverageSqM: toSqM(20, 'sq_ft'),
        pricePerBox: 50,
      },
      {
        id: 'r2',
        name: 'Hallway',
        netAreaSqM: toSqM(79, 'sq_ft'),
        exclusionSqM: 0,
        reservePct: 0,
        sku: 'OAK-01',
        batch: 'Lot A',
        boxCoverageSqM: toSqM(20, 'sq_ft'),
        pricePerBox: 50,
      },
    ],
  });
  assert.equal(res.totalSeparateBoxes, 9);
  assert.equal(res.totalPooledBoxes, 8);
  assert.equal(res.boxesSaved, 1);
  assert.equal(res.dollarsSaved, 50);
});

test('SEO config: centralized origin fallback, rejection rules, canonical stripping, and 39 indexable paths', () => {
  assert.equal(DEFAULT_PRODUCTION_ORIGIN, 'https://floormetric.vercel.app');
  assert.equal(resolveSiteOrigin(undefined), 'https://floormetric.vercel.app');
  assert.equal(resolveSiteOrigin(''), 'https://floormetric.vercel.app');
  assert.equal(resolveSiteOrigin('https://floormetric.vercel.app/'), 'https://floormetric.vercel.app');

  assert.equal(validatePublicSiteUrl('http://floormetric.vercel.app').valid, false);
  assert.equal(validatePublicSiteUrl('https://localhost:3000').valid, false);
  assert.equal(validatePublicSiteUrl('https://floormetric-git-main.vercel.app').valid, false);
  assert.equal(validatePublicSiteUrl('https://example.com').valid, false);

  const indexable = getAllIndexablePaths();
  assert.equal(indexable.length, 39);
  assert.equal(new Set(indexable).size, 39);

  // Query parameters, fragments, and missing trailing slashes normalize cleanly in canonicalUrl
  const prefillMeta = getRouteSeoMeta('/flooring-calculator?l=12&w=10#calculator');
  assert.equal(prefillMeta.canonicalUrl, 'https://floormetric.vercel.app/flooring-calculator/');
  assert.equal(prefillMeta.robots, 'index, follow');
  assert.equal(prefillMeta.ogImageUrl, 'https://floormetric.vercel.app/og/flooring-calculator.png');

  const notFoundMeta = getRouteSeoMeta('/non-existent-route/');
  assert.equal(notFoundMeta.is404, true);
  assert.equal(notFoundMeta.robots, 'noindex, follow');
  assert.equal(notFoundMeta.canonicalUrl, '');
  assert.equal(notFoundMeta.jsonLd, null);
});
