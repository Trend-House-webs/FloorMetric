import { nearEqual, roundTo, safeCeil } from '../lib/units';

// ============================================================================
// TOOL 06: Carpet Calculator
// ============================================================================

export interface CarpetCalcInput {
  roomLengthM: number;
  roomWidthM: number;
  rollWidthM: number;
  runDirection: 'along-length' | 'along-width';
  allowRotation: boolean;
  trimPerDropM: number;
  patternRepeatM: number;
  sellingIncrementM: number;
  pricePerSqM: number;
}

export interface CarpetDirectionPlan {
  direction: 'along-length' | 'along-width';
  spanM: number;
  runM: number;
  drops: number;
  seams: number;
  seamPositionsM: number[];
  dropLengthM: number;
  linearLengthM: number;
  billedAreaSqM: number;
  netFloorAreaSqM: number;
  unusedAreaSqM: number;
  cost: number;
}

export interface CarpetCalcResult {
  primary: CarpetDirectionPlan;
  alternate?: CarpetDirectionPlan;
}

function evaluateCarpetDirection(
  input: CarpetCalcInput,
  direction: 'along-length' | 'along-width'
): CarpetDirectionPlan {
  const spanM = direction === 'along-length' ? input.roomWidthM : input.roomLengthM;
  const runM = direction === 'along-length' ? input.roomLengthM : input.roomWidthM;

  const drops = safeCeil(spanM / input.rollWidthM);
  const seams = Math.max(0, drops - 1);
  const seamPositionsM: number[] = [];
  for (let i = 1; i < drops; i++) {
    seamPositionsM.push(roundTo(i * input.rollWidthM, 3));
  }

  const trimmedDrop = runM + input.trimPerDropM;
  const dropLengthM =
    input.patternRepeatM > 1e-7
      ? safeCeil(trimmedDrop / input.patternRepeatM) * input.patternRepeatM
      : trimmedDrop;

  const rawLinear = drops * dropLengthM;
  const linearLengthM =
    input.sellingIncrementM > 1e-7
      ? safeCeil(rawLinear / input.sellingIncrementM) * input.sellingIncrementM
      : rawLinear;

  const billedAreaSqM = linearLengthM * input.rollWidthM;
  const netFloorAreaSqM = input.roomLengthM * input.roomWidthM;
  const unusedAreaSqM = Math.max(0, billedAreaSqM - netFloorAreaSqM);

  return {
    direction,
    spanM: roundTo(spanM, 4),
    runM: roundTo(runM, 4),
    drops,
    seams,
    seamPositionsM,
    dropLengthM: roundTo(dropLengthM, 4),
    linearLengthM: roundTo(linearLengthM, 4),
    billedAreaSqM: roundTo(billedAreaSqM, 4),
    netFloorAreaSqM: roundTo(netFloorAreaSqM, 4),
    unusedAreaSqM: roundTo(unusedAreaSqM, 4),
    cost: roundTo(billedAreaSqM * input.pricePerSqM, 2),
  };
}

export function calculateCarpet(input: CarpetCalcInput): CarpetCalcResult {
  const primary = evaluateCarpetDirection(input, input.runDirection);
  const altDir = input.runDirection === 'along-length' ? 'along-width' : 'along-length';
  const alternate = input.allowRotation ? evaluateCarpetDirection(input, altDir) : undefined;
  return { primary, alternate };
}

// ============================================================================
// TOOL 07: Stair Carpet Calculator
// ============================================================================

export interface StairFlightInput {
  label: string;
  treadCount: number;
  treadDepthM: number;
  riserCount: number;
  riserHeightM: number;
  perStepReturnM: number;
  landingRunM: number;
  extraLengthM: number;
}

export interface StairCarpetInput {
  runnerWidthM: number;
  pricePerSqM: number;
  flights: StairFlightInput[];
}

export interface StairFlightSummary {
  label: string;
  treadLengthM: number;
  riserLengthM: number;
  returnLengthM: number;
  stairRunM: number;
  landingRunM: number;
  extraLengthM: number;
  flightTotalM: number;
}

export interface StairCarpetResult {
  flightSummaries: StairFlightSummary[];
  totalStairRunM: number;
  totalLandingAndExtraM: number;
  totalRunnerLengthM: number;
  totalAreaSqM: number;
  totalCost: number;
}

export function calculateStairCarpet(input: StairCarpetInput): StairCarpetResult {
  const flightSummaries: StairFlightSummary[] = input.flights.map((f) => {
    const treadLengthM = f.treadCount * f.treadDepthM;
    const riserLengthM = f.riserCount * f.riserHeightM;
    const returnLengthM = f.treadCount * f.perStepReturnM;
    const stairRunM = treadLengthM + riserLengthM + returnLengthM;
    const flightTotalM = stairRunM + f.landingRunM + f.extraLengthM;
    return {
      label: f.label,
      treadLengthM: roundTo(treadLengthM, 4),
      riserLengthM: roundTo(riserLengthM, 4),
      returnLengthM: roundTo(returnLengthM, 4),
      stairRunM: roundTo(stairRunM, 4),
      landingRunM: roundTo(f.landingRunM, 4),
      extraLengthM: roundTo(f.extraLengthM, 4),
      flightTotalM: roundTo(flightTotalM, 4),
    };
  });

  const totalStairRunM = roundTo(flightSummaries.reduce((s, f) => s + f.stairRunM, 0), 4);
  const totalLandingAndExtraM = roundTo(
    flightSummaries.reduce((s, f) => s + f.landingRunM + f.extraLengthM, 0),
    4
  );
  const totalRunnerLengthM = roundTo(totalStairRunM + totalLandingAndExtraM, 4);
  const totalAreaSqM = roundTo(totalRunnerLengthM * input.runnerWidthM, 4);

  return {
    flightSummaries,
    totalStairRunM,
    totalLandingAndExtraM,
    totalRunnerLengthM,
    totalAreaSqM,
    totalCost: roundTo(totalAreaSqM * input.pricePerSqM, 2),
  };
}

// ============================================================================
// TOOL 18: Floor Leveling Calculator
// ============================================================================

export interface LevelingZone {
  id: string;
  label: string;
  areaSqM: number;
  depthMm: number;
}

export interface FloorLevelingInput {
  zones: LevelingZone[];
  yieldMode: 'liters-per-bag' | 'kg-per-m2-mm';
  litersPerBag: number;
  kgPerSqMMm: number;
  bagWeightKg: number;
  reservePct: number;
  pricePerBag: number;
}

export interface FloorLevelingResult {
  totalAreaSqM: number;
  weightedMeanDepthMm: number;
  baseLiters: number;
  targetLiters: number;
  requiredMassKg: number;
  bags: number;
  purchasedLiters: number;
  totalCost: number;
  zoneVolumes: { label: string; areaSqM: number; depthMm: number; liters: number }[];
}

export function calculateFloorLeveling(input: FloorLevelingInput): FloorLevelingResult {
  const zoneVolumes = input.zones.map((z) => ({
    label: z.label,
    areaSqM: roundTo(z.areaSqM, 4),
    depthMm: roundTo(z.depthMm, 2),
    liters: roundTo(z.areaSqM * z.depthMm, 4),
  }));

  const totalAreaSqM = input.zones.reduce((s, z) => s + z.areaSqM, 0);
  const baseLiters = input.zones.reduce((s, z) => s + z.areaSqM * z.depthMm, 0);
  const weightedMeanDepthMm = totalAreaSqM > 0 ? baseLiters / totalAreaSqM : 0;
  const targetLiters = baseLiters * (1 + input.reservePct / 100);

  let bags = 0;
  let requiredMassKg = 0;
  let purchasedLiters = 0;

  if (input.yieldMode === 'liters-per-bag') {
    bags = targetLiters <= 1e-9 ? 0 : safeCeil(targetLiters / input.litersPerBag);
    purchasedLiters = bags * input.litersPerBag;
    requiredMassKg = bags * input.bagWeightKg;
  } else {
    requiredMassKg = targetLiters * input.kgPerSqMMm;
    bags = requiredMassKg <= 1e-9 ? 0 : safeCeil(requiredMassKg / input.bagWeightKg);
    const bagLiters = input.bagWeightKg / input.kgPerSqMMm;
    purchasedLiters = bags * bagLiters;
  }

  return {
    totalAreaSqM: roundTo(totalAreaSqM, 4),
    weightedMeanDepthMm: roundTo(weightedMeanDepthMm, 3),
    baseLiters: roundTo(baseLiters, 3),
    targetLiters: roundTo(targetLiters, 3),
    requiredMassKg: roundTo(requiredMassKg, 3),
    bags,
    purchasedLiters: roundTo(purchasedLiters, 3),
    totalCost: roundTo(bags * input.pricePerBag, 2),
    zoneVolumes,
  };
}

// ============================================================================
// TOOL 19: Skirting Board Calculator
// ============================================================================

export interface SkirtingWallSpec {
  id: string;
  label: string;
  wallLengthMm: number;
  hasDoor: boolean;
  doorOffsetMm: number;
  doorWidthMm: number;
}

export interface SkirtingInput {
  walls: SkirtingWallSpec[];
  stockLengthMm: number;
  kerfMm: number;
  endAllowanceMm: number;
  jointPolicy: 'no-joints' | 'allow-joints';
  pricePerBoard: number;
}

export interface SkirtingSegment {
  id: string;
  wallLabel: string;
  netLengthMm: number;
  cutLengthMm: number;
  oversizedWithoutJoints: boolean;
}

export interface SkirtingBoardPlan {
  boardNumber: number;
  cuts: { label: string; cutLengthMm: number; kerfMm: number }[];
  usedMm: number;
  leftoverMm: number;
}

export interface SkirtingResult {
  segments: SkirtingSegment[];
  netLengthMm: number;
  totalCutLengthMm: number;
  boardsRequired: number;
  boardPlans: SkirtingBoardPlan[];
  totalLeftoverMm: number;
  totalCost: number;
  impossibleRuns: string[];
}

export function calculateSkirting(input: SkirtingInput): SkirtingResult {
  const segments: SkirtingSegment[] = [];
  const impossibleRuns: string[] = [];

  for (const w of input.walls) {
    if (!w.hasDoor || w.doorWidthMm <= 0) {
      const cutLen = w.wallLengthMm + input.endAllowanceMm;
      segments.push({
        id: `${w.id}-1`,
        wallLabel: w.label,
        netLengthMm: roundTo(w.wallLengthMm, 2),
        cutLengthMm: roundTo(cutLen, 2),
        oversizedWithoutJoints: input.jointPolicy === 'no-joints' && cutLen > input.stockLengthMm + 1e-5,
      });
    } else {
      const leftLen = Math.max(0, w.doorOffsetMm);
      const rightLen = Math.max(0, w.wallLengthMm - (w.doorOffsetMm + w.doorWidthMm));
      if (leftLen > 1e-4) {
        const cutLen = leftLen + input.endAllowanceMm;
        segments.push({
          id: `${w.id}-L`,
          wallLabel: `${w.label} (left)`,
          netLengthMm: roundTo(leftLen, 2),
          cutLengthMm: roundTo(cutLen, 2),
          oversizedWithoutJoints: input.jointPolicy === 'no-joints' && cutLen > input.stockLengthMm + 1e-5,
        });
      }
      if (rightLen > 1e-4) {
        const cutLen = rightLen + input.endAllowanceMm;
        segments.push({
          id: `${w.id}-R`,
          wallLabel: `${w.label} (right)`,
          netLengthMm: roundTo(rightLen, 2),
          cutLengthMm: roundTo(cutLen, 2),
          oversizedWithoutJoints: input.jointPolicy === 'no-joints' && cutLen > input.stockLengthMm + 1e-5,
        });
      }
    }
  }

  // Expand pieces for packing
  const piecesToPack: { label: string; cutLengthMm: number }[] = [];
  for (const seg of segments) {
    if (seg.oversizedWithoutJoints) {
      impossibleRuns.push(
        `${seg.wallLabel} (${roundTo(seg.cutLengthMm / 1000, 3)} m) exceeds ${roundTo(input.stockLengthMm / 1000, 3)} m stock without scarf joints.`
      );
      continue;
    }
    if (input.jointPolicy === 'allow-joints' && seg.cutLengthMm > input.stockLengthMm + 1e-5) {
      let rem = seg.cutLengthMm;
      let part = 1;
      while (rem > 1e-5) {
        const chunk = Math.min(rem, input.stockLengthMm);
        piecesToPack.push({ label: `${seg.wallLabel} pt ${part++}`, cutLengthMm: roundTo(chunk, 3) });
        rem -= chunk;
      }
    } else {
      piecesToPack.push({ label: seg.wallLabel, cutLengthMm: seg.cutLengthMm });
    }
  }

  piecesToPack.sort((a, b) => b.cutLengthMm - a.cutLengthMm);

  interface WorkingStock {
    boardNumber: number;
    remainingMm: number;
    cuts: { label: string; cutLengthMm: number; kerfMm: number }[];
  }
  const boards: WorkingStock[] = [];

  for (const p of piecesToPack) {
    // Best-fit decreasing: smallest remaining board where piece fits
    let bestBoard: WorkingStock | null = null;
    for (const b of boards) {
      const kerfNeeded = b.cuts.length > 0 ? input.kerfMm : 0;
      if (b.remainingMm + 1e-6 >= p.cutLengthMm + kerfNeeded) {
        if (!bestBoard || b.remainingMm < bestBoard.remainingMm) {
          bestBoard = b;
        }
      }
    }
    if (!bestBoard) {
      bestBoard = {
        boardNumber: boards.length + 1,
        remainingMm: input.stockLengthMm,
        cuts: [],
      };
      boards.push(bestBoard);
    }

    const kerfUsed = bestBoard.cuts.length > 0 ? input.kerfMm : 0;
    bestBoard.cuts.push({ label: p.label, cutLengthMm: p.cutLengthMm, kerfMm: kerfUsed });
    bestBoard.remainingMm = roundTo(Math.max(0, bestBoard.remainingMm - p.cutLengthMm - kerfUsed), 3);
  }

  const boardPlans: SkirtingBoardPlan[] = boards.map((b) => ({
    boardNumber: b.boardNumber,
    cuts: b.cuts,
    usedMm: roundTo(input.stockLengthMm - b.remainingMm, 2),
    leftoverMm: roundTo(b.remainingMm, 2),
  }));

  const netLengthMm = segments.reduce((s, x) => s + x.netLengthMm, 0);
  const totalCutLengthMm = segments.reduce((s, x) => s + x.cutLengthMm, 0);
  const totalLeftoverMm = boardPlans.reduce((s, b) => s + b.leftoverMm, 0);

  return {
    segments,
    netLengthMm: roundTo(netLengthMm, 2),
    totalCutLengthMm: roundTo(totalCutLengthMm, 2),
    boardsRequired: boardPlans.length,
    boardPlans,
    totalLeftoverMm: roundTo(totalLeftoverMm, 2),
    totalCost: roundTo(boardPlans.length * input.pricePerBoard, 2),
    impossibleRuns,
  };
}

// ============================================================================
// TOOL 20: Carpet Roll Calculator
// ============================================================================

export interface CarpetRollInput {
  outerDiameterMm: number;
  coreDiameterMm: number;
  compressedThicknessMm: number;
  rollWidthM: number;
  damagedEndM: number;
}

export interface CarpetRollResult {
  grossLengthM: number;
  netLengthM: number;
  usableAreaSqM: number;
  lowBoundLengthM: number;  // +10% thickness
  highBoundLengthM: number; // -10% thickness
  wrapCountApprox: number;
}

export function calculateCarpetRoll(input: CarpetRollInput): CarpetRollResult {
  const { outerDiameterMm: D, coreDiameterMm: d, compressedThicknessMm: t, rollWidthM, damagedEndM } = input;
  const grossMm = nearEqual(D, d, 1e-6) ? 0 : (Math.PI * (D * D - d * d)) / (4 * t);
  const grossLengthM = grossMm / 1000;
  const netLengthM = Math.max(0, grossLengthM - damagedEndM);
  const usableAreaSqM = netLengthM * rollWidthM;

  const lowGrossM = (Math.PI * (D * D - d * d)) / (4 * (t * 1.1)) / 1000;
  const highGrossM = (Math.PI * (D * D - d * d)) / (4 * (t * 0.9)) / 1000;

  return {
    grossLengthM: roundTo(grossLengthM, 4),
    netLengthM: roundTo(netLengthM, 4),
    usableAreaSqM: roundTo(usableAreaSqM, 4),
    lowBoundLengthM: roundTo(Math.max(0, lowGrossM - damagedEndM), 2),
    highBoundLengthM: roundTo(Math.max(0, highGrossM - damagedEndM), 2),
    wrapCountApprox: roundTo((D - d) / (2 * t), 1),
  };
}

// ============================================================================
// TOOL 22: Sheet Vinyl Planner
// ============================================================================

export interface SheetVinylInput {
  spanM: number;
  runM: number;
  rollWidthM: number;
  sideTrimM: number;
  seamOverlapM: number;
  endTrimM: number;
  patternRepeatM: number;
  sellingIncrementM: number;
  hasForbiddenZone: boolean;
  forbiddenStartM: number;
  forbiddenEndM: number;
  pricePerLinearM: number;
}

export interface SheetDropInfo {
  dropNumber: number;
  startSpanM: number;
  endSpanM: number;
  overlapWithPrevM: number;
  cutLengthM: number;
}

export interface SheetVinylResult {
  usableSheetWidthM: number;
  effectiveStepM: number;
  dropsCount: number;
  effectiveSpanCoveredM: number;
  seamCentersM: number[];
  forbiddenSeamHits: number[];
  dropLengthM: number;
  billedLinearM: number;
  billedAreaSqM: number;
  netRoomAreaSqM: number;
  totalCost: number;
  drops: SheetDropInfo[];
}

export function calculateSheetVinyl(input: SheetVinylInput): SheetVinylResult {
  const usableW = input.rollWidthM - input.sideTrimM;
  const stepW = usableW - input.seamOverlapM;

  let dropsCount = 1;
  if (input.spanM > usableW + 1e-6) {
    dropsCount = 1 + safeCeil((input.spanM - usableW) / stepW);
  }

  const effectiveSpanCoveredM = usableW + (dropsCount - 1) * stepW;
  const rawDrop = input.runM + input.endTrimM;
  const dropLengthM =
    input.patternRepeatM > 1e-7
      ? safeCeil(rawDrop / input.patternRepeatM) * input.patternRepeatM
      : rawDrop;

  const rawLinear = dropsCount * dropLengthM;
  const billedLinearM =
    input.sellingIncrementM > 1e-7
      ? safeCeil(rawLinear / input.sellingIncrementM) * input.sellingIncrementM
      : rawLinear;

  const drops: SheetDropInfo[] = [];
  const seamCentersM: number[] = [];
  const forbiddenSeamHits: number[] = [];

  for (let i = 0; i < dropsCount; i++) {
    const startSpanM = i === 0 ? 0 : usableW + (i - 1) * stepW - input.seamOverlapM;
    const endSpanM = startSpanM + usableW;
    if (i > 0) {
      const seamCenter = roundTo(startSpanM + input.seamOverlapM * 0.5, 4);
      seamCentersM.push(seamCenter);
      if (
        input.hasForbiddenZone &&
        seamCenter >= input.forbiddenStartM - 1e-6 &&
        seamCenter <= input.forbiddenEndM + 1e-6
      ) {
        forbiddenSeamHits.push(seamCenter);
      }
    }
    drops.push({
      dropNumber: i + 1,
      startSpanM: roundTo(startSpanM, 4),
      endSpanM: roundTo(endSpanM, 4),
      overlapWithPrevM: i === 0 ? 0 : input.seamOverlapM,
      cutLengthM: roundTo(dropLengthM, 4),
    });
  }

  const billedAreaSqM = billedLinearM * input.rollWidthM;
  const netRoomAreaSqM = input.spanM * input.runM;

  return {
    usableSheetWidthM: roundTo(usableW, 4),
    effectiveStepM: roundTo(stepW, 4),
    dropsCount,
    effectiveSpanCoveredM: roundTo(effectiveSpanCoveredM, 4),
    seamCentersM,
    forbiddenSeamHits,
    dropLengthM: roundTo(dropLengthM, 4),
    billedLinearM: roundTo(billedLinearM, 4),
    billedAreaSqM: roundTo(billedAreaSqM, 4),
    netRoomAreaSqM: roundTo(netRoomAreaSqM, 4),
    totalCost: roundTo(billedLinearM * input.pricePerLinearM, 2),
    drops,
  };
}
