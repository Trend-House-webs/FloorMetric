import { nearEqual, nearZero, roundTo, safeCeil } from '../lib/units';

export type PlankDirection = 'along-length' | 'along-width';
export type StaggerType = '1/3' | '1/2' | '1/4' | 'stepped';

export interface PlankLayoutInput {
  roomLengthMm: number;
  roomWidthMm: number;
  hasCutout: boolean;
  cutoutLengthMm: number;
  cutoutWidthMm: number;
  plankLengthMm: number;
  plankWidthMm: number;
  direction: PlankDirection;
  stagger: StaggerType;
  gapMm: number;
  minStarterMm: number;
  minJointSepMm: number;
  minReusableMm: number;
  kerfMm: number;
  reservePct: number;
  packCount: number;
  pricePerBox: number;
}

export interface PlankPiece {
  id: string;
  xMm: number;
  widthMm: number;
  source: 'full' | 'cut-new' | 'reused-offcut';
  sourcePlankId: string;
  isStarter: boolean;
  isEnd: boolean;
  flaggedShort: boolean;
}

export interface PlankRowSchedule {
  rowIndex: number;
  yMm: number;
  rowHeightMm: number;
  rowRunMm: number;
  starterMm: number;
  endMm: number;
  fullPlankCount: number;
  newPlanksOpened: number;
  reusedCount: number;
  pieces: PlankPiece[];
  flags: string[];
}

export interface DirectionSummary {
  direction: PlankDirection;
  rowCount: number;
  stockPlanks: number;
  stockPlanksWithReserve: number;
  boxes: number;
  installedAreaSqM: number;
  purchasedAreaSqM: number;
  unusedAreaSqM: number;
  wastePct: number;
  shortEndFlags: number;
  repeatedSeamFlags: number;
  usableLengthMm: number;
  usableWidthMm: number;
  rows: PlankRowSchedule[];
  warnings: string[];
}

export interface PlankLayoutResult {
  primary: DirectionSummary;
  alternate: DirectionSummary;
  costEstimate: number;
}

interface OffcutEntry {
  id: string;
  lengthMm: number;
  canStart: boolean;
  canEnd: boolean;
}

function getStaggerFraction(stagger: StaggerType, rowIdx: number): number {
  switch (stagger) {
    case '1/2':
      return rowIdx % 2 === 0 ? 1 : 0.5;
    case '1/3': {
      const m = rowIdx % 3;
      return m === 0 ? 1 : m === 1 ? 1 / 3 : 2 / 3;
    }
    case '1/4': {
      const m = rowIdx % 4;
      return m === 0 ? 1 : m * 0.25;
    }
    case 'stepped': {
      const seq = [1, 0.62, 0.29, 0.77];
      return seq[rowIdx % seq.length];
    }
  }
}

function simulateDirection(input: PlankLayoutInput, direction: PlankDirection): DirectionSummary {
  const usableRoomL = input.roomLengthMm - 2 * input.gapMm;
  const usableRoomW = input.roomWidthMm - 2 * input.gapMm;

  const runAxisMax = direction === 'along-length' ? usableRoomL : usableRoomW;
  const acrossSpan = direction === 'along-length' ? usableRoomW : usableRoomL;

  const cutAlongRun = direction === 'along-length' ? input.cutoutLengthMm : input.cutoutWidthMm;
  const cutAcrossSpan = direction === 'along-length' ? input.cutoutWidthMm : input.cutoutLengthMm;

  const rowCount = safeCeil(acrossSpan / input.plankWidthMm);
  const offcuts: OffcutEntry[] = [];
  const rows: PlankRowSchedule[] = [];
  const warnings: string[] = [];

  let nextPlankSeq = 1;
  let stockPlanks = 0;
  let shortEndFlags = 0;
  let repeatedSeamFlags = 0;
  let prevRowJoints: number[] = [];
  let installedAreaMm2 = 0;

  for (let r = 0; r < rowCount; r++) {
    const y0 = r * input.plankWidthMm;
    const rowH = Math.min(input.plankWidthMm, Math.max(0, acrossSpan - y0));
    const y1 = y0 + rowH;

    // Check if this row overlaps L-cutout (placed at top-right: x >= runAxisMax - cutAlongRun, y >= acrossSpan - cutAcrossSpan)
    let rowRun = runAxisMax;
    if (input.hasCutout && cutAlongRun > 0 && cutAcrossSpan > 0 && y1 > acrossSpan - cutAcrossSpan + 1e-6) {
      rowRun = Math.max(0, runAxisMax - cutAlongRun);
    }
    if (rowRun <= 1e-6 || rowH <= 1e-6) continue;

    installedAreaMm2 += rowRun * rowH;

    const frac = getStaggerFraction(input.stagger, r);
    let desiredStarter = roundTo(input.plankLengthMm * frac, 4);
    if (desiredStarter > rowRun) desiredStarter = rowRun;
    if (desiredStarter < input.minStarterMm && rowRun > input.minStarterMm + 1e-4) {
      desiredStarter = Math.min(input.minStarterMm, rowRun);
    }

    const pieces: PlankPiece[] = [];
    const rowFlags: string[] = [];
    let x = 0;
    let newPlanksInRow = 0;
    let reusedInRow = 0;
    let fullCountInRow = 0;
    const currentRowJoints: number[] = [];

    const takeFromOffcut = (neededMm: number, role: 'starter' | 'end'): OffcutEntry | null => {
      if (input.minReusableMm <= 0 && !nearZero(input.minReusableMm)) return null;
      // Best fit: smallest compatible offcut >= neededMm (plus kerf if cut)
      let bestIdx = -1;
      let bestLen = Infinity;
      for (let i = 0; i < offcuts.length; i++) {
        const o = offcuts[i];
        if (role === 'starter' && !o.canStart) continue;
        if (role === 'end' && !o.canEnd) continue;
        if (o.lengthMm + 1e-6 >= neededMm && o.lengthMm < bestLen) {
          bestLen = o.lengthMm;
          bestIdx = i;
        }
      }
      if (bestIdx === -1) return null;
      const [chosen] = offcuts.splice(bestIdx, 1);
      return chosen;
    };

    const pushRemnant = (
      sourceId: string,
      remLen: number,
      canStart: boolean,
      canEnd: boolean
    ) => {
      if (remLen + 1e-6 >= Math.max(input.minReusableMm, 1e-3)) {
        offcuts.push({ id: sourceId, lengthMm: roundTo(remLen, 4), canStart, canEnd });
      }
    };

    // Place starter piece
    const starterLen = Math.min(desiredStarter, rowRun);
    const isSinglePieceRow = nearEqual(starterLen, rowRun, 1e-4);

    if (nearEqual(starterLen, input.plankLengthMm, 1e-4) && isSinglePieceRow === false) {
      const pid = `P${nextPlankSeq++}`;
      stockPlanks++;
      newPlanksInRow++;
      fullCountInRow++;
      pieces.push({
        id: `${pid}-A`,
        xMm: 0,
        widthMm: starterLen,
        source: 'full',
        sourcePlankId: pid,
        isStarter: true,
        isEnd: false,
        flaggedShort: false,
      });
    } else if (nearEqual(starterLen, input.plankLengthMm, 1e-4) && isSinglePieceRow) {
      const pid = `P${nextPlankSeq++}`;
      stockPlanks++;
      newPlanksInRow++;
      fullCountInRow++;
      pieces.push({
        id: `${pid}-A`,
        xMm: 0,
        widthMm: starterLen,
        source: 'full',
        sourcePlankId: pid,
        isStarter: true,
        isEnd: true,
        flaggedShort: false,
      });
    } else {
      // Starter is shorter than plankLengthMm
      const off = input.minReusableMm >= 0 ? takeFromOffcut(starterLen, 'starter') : null;
      const flagged = starterLen + 1e-4 < input.minStarterMm && !nearEqual(starterLen, rowRun, 1e-4);
      if (flagged) {
        shortEndFlags++;
        rowFlags.push(`Short starter (${roundTo(starterLen, 1)} mm)`);
      }
      if (off) {
        reusedInRow++;
        pieces.push({
          id: `${off.id}-R`,
          xMm: 0,
          widthMm: starterLen,
          source: 'reused-offcut',
          sourcePlankId: off.id,
          isStarter: true,
          isEnd: isSinglePieceRow,
          flaggedShort: flagged,
        });
      } else {
        const pid = `P${nextPlankSeq++}`;
        stockPlanks++;
        newPlanksInRow++;
        pieces.push({
          id: `${pid}-A`,
          xMm: 0,
          widthMm: starterLen,
          source: 'cut-new',
          sourcePlankId: pid,
          isStarter: true,
          isEnd: isSinglePieceRow,
          flaggedShort: flagged,
        });
        // Starter cut keeps right locking edge -> remainder keeps left locking edge (end-compatible)
        const rem = input.plankLengthMm - starterLen - input.kerfMm;
        pushRemnant(pid, rem, false, true);
      }
    }

    x += starterLen;
    if (x < rowRun - 1e-4) {
      currentRowJoints.push(x);
    }

    // Place middle full planks & final end piece
    while (x < rowRun - 1e-4) {
      const remaining = rowRun - x;
      if (remaining + 1e-4 >= input.plankLengthMm) {
        const pid = `P${nextPlankSeq++}`;
        stockPlanks++;
        newPlanksInRow++;
        fullCountInRow++;
        const isEnd = nearEqual(remaining, input.plankLengthMm, 1e-4);
        pieces.push({
          id: `${pid}-F`,
          xMm: x,
          widthMm: input.plankLengthMm,
          source: 'full',
          sourcePlankId: pid,
          isStarter: false,
          isEnd,
          flaggedShort: false,
        });
        x += input.plankLengthMm;
        if (x < rowRun - 1e-4) currentRowJoints.push(x);
      } else {
        // End cut needed
        const endLen = remaining;
        const flagged = endLen + 1e-4 < input.minStarterMm;
        if (flagged) {
          shortEndFlags++;
          rowFlags.push(`Short end cut (${roundTo(endLen, 1)} mm)`);
        }
        const off = takeFromOffcut(endLen, 'end');
        if (off) {
          reusedInRow++;
          pieces.push({
            id: `${off.id}-R`,
            xMm: x,
            widthMm: endLen,
            source: 'reused-offcut',
            sourcePlankId: off.id,
            isStarter: false,
            isEnd: true,
            flaggedShort: flagged,
          });
        } else {
          const pid = `P${nextPlankSeq++}`;
          stockPlanks++;
          newPlanksInRow++;
          pieces.push({
            id: `${pid}-E`,
            xMm: x,
            widthMm: endLen,
            source: 'cut-new',
            sourcePlankId: pid,
            isStarter: false,
            isEnd: true,
            flaggedShort: flagged,
          });
          // End cut keeps left locking edge -> remainder keeps right locking edge (starter-compatible)
          const rem = input.plankLengthMm - endLen - input.kerfMm;
          pushRemnant(pid, rem, true, false);
        }
        x = rowRun;
      }
    }

    // Check joint separation against previous row
    if (r > 0 && input.minJointSepMm > 0) {
      for (const j of currentRowJoints) {
        for (const pj of prevRowJoints) {
          if (Math.abs(j - pj) + 1e-4 < input.minJointSepMm) {
            repeatedSeamFlags++;
            rowFlags.push('Close joint to prior row');
            break;
          }
        }
      }
    }
    prevRowJoints = currentRowJoints;

    const firstPiece = pieces[0];
    const lastPiece = pieces[pieces.length - 1];

    rows.push({
      rowIndex: r + 1,
      yMm: y0,
      rowHeightMm: rowH,
      rowRunMm: rowRun,
      starterMm: firstPiece ? firstPiece.widthMm : 0,
      endMm: lastPiece ? lastPiece.widthMm : 0,
      fullPlankCount: fullCountInRow,
      newPlanksOpened: newPlanksInRow,
      reusedCount: reusedInRow,
      pieces,
      flags: Array.from(new Set(rowFlags)),
    });
  }

  const singlePlankAreaSqM = (input.plankLengthMm * input.plankWidthMm) / 1_000_000;
  const installedAreaSqM = installedAreaMm2 / 1_000_000;
  const stockPlanksWithReserve = safeCeil(stockPlanks * (1 + input.reservePct / 100));
  const boxes = safeCeil(stockPlanksWithReserve / input.packCount);
  const purchasedPlanks = boxes * input.packCount;
  const purchasedAreaSqM = purchasedPlanks * singlePlankAreaSqM;
  const unusedAreaSqM = Math.max(0, purchasedAreaSqM - installedAreaSqM);
  const wastePct = purchasedAreaSqM > 0 ? (unusedAreaSqM / purchasedAreaSqM) * 100 : 0;

  if (shortEndFlags > 0) {
    warnings.push(
      `${shortEndFlags} piece${shortEndFlags === 1 ? '' : 's'} fall below your minimum starter/end cut length.`
    );
  }
  if (repeatedSeamFlags > 0) {
    warnings.push(
      `${repeatedSeamFlags} row joint${repeatedSeamFlags === 1 ? '' : 's'} fall closer than your minimum joint separation.`
    );
  }

  return {
    direction,
    rowCount,
    stockPlanks,
    stockPlanksWithReserve,
    boxes,
    installedAreaSqM: roundTo(installedAreaSqM, 6),
    purchasedAreaSqM: roundTo(purchasedAreaSqM, 6),
    unusedAreaSqM: roundTo(unusedAreaSqM, 6),
    wastePct: roundTo(wastePct, 2),
    shortEndFlags,
    repeatedSeamFlags,
    usableLengthMm: usableRoomL,
    usableWidthMm: usableRoomW,
    rows,
    warnings,
  };
}

export function calculatePlankLayout(input: PlankLayoutInput): PlankLayoutResult {
  const primary = simulateDirection(input, input.direction);
  const altDir: PlankDirection = input.direction === 'along-length' ? 'along-width' : 'along-length';
  const alternate = simulateDirection(input, altDir);
  return {
    primary,
    alternate,
    costEstimate: roundTo(primary.boxes * input.pricePerBox, 2),
  };
}

// ============================================================================
// TOOL 21: Flooring Waste Optimizer
// ============================================================================

export type CutEdgeType = 'any' | 'starter' | 'end';

export interface RequiredCutSpec {
  id: string;
  lengthMm: number;
  qty: number;
  edgeType: CutEdgeType;
}

export interface InventoryOffcutSpec {
  id: string;
  lengthMm: number;
  qty: number;
  edgeType: CutEdgeType;
}

export interface WasteOptimizerInput {
  stockLengthMm: number;
  kerfMm: number;
  minRemnantMm: number;
  cuts: RequiredCutSpec[];
  offcuts: InventoryOffcutSpec[];
}

export interface AllocatedCut {
  cutLabel: string;
  lengthMm: number;
  edgeType: CutEdgeType;
  sourceId: string;
  sourceKind: 'inventory' | 'new-stock';
  kerfUsedMm: number;
}

export interface SourceBoardPlan {
  sourceId: string;
  sourceKind: 'inventory' | 'new-stock';
  initialLengthMm: number;
  edgeType: CutEdgeType;
  cuts: { label: string; lengthMm: number; kerfMm: number }[];
  remainingMm: number;
  disposition: 'consumed' | 'reusable-remnant' | 'unusable-scrap';
}

export interface PackingPassResult {
  newPlanksUsed: number;
  inventoryUsedCount: number;
  boards: SourceBoardPlan[];
  allocations: AllocatedCut[];
  reusableRemnants: SourceBoardPlan[];
  unusableScrapMm: number;
  reusableRemnantMm: number;
  totalConsumedStockMm: number;
}

export interface WasteOptimizerResult {
  withInventory: PackingPassResult;
  baselineNoInventory: PackingPassResult;
  stockSaved: number;
  oversizedCuts: string[];
}

function runBestFitPass(
  cutsExpanded: { label: string; lengthMm: number; edgeType: CutEdgeType }[],
  inventoryExpanded: { id: string; lengthMm: number; edgeType: CutEdgeType }[],
  stockLengthMm: number,
  kerfMm: number,
  minRemnantMm: number
): PackingPassResult {
  interface WorkingBoard {
    sourceId: string;
    sourceKind: 'inventory' | 'new-stock';
    initialLengthMm: number;
    edgeType: CutEdgeType;
    remainingMm: number;
    cuts: { label: string; lengthMm: number; kerfMm: number }[];
    usedCount: number;
  }

  const invPool: WorkingBoard[] = inventoryExpanded.map((o) => ({
    sourceId: o.id,
    sourceKind: 'inventory',
    initialLengthMm: o.lengthMm,
    edgeType: o.edgeType,
    remainingMm: o.lengthMm,
    cuts: [],
    usedCount: 0,
  }));

  const newPool: WorkingBoard[] = [];
  const allocations: AllocatedCut[] = [];
  let newSeq = 1;

  const isEdgeCompatible = (boardEdge: CutEdgeType, cutEdge: CutEdgeType) =>
    boardEdge === 'any' || cutEdge === 'any' || boardEdge === cutEdge;

  const cutFits = (board: WorkingBoard, cutLen: number): boolean => {
    return board.remainingMm + 1e-6 >= cutLen;
  };

  const applyCut = (board: WorkingBoard, label: string, cutLen: number) => {
    const exactMatch = nearEqual(board.remainingMm, cutLen, 1e-6);
    const kerfLost = exactMatch ? 0 : Math.min(kerfMm, Math.max(0, board.remainingMm - cutLen));
    board.cuts.push({ label, lengthMm: cutLen, kerfMm: kerfLost });
    board.remainingMm = roundTo(Math.max(0, board.remainingMm - cutLen - kerfLost), 4);
    board.usedCount++;
    allocations.push({
      cutLabel: label,
      lengthMm: cutLen,
      edgeType: board.edgeType,
      sourceId: board.sourceId,
      sourceKind: board.sourceKind,
      kerfUsedMm: kerfLost,
    });
  };

  for (const item of cutsExpanded) {
    if (item.lengthMm > stockLengthMm + 1e-6) {
      // Check if an existing oversized inventory piece fits, otherwise skip (flagged outside)
      continue;
    }

    // 1. Try compatible inventory remnants (best fit = smallest remaining >= item.lengthMm)
    let bestInv: WorkingBoard | null = null;
    for (const b of invPool) {
      if (isEdgeCompatible(b.edgeType, item.edgeType) && cutFits(b, item.lengthMm)) {
        if (!bestInv || b.remainingMm < bestInv.remainingMm) {
          bestInv = b;
        }
      }
    }
    if (bestInv) {
      applyCut(bestInv, item.label, item.lengthMm);
      continue;
    }

    // 2. Try already-opened new stock planks (best fit)
    let bestNew: WorkingBoard | null = null;
    for (const b of newPool) {
      if (cutFits(b, item.lengthMm)) {
        if (!bestNew || b.remainingMm < bestNew.remainingMm) {
          bestNew = b;
        }
      }
    }
    if (bestNew) {
      applyCut(bestNew, item.label, item.lengthMm);
      continue;
    }

    // 3. Open fresh stock plank
    const fresh: WorkingBoard = {
      sourceId: `NEW-${newSeq++}`,
      sourceKind: 'new-stock',
      initialLengthMm: stockLengthMm,
      edgeType: 'any',
      remainingMm: stockLengthMm,
      cuts: [],
      usedCount: 0,
    };
    newPool.push(fresh);
    applyCut(fresh, item.label, item.lengthMm);
  }

  const usedBoards = [...invPool.filter((b) => b.usedCount > 0), ...newPool];
  const finalized: SourceBoardPlan[] = usedBoards.map((b) => {
    let disposition: SourceBoardPlan['disposition'] = 'consumed';
    if (b.remainingMm > 1e-4) {
      disposition = b.remainingMm + 1e-6 >= minRemnantMm ? 'reusable-remnant' : 'unusable-scrap';
    }
    return {
      sourceId: b.sourceId,
      sourceKind: b.sourceKind,
      initialLengthMm: b.initialLengthMm,
      edgeType: b.edgeType,
      cuts: b.cuts,
      remainingMm: roundTo(b.remainingMm, 2),
      disposition,
    };
  });

  const reusableRemnants = finalized.filter((b) => b.disposition === 'reusable-remnant');
  const unusableScrapMm = roundTo(
    finalized.filter((b) => b.disposition === 'unusable-scrap').reduce((s, b) => s + b.remainingMm, 0),
    2
  );
  const reusableRemnantMm = roundTo(
    reusableRemnants.reduce((s, b) => s + b.remainingMm, 0),
    2
  );

  return {
    newPlanksUsed: newPool.length,
    inventoryUsedCount: invPool.filter((b) => b.usedCount > 0).length,
    boards: finalized,
    allocations,
    reusableRemnants,
    unusableScrapMm,
    reusableRemnantMm,
    totalConsumedStockMm: newPool.length * stockLengthMm,
  };
}

export function calculateWasteOptimizer(input: WasteOptimizerInput): WasteOptimizerResult {
  const expandedCuts: { label: string; lengthMm: number; edgeType: CutEdgeType }[] = [];
  const oversizedCuts: string[] = [];

  for (const c of input.cuts) {
    if (c.lengthMm > input.stockLengthMm + 1e-6) {
      oversizedCuts.push(`${c.id} (${roundTo(c.lengthMm, 1)} mm exceeds ${roundTo(input.stockLengthMm, 1)} mm stock)`);
    }
    for (let q = 1; q <= c.qty; q++) {
      expandedCuts.push({
        label: c.qty > 1 ? `${c.id}#${q}` : c.id,
        lengthMm: c.lengthMm,
        edgeType: c.edgeType,
      });
    }
  }

  expandedCuts.sort((a, b) => b.lengthMm - a.lengthMm);

  const expandedInv: { id: string; lengthMm: number; edgeType: CutEdgeType }[] = [];
  for (const o of input.offcuts) {
    for (let q = 1; q <= o.qty; q++) {
      expandedInv.push({
        id: o.qty > 1 ? `${o.id}#${q}` : o.id,
        lengthMm: o.lengthMm,
        edgeType: o.edgeType,
      });
    }
  }

  const withInventory = runBestFitPass(
    expandedCuts,
    expandedInv,
    input.stockLengthMm,
    input.kerfMm,
    input.minRemnantMm
  );
  const baselineNoInventory = runBestFitPass(
    expandedCuts,
    [],
    input.stockLengthMm,
    input.kerfMm,
    input.minRemnantMm
  );

  return {
    withInventory,
    baselineNoInventory,
    stockSaved: Math.max(0, baselineNoInventory.newPlanksUsed - withInventory.newPlanksUsed),
    oversizedCuts,
  };
}
