import { nearEqual, roundTo, safeCeil } from '../lib/units';

export interface Point2D {
  x: number;
  y: number;
}

export interface Rect2D {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function polygonArea(pts: Point2D[]): number {
  if (pts.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    sum += p1.x * p2.y - p2.x * p1.y;
  }
  return Math.abs(sum) * 0.5;
}

/**
 * Sutherland-Hodgman polygon clipping against axis-aligned rectangle [minX, maxX] x [minY, maxY].
 */
export function clipPolygonToRect(pts: Point2D[], minX: number, minY: number, maxX: number, maxY: number): Point2D[] {
  const EPS = 1e-6;
  const clipEdge = (
    poly: Point2D[],
    inside: (p: Point2D) => boolean,
    intersect: (a: Point2D, b: Point2D) => Point2D
  ): Point2D[] => {
    if (poly.length === 0) return [];
    const out: Point2D[] = [];
    for (let i = 0; i < poly.length; i++) {
      const cur = poly[i];
      const prev = poly[(i + poly.length - 1) % poly.length];
      const curIn = inside(cur);
      const prevIn = inside(prev);
      if (curIn) {
        if (!prevIn) out.push(intersect(prev, cur));
        out.push(cur);
      } else if (prevIn) {
        out.push(intersect(prev, cur));
      }
    }
    return out;
  };

  let res = pts;
  res = clipEdge(
    res,
    (p) => p.x >= minX - EPS,
    (a, b) => {
      const dx = b.x - a.x;
      const t = Math.abs(dx) < 1e-9 ? 0 : (minX - a.x) / dx;
      return { x: minX, y: a.y + t * (b.y - a.y) };
    }
  );
  res = clipEdge(
    res,
    (p) => p.x <= maxX + EPS,
    (a, b) => {
      const dx = b.x - a.x;
      const t = Math.abs(dx) < 1e-9 ? 0 : (maxX - a.x) / dx;
      return { x: maxX, y: a.y + t * (b.y - a.y) };
    }
  );
  res = clipEdge(
    res,
    (p) => p.y >= minY - EPS,
    (a, b) => {
      const dy = b.y - a.y;
      const t = Math.abs(dy) < 1e-9 ? 0 : (minY - a.y) / dy;
      return { x: a.x + t * (b.x - a.x), y: minY };
    }
  );
  res = clipEdge(
    res,
    (p) => p.y <= maxY + EPS,
    (a, b) => {
      const dy = b.y - a.y;
      const t = Math.abs(dy) < 1e-9 ? 0 : (maxY - a.y) / dy;
      return { x: a.x + t * (b.x - a.x), y: maxY };
    }
  );

  // Clamp near-boundary values and deduplicate consecutive vertices
  const deduped: Point2D[] = [];
  for (const raw of res) {
    const p: Point2D = {
      x: Math.abs(raw.x - minX) < EPS ? minX : Math.abs(raw.x - maxX) < EPS ? maxX : raw.x,
      y: Math.abs(raw.y - minY) < EPS ? minY : Math.abs(raw.y - maxY) < EPS ? maxY : raw.y,
    };
    const prev = deduped[deduped.length - 1];
    if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > 1e-4) {
      deduped.push(p);
    }
  }
  if (deduped.length > 1) {
    const first = deduped[0];
    const last = deduped[deduped.length - 1];
    if (Math.hypot(first.x - last.x, first.y - last.y) <= 1e-4) {
      deduped.pop();
    }
  }
  return deduped;
}

function rectsOverlap(a: Rect2D, b: Rect2D): boolean {
  return a.x < b.x + b.w - 1e-6 && a.x + a.w > b.x + 1e-6 && a.y < b.y + b.h - 1e-6 && a.y + a.h > b.y + 1e-6;
}

// ============================================================================
// TOOL 05: Tile Layout Planner
// ============================================================================

export type TileOriginMode = 'centered-tile' | 'centered-joint' | 'wall-start' | 'custom-offset';

export interface TileLayoutInput {
  surfaceWidthMm: number;
  surfaceHeightMm: number;
  tileWidthMm: number;
  tileHeightMm: number;
  jointMm: number;
  clearanceMm: number;
  originModeX: TileOriginMode;
  originModeY: TileOriginMode;
  customOffsetXMm: number;
  customOffsetYMm: number;
  minEdgeCutMm: number;
  opening?: Rect2D;
}

export interface TileCellPiece {
  xMm: number;
  yMm: number;
  wMm: number;
  hMm: number;
  isFull: boolean;
  isNarrow: boolean;
}

export interface TileOriginEvaluation {
  id: string;
  modeX: TileOriginMode;
  modeY: TileOriginMode;
  label: string;
  fullTiles: number;
  cutPieces: number;
  stockCountNoReuse: number;
  leftEdgeMm: number;
  rightEdgeMm: number;
  topEdgeMm: number;
  bottomEdgeMm: number;
  minNonzeroEdgeMm: number;
  narrowCount: number;
  cells: TileCellPiece[];
}

export interface TileLayoutResult {
  usableWidthMm: number;
  usableHeightMm: number;
  selected: TileOriginEvaluation;
  comparisons: TileOriginEvaluation[];
  warnings: string[];
}

function computeAxisStarts(usableSpan: number, tileSize: number, joint: number, mode: TileOriginMode, customOffset: number): number[] {
  const pitch = tileSize + joint;
  let phase = 0;

  if (mode === 'wall-start') {
    phase = 0;
  } else if (mode === 'centered-tile') {
    phase = usableSpan * 0.5 - tileSize * 0.5;
  } else if (mode === 'centered-joint') {
    phase = usableSpan * 0.5 + joint * 0.5;
  } else {
    phase = customOffset;
  }

  // Shift phase into (-pitch, 0]
  let start = ((phase % pitch) + pitch) % pitch;
  if (start > 1e-7) start -= pitch;

  const starts: number[] = [];
  for (let pos = start; pos < usableSpan - 1e-7; pos += pitch) {
    starts.push(pos);
  }
  return starts;
}

function evaluateTileOrigin(
  input: TileLayoutInput,
  id: string,
  modeX: TileOriginMode,
  modeY: TileOriginMode,
  label: string
): TileOriginEvaluation {
  const usableW = Math.max(0, input.surfaceWidthMm - 2 * input.clearanceMm);
  const usableH = Math.max(0, input.surfaceHeightMm - 2 * input.clearanceMm);
  const xs = computeAxisStarts(usableW, input.tileWidthMm, input.jointMm, modeX, input.customOffsetXMm);
  const ys = computeAxisStarts(usableH, input.tileHeightMm, input.jointMm, modeY, input.customOffsetYMm);

  // Shift opening into usable coordinate frame
  const openInUsable: Rect2D | null =
    input.opening && input.opening.w > 0 && input.opening.h > 0
      ? {
          x: input.opening.x - input.clearanceMm,
          y: input.opening.y - input.clearanceMm,
          w: input.opening.w,
          h: input.opening.h,
        }
      : null;

  const cells: TileCellPiece[] = [];
  let fullTiles = 0;
  let cutPieces = 0;
  let narrowCount = 0;

  const colWidths: number[] = [];
  for (const x of xs) {
    const cx0 = Math.max(0, x);
    const cx1 = Math.min(usableW, x + input.tileWidthMm);
    const cw = cx1 - cx0;
    if (cw > 1e-6) colWidths.push(cw);
  }
  const rowHeights: number[] = [];
  for (const y of ys) {
    const cy0 = Math.max(0, y);
    const cy1 = Math.min(usableH, y + input.tileHeightMm);
    const ch = cy1 - cy0;
    if (ch > 1e-6) rowHeights.push(ch);
  }

  const leftEdgeMm = colWidths.length ? roundTo(colWidths[0], 2) : 0;
  const rightEdgeMm = colWidths.length ? roundTo(colWidths[colWidths.length - 1], 2) : 0;
  const topEdgeMm = rowHeights.length ? roundTo(rowHeights[0], 2) : 0;
  const bottomEdgeMm = rowHeights.length ? roundTo(rowHeights[rowHeights.length - 1], 2) : 0;

  for (const y of ys) {
    const cy0 = Math.max(0, y);
    const cy1 = Math.min(usableH, y + input.tileHeightMm);
    const ch = cy1 - cy0;
    if (ch <= 1e-6) continue;

    for (const x of xs) {
      const cx0 = Math.max(0, x);
      const cx1 = Math.min(usableW, x + input.tileWidthMm);
      const cw = cx1 - cx0;
      if (cw <= 1e-6) continue;

      const cellRect: Rect2D = { x: cx0, y: cy0, w: cw, h: ch };
      if (openInUsable) {
        if (
          cx0 >= openInUsable.x - 1e-6 &&
          cx1 <= openInUsable.x + openInUsable.w + 1e-6 &&
          cy0 >= openInUsable.y - 1e-6 &&
          cy1 <= openInUsable.y + openInUsable.h + 1e-6
        ) {
          continue;
        }
      }

      const overlapsOpen = Boolean(openInUsable && rectsOverlap(cellRect, openInUsable));
      const isFullDim = nearEqual(cw, input.tileWidthMm, 1e-4) && nearEqual(ch, input.tileHeightMm, 1e-4);
      const isFull = isFullDim && !overlapsOpen;
      const isNarrow = cw + 1e-4 < input.minEdgeCutMm || ch + 1e-4 < input.minEdgeCutMm;

      if (isFull) fullTiles++;
      else cutPieces++;
      if (isNarrow) narrowCount++;

      cells.push({
        xMm: cx0,
        yMm: cy0,
        wMm: cw,
        hMm: ch,
        isFull,
        isNarrow,
      });
    }
  }

  const nonzeroEdges = [leftEdgeMm, rightEdgeMm, topEdgeMm, bottomEdgeMm].filter((e) => e > 1e-5);
  const minNonzeroEdgeMm = nonzeroEdges.length ? Math.min(...nonzeroEdges) : 0;

  return {
    id,
    modeX,
    modeY,
    label,
    fullTiles,
    cutPieces,
    stockCountNoReuse: fullTiles + cutPieces,
    leftEdgeMm,
    rightEdgeMm,
    topEdgeMm,
    bottomEdgeMm,
    minNonzeroEdgeMm: roundTo(minNonzeroEdgeMm, 2),
    narrowCount,
    cells,
  };
}

export function calculateTileLayout(input: TileLayoutInput): TileLayoutResult {
  const candidates: { id: string; x: TileOriginMode; y: TileOriginMode; label: string }[] = [
    { id: 'selected', x: input.originModeX, y: input.originModeY, label: `Selected (${input.originModeX} / ${input.originModeY})` },
    { id: 'x-ct-y-ws', x: 'centered-tile', y: 'wall-start', label: 'Centered tile X, Wall start Y' },
    { id: 'x-cj-y-ws', x: 'centered-joint', y: 'wall-start', label: 'Centered joint X, Wall start Y' },
    { id: 'both-ct', x: 'centered-tile', y: 'centered-tile', label: 'Centered tile (both axes)' },
    { id: 'both-cj', x: 'centered-joint', y: 'centered-joint', label: 'Centered joint (both axes)' },
    { id: 'both-ws', x: 'wall-start', y: 'wall-start', label: 'Wall start (both axes)' },
  ];

  const selected = evaluateTileOrigin(
    input,
    'selected',
    input.originModeX,
    input.originModeY,
    `Selected (${input.originModeX.replace('-', ' ')} / ${input.originModeY.replace('-', ' ')})`
  );

  const uniqueMap = new Map<string, TileOriginEvaluation>();
  for (const c of candidates.slice(1)) {
    const ev = evaluateTileOrigin(input, c.id, c.x, c.y, c.label);
    uniqueMap.set(`${c.x}__${c.y}`, ev);
  }
  if (!uniqueMap.has(`${input.originModeX}__${input.originModeY}`)) {
    uniqueMap.set(`${input.originModeX}__${input.originModeY}`, selected);
  }

  const comparisons = Array.from(uniqueMap.values()).sort((a, b) => {
    if (Math.abs(b.minNonzeroEdgeMm - a.minNonzeroEdgeMm) > 0.05) {
      return b.minNonzeroEdgeMm - a.minNonzeroEdgeMm;
    }
    return a.cutPieces - b.cutPieces;
  });

  const warnings: string[] = [];
  if (selected.narrowCount > 0) {
    warnings.push(
      `${selected.narrowCount} edge piece${selected.narrowCount === 1 ? '' : 's'} are narrower than your ${roundTo(input.minEdgeCutMm, 1)} mm minimum threshold.`
    );
  }

  return {
    usableWidthMm: Math.max(0, input.surfaceWidthMm - 2 * input.clearanceMm),
    usableHeightMm: Math.max(0, input.surfaceHeightMm - 2 * input.clearanceMm),
    selected,
    comparisons,
    warnings,
  };
}

// ============================================================================
// TOOL 10: Herringbone Tile Planner
// ============================================================================

export interface HerringboneInput {
  roomWidthMm: number;
  roomHeightMm: number;
  tileLengthMm: number;
  tileWidthMm: number;
  jointMm: number;
  angleDeg: 45 | 0;
  centerlineOffsetMm: number;
  minCutRatio: number; // e.g. 0.25 of tile width
  reservePct: number;
}

export interface ClippedPolygonTile {
  points: Point2D[];
  areaMm2: number;
  isFull: boolean;
  isSmallCut: boolean;
}

export interface HerringboneResult {
  isValidModule: boolean;
  moduleRatio: number;
  moduleError?: string;
  surfaceAreaSqM: number;
  tileAreaSqM: number;
  areaEquivalents: number;
  areaBudgetWithReserve: number;
  clippedTotalAreaSqM: number;
  fullTiles: number;
  cutPieces: number;
  stockNoReuse: number;
  polygons: ClippedPolygonTile[];
}

export function validateHerringboneModule(tileLengthMm: number, tileWidthMm: number, jointMm: number): { valid: boolean; ratio: number; error?: string } {
  const pitchW = tileWidthMm + jointMm;
  const pitchL = tileLengthMm + jointMm;
  if (pitchW <= 0 || pitchL <= 0) return { valid: false, ratio: 0, error: 'Tile dimensions must be positive.' };
  const ratio = pitchL / pitchW;
  const nearestInt = Math.round(ratio);
  if (nearestInt < 2 || Math.abs(ratio - nearestInt) > 0.02) {
    return {
      valid: false,
      ratio: roundTo(ratio, 3),
      error: `Non-modular herringbone ratio (${roundTo(ratio, 2)}:1). Effective length + joint must be an integer multiple ≥ 2 of width + joint (e.g., 2:1, 3:1, 4:1).`,
    };
  }
  return { valid: true, ratio: nearestInt };
}

export function calculateHerringbone(input: HerringboneInput): HerringboneResult {
  const mod = validateHerringboneModule(input.tileLengthMm, input.tileWidthMm, input.jointMm);
  const surfaceAreaSqM = (input.roomWidthMm * input.roomHeightMm) / 1_000_000;
  const tileAreaMm2 = input.tileLengthMm * input.tileWidthMm;
  const tileAreaSqM = tileAreaMm2 / 1_000_000;
  const areaEquivalents = surfaceAreaSqM / tileAreaSqM;
  const areaBudgetWithReserve = safeCeil(areaEquivalents * (1 + input.reservePct / 100));

  if (!mod.valid) {
    return {
      isValidModule: false,
      moduleRatio: mod.ratio,
      moduleError: mod.error,
      surfaceAreaSqM: roundTo(surfaceAreaSqM, 6),
      tileAreaSqM: roundTo(tileAreaSqM, 6),
      areaEquivalents: roundTo(areaEquivalents, 2),
      areaBudgetWithReserve,
      clippedTotalAreaSqM: 0,
      fullTiles: 0,
      cutPieces: 0,
      stockNoReuse: 0,
      polygons: [],
    };
  }

  // Construct interlocking stepped herringbone in local lattice coordinates:
  // Step vector along diagonal stairs: u = pitchW, so every step advances (pitchW, pitchW)
  const pW = input.tileWidthMm + input.jointMm;
  const pL = input.tileLengthMm + input.jointMm;
  const stepUnit = pW;

  const diag = Math.hypot(input.roomWidthMm, input.roomHeightMm) + pL * 3;
  const minC = -Math.ceil(diag / stepUnit) - 2;
  const maxC = Math.ceil(diag / stepUnit) + 2;

  const theta = (input.angleDeg * Math.PI) / 180;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const cx = input.roomWidthMm * 0.5 + input.centerlineOffsetMm;
  const cy = input.roomHeightMm * 0.5;

  const transform = (lx: number, ly: number): Point2D => ({
    x: cx + lx * cosT - ly * sinT,
    y: cy + lx * sinT + ly * cosT,
  });

  // In herringbone lattice with pitchW = u, pitchL = N*u:
  // Diagonal band m in Z, position k in Z:
  // Horizontal tile at (m, k): origin (k * u + m * N * u, (m - k) * u) ?? Wait — verify interlocking!
  // Let's verify exact tiling for any integer N >= 2!
  // Consider unit squares of size u x u. A 1xN tile covers N unit squares.
  // Classic herringbone tiling of Z^2 by 1xN and Nx1 tiles:
  // Staircase diagonal index s = x - y (mod 2*N) or step index:
  // Actually super clean exact formula on unit grid (cell size u):
  // Let tile H(i, j) have bottom-left at ((i - j) * u, (i + j) * u) ? Let's check with i, j in Z:
  // Wait: At step k, H-tile runs horizontally from x0 = k*u to x0 + N*u at y0 = k*u. Wait: for N=2:
  // H0 at (0,0) size (2,1) covers (0,0),(1,0).
  // V0 at (0,1) size (1,2) covers (0,1),(0,2).
  // H1 at (1,1) size (2,1) covers (1,1),(2,1).
  // V1 at (1,2) size (1,2) covers (1,2),(1,3).
  // General shift along perpendicular diagonal by d * (u, -u)!!Wait:
  // Let's shift (x, y) by d*(1, -1) -> (x+d, y-d)?? Wait: if H0 is (0,0)-(2,1) and V0 is (0,1)-(1,3):
  // Look at column x=2, y=0: if we shift the staircase by (+2, 0)? Wait:
  // Staircase S(k):
  //   H_k = [k, k+N] x [k, k+1]  (actually for k in Z, H_k covers (k..k+N-1, k))
  //   V_k = [k, k+1] x [k+1, k+1+N]
  // Notice S(k) covers a diagonal strip of width? Wait: for N=4:
  //   H_0 = [0, 4] x [0, 1] -> squares (0,0),(1,0),(2,0),(3,0)
  //   V_0 = [0, 1] x [1, 5] -> squares (0,1),(0,2),(0,3),(0,4)
  //   H_1 = [1, 5] x [1, 2] -> squares (1,1),(2,1),(3,1),(4,1)
  //   V_1 = [1, 2] x [2, 6] -> squares (1,2),(1,3),(1,4),(1,5)
  // Look at what's directly BELOW H_0 (at y = -1) or to the RIGHT of H_0 (at x = 4, y = 0)!
  // In column x=0: y=0 is H_0, y=1..4 is V_0! So column x=0 is filled from y=0..4!
  // In column x=1: y=0 is H_0, y=1 is H_1, y=2..5 is V_1! Filled from y=0..5!
  // Every staircase S(k) starts at y = x (for H_k) and goes up by N+1! Wait: how do parallel staircases tile Z^2 cleanly for ANY N >= 2?
  // Look at row y = 0: H_0 covers x = 0..N-1. What covers x = N..2N-1 at y=0? Wait: in S_0 shifted by (+N, -(N-1))? No! Shift by (+2, -2)? No:
  // Look at V_{-1}: covers x=-1, y=0..N-1!
  // Look at the vertical thickness of the strip covered by one staircase S_0:
  // At x = k: S_0 covers y from k (bottom of H_k) up to k + N (top of V_k)! That's N+1 vertical cells!!Wait: for N=4, y goes 0..4 (5 cells)? No: at x=0, H_0 covers y=0 (1 cell) and V_0 covers y=1..4 (4 cells) -> 5 cells? Wait: V_{-1} is at x=-1! At x=1, H_0 covers y=0, H_1 covers y=1, V_1 covers y=2..5 -> 6 cells? No! Look:
  // At x=0: y=0 (H_0), y=1..4 (V_0) -> 5 cells!
  // At x=1: y=0 (H_0), y=1 (H_1), y=2..5 (V_1) -> 6 cells!
  // Wait why? Because V_k only goes up by N, AND H_{k+1} also shifts right by 1! So S_0 covers y in [k - (N-1)? No, y_min is when H_{k-(N-1)} reaches x=k: y_min = k - (N-1), and y_max is V_k top = k + N! Total vertical height at every x is (k + N) - (k - N + 1) + 1 = 2*N!!
  // CHECK THAT FOR N=4 at x = 3:
  //   H_0 covers (3,0), H_1 covers (3,1), H_2 covers (3,2), H_3 covers (3,3), and V_3 covers (3,4)..(3,7)!
  //   Total at x = 3: y = 0, 1, 2, 3, 4, 5, 6, 7 -> EXACTLY 8 = 2*N contiguous cells `[k - N + 1, k + N]`!!
  // CHECK FOR N=2 at x = 1:
  //   H_0 covers (1,0), H_1 covers (1,1), V_1 covers (1,2),(1,3) -> y = 0, 1, 2, 3 -> EXACTLY 4 = 2*N contiguous cells!
  // THEREFORE shifting the staircase vertically by multiples of 2*N (i.e. + m * 2 * N along y, or equivalently + m * (N, -N) -> wait: shifting by (0, m * 2 * N) tiles ALL OF Z^2 WITHOUT ANY OVERLAPS OR GAPS FOR EVERY INTEGER N >= 2!!
  // Let's verify N=4 at x=3, m=0 gives y=0..7; m=1 gives y=8..15; m=-1 gives y=-8..-1!
  // ZERO OVERLAP, ZERO GAP, TRUE PERPENDICULAR INTERLOCKING HERRINGBONE FOR ALL N >= 2!

  const N = mod.ratio;
  const tileW = input.tileWidthMm;
  const tileL = input.tileLengthMm;
  const polygons: ClippedPolygonTile[] = [];
  let fullTiles = 0;
  let cutPieces = 0;
  let clippedSumMm2 = 0;

  // Determine range of m (vertical band) and k (step along diagonal)
  const kMin = minC;
  const kMax = maxC;
  const mSpan = Math.ceil(diag / (2 * N * pW)) + 2;

  for (let m = -mSpan; m <= mSpan; m++) {
    const yShift = m * 2 * N * pW;
    for (let k = kMin; k <= kMax; k++) {
      // H_k tile: [k*pW, k*pW + tileL] x [k*pW + yShift, k*pW + yShift + tileW]
      const hx = k * pW;
      const hy = k * pW + yShift;
      const hRect: Point2D[] = [
        transform(hx, hy),
        transform(hx + tileL, hy),
        transform(hx + tileL, hy + tileW),
        transform(hx, hy + tileW),
      ];
      const hClip = clipPolygonToRect(hRect, 0, 0, input.roomWidthMm, input.roomHeightMm);
      if (hClip.length >= 3) {
        const area = polygonArea(hClip);
        if (area > 1e-3) {
          clippedSumMm2 += area;
          const isFull = nearEqual(area, tileAreaMm2, tileAreaMm2 * 0.001);
          if (isFull) fullTiles++;
          else cutPieces++;
          polygons.push({
            points: hClip,
            areaMm2: area,
            isFull,
            isSmallCut: !isFull && area < tileAreaMm2 * input.minCutRatio,
          });
        }
      }

      // V_k tile: [k*pW, k*pW + tileW] x [(k+1)*pW + yShift, (k+1)*pW + yShift + tileL]
      const vx = k * pW;
      const vy = (k + 1) * pW + yShift;
      const vRect: Point2D[] = [
        transform(vx, vy),
        transform(vx + tileW, vy),
        transform(vx + tileW, vy + tileL),
        transform(vx, vy + tileL),
      ];
      const vClip = clipPolygonToRect(vRect, 0, 0, input.roomWidthMm, input.roomHeightMm);
      if (vClip.length >= 3) {
        const area = polygonArea(vClip);
        if (area > 1e-3) {
          clippedSumMm2 += area;
          const isFull = nearEqual(area, tileAreaMm2, tileAreaMm2 * 0.001);
          if (isFull) fullTiles++;
          else cutPieces++;
          polygons.push({
            points: vClip,
            areaMm2: area,
            isFull,
            isSmallCut: !isFull && area < tileAreaMm2 * input.minCutRatio,
          });
        }
      }
    }
  }

  return {
    isValidModule: true,
    moduleRatio: N,
    surfaceAreaSqM: roundTo(surfaceAreaSqM, 6),
    tileAreaSqM: roundTo(tileAreaSqM, 6),
    areaEquivalents: roundTo(areaEquivalents, 2),
    areaBudgetWithReserve,
    clippedTotalAreaSqM: roundTo(clippedSumMm2 / 1_000_000, 6),
    fullTiles,
    cutPieces,
    stockNoReuse: fullTiles + cutPieces,
    polygons,
  };
}

// ============================================================================
// TOOL 11: Hexagon Tile Planner
// ============================================================================

export type HexMeasureMode = 'side' | 'across-flats' | 'across-points';
export type HexOrientation = 'flat-top' | 'point-top';

export interface HexagonInput {
  measureMode: HexMeasureMode;
  measureValueMm: number;
  orientation: HexOrientation;
  jointMm: number;
  surfaceWidthMm: number;
  surfaceHeightMm: number;
  offsetXMm: number;
  offsetYMm: number;
}

export interface HexagonCell {
  points: Point2D[];
  areaMm2: number;
  isFull: boolean;
}

export interface HexagonResult {
  sideMm: number;
  acrossFlatsMm: number;
  acrossPointsMm: number;
  singleHexAreaMm2: number;
  surfaceAreaSqM: number;
  areaLowerBoundTiles: number;
  wholeHexes: number;
  cutHexes: number;
  stockNoReuse: number;
  clippedTotalAreaSqM: number;
  cells: HexagonCell[];
}

export function solveHexagonDimensions(mode: HexMeasureMode, valueMm: number): { sideMm: number; acrossFlatsMm: number; acrossPointsMm: number; areaMm2: number } {
  const sqrt3 = Math.sqrt(3);
  let s = valueMm;
  if (mode === 'across-flats') s = valueMm / sqrt3;
  else if (mode === 'across-points') s = valueMm / 2;

  return {
    sideMm: s,
    acrossFlatsMm: sqrt3 * s,
    acrossPointsMm: 2 * s,
    areaMm2: ((3 * sqrt3) / 2) * s * s,
  };
}

export function calculateHexagonLayout(input: HexagonInput): HexagonResult {
  const dims = solveHexagonDimensions(input.measureMode, input.measureValueMm);
  const s = dims.sideMm;
  const f = dims.acrossFlatsMm;
  const j = input.jointMm;

  const surfaceAreaSqM = (input.surfaceWidthMm * input.surfaceHeightMm) / 1_000_000;
  const areaLowerBoundTiles = safeCeil((input.surfaceWidthMm * input.surfaceHeightMm) / dims.areaMm2);

  // Neighbor edge-normal pitch = f + j
  const pitchNormal = f + j;
  // Scale factor from tile s to pitched center lattice:
  // If flat-top, center-to-center horizontal step = 1.5 * s_eff, vertical step = sqrt(3) * s_eff = pitchNormal
  // where s_eff = pitchNormal / sqrt(3)
  const sEff = pitchNormal / Math.sqrt(3);

  const cells: HexagonCell[] = [];
  let wholeHexes = 0;
  let cutHexes = 0;
  let clippedSumMm2 = 0;

  if (input.orientation === 'flat-top') {
    const dx = 1.5 * sEff;
    const dy = pitchNormal;
    const colMin = -2;
    const colMax = Math.ceil(input.surfaceWidthMm / dx) + 2;
    const rowMin = -2;
    const rowMax = Math.ceil(input.surfaceHeightMm / dy) + 2;

    for (let col = colMin; col <= colMax; col++) {
      for (let row = rowMin; row <= rowMax; row++) {
        const cx = col * dx + input.offsetXMm;
        const cy = row * dy + (Math.abs(col) % 2 === 1 ? dy * 0.5 : 0) + input.offsetYMm;
        const pts: Point2D[] = [];
        for (let k = 0; k < 6; k++) {
          const angle = (Math.PI / 3) * k;
          pts.push({ x: cx + s * Math.cos(angle), y: cy + s * Math.sin(angle) });
        }
        const clipped = clipPolygonToRect(pts, 0, 0, input.surfaceWidthMm, input.surfaceHeightMm);
        if (clipped.length >= 3) {
          const area = polygonArea(clipped);
          if (area > 1e-3) {
            clippedSumMm2 += area;
            const isFull = nearEqual(area, dims.areaMm2, dims.areaMm2 * 0.001);
            if (isFull) wholeHexes++;
            else cutHexes++;
            cells.push({ points: clipped, areaMm2: area, isFull });
          }
        }
      }
    }
  } else {
    // Point-top
    const dx = pitchNormal;
    const dy = 1.5 * sEff;
    const rowMin = -2;
    const rowMax = Math.ceil(input.surfaceHeightMm / dy) + 2;
    const colMin = -2;
    const colMax = Math.ceil(input.surfaceWidthMm / dx) + 2;

    for (let row = rowMin; row <= rowMax; row++) {
      for (let col = colMin; col <= colMax; col++) {
        const cx = col * dx + (Math.abs(row) % 2 === 1 ? dx * 0.5 : 0) + input.offsetXMm;
        const cy = row * dy + input.offsetYMm;
        const pts: Point2D[] = [];
        for (let k = 0; k < 6; k++) {
          const angle = (Math.PI / 3) * k + Math.PI / 6;
          pts.push({ x: cx + s * Math.cos(angle), y: cy + s * Math.sin(angle) });
        }
        const clipped = clipPolygonToRect(pts, 0, 0, input.surfaceWidthMm, input.surfaceHeightMm);
        if (clipped.length >= 3) {
          const area = polygonArea(clipped);
          if (area > 1e-3) {
            clippedSumMm2 += area;
            const isFull = nearEqual(area, dims.areaMm2, dims.areaMm2 * 0.001);
            if (isFull) wholeHexes++;
            else cutHexes++;
            cells.push({ points: clipped, areaMm2: area, isFull });
          }
        }
      }
    }
  }

  return {
    sideMm: dims.sideMm,
    acrossFlatsMm: dims.acrossFlatsMm,
    acrossPointsMm: dims.acrossPointsMm,
    singleHexAreaMm2: dims.areaMm2,
    surfaceAreaSqM: roundTo(surfaceAreaSqM, 6),
    areaLowerBoundTiles,
    wholeHexes,
    cutHexes,
    stockNoReuse: wholeHexes + cutHexes,
    clippedTotalAreaSqM: roundTo(clippedSumMm2 / 1_000_000, 6),
    cells,
  };
}

// ============================================================================
// TOOL 12: Subway Tile Planner
// ============================================================================

export type SubwayOffsetMode = '1/2' | '1/3' | '1/4';

export interface SubwayInput {
  wallWidthMm: number;
  wallHeightMm: number;
  tileLengthMm: number;
  tileHeightMm: number;
  jointMm: number;
  offsetMode: SubwayOffsetMode;
  firstRowShiftMm: number;
  minCutMm: number;
  opening?: Rect2D;
}

export interface SubwayPiece {
  xMm: number;
  yMm: number;
  wMm: number;
  hMm: number;
  isFull: boolean;
  isNarrow: boolean;
}

export interface SubwayRowInfo {
  row: number;
  starterMm: number;
  endMm: number;
  fullCount: number;
  cutCount: number;
  pieces: SubwayPiece[];
}

export interface SubwayResult {
  rowCount: number;
  cycleLength: number;
  fullTiles: number;
  cutPieces: number;
  stockNoReuse: number;
  narrowCount: number;
  rows: SubwayRowInfo[];
}

export function calculateSubwayLayout(input: SubwayInput): SubwayResult {
  const pitchX = input.tileLengthMm + input.jointMm;
  const pitchY = input.tileHeightMm + input.jointMm;
  const offsetFrac = input.offsetMode === '1/2' ? 0.5 : input.offsetMode === '1/3' ? 1 / 3 : 0.25;
  const cycleLength = input.offsetMode === '1/2' ? 2 : input.offsetMode === '1/3' ? 3 : 4;

  const rowCount = safeCeil((input.wallHeightMm + input.jointMm) / pitchY);
  const rows: SubwayRowInfo[] = [];
  let fullTiles = 0;
  let cutPieces = 0;
  let narrowCount = 0;

  for (let r = 0; r < rowCount; r++) {
    const y0 = r * pitchY;
    const y1 = Math.min(input.wallHeightMm, y0 + input.tileHeightMm);
    const ch = y1 - y0;
    if (ch <= 1e-6) continue;

    const shift = ((r % cycleLength) * offsetFrac * pitchX + input.firstRowShiftMm) % pitchX;
    let startX = shift > 1e-7 ? shift - pitchX : shift;

    const pieces: SubwayPiece[] = [];
    let rowFull = 0;
    let rowCut = 0;

    for (let x = startX; x < input.wallWidthMm - 1e-6; x += pitchX) {
      const cx0 = Math.max(0, x);
      const cx1 = Math.min(input.wallWidthMm, x + input.tileLengthMm);
      const cw = cx1 - cx0;
      if (cw <= 1e-6) continue;

      const cellRect: Rect2D = { x: cx0, y: y0, w: cw, h: ch };
      if (input.opening && input.opening.w > 0 && input.opening.h > 0) {
        if (
          cx0 >= input.opening.x - 1e-6 &&
          cx1 <= input.opening.x + input.opening.w + 1e-6 &&
          y0 >= input.opening.y - 1e-6 &&
          y1 <= input.opening.y + input.opening.h + 1e-6
        ) {
          continue;
        }
      }
      const overlapsOpen = Boolean(input.opening && input.opening.w > 0 && input.opening.h > 0 && rectsOverlap(cellRect, input.opening));
      const isFull = nearEqual(cw, input.tileLengthMm, 1e-4) && nearEqual(ch, input.tileHeightMm, 1e-4) && !overlapsOpen;
      const isNarrow = cw + 1e-4 < input.minCutMm || ch + 1e-4 < input.minCutMm;

      if (isFull) {
        fullTiles++;
        rowFull++;
      } else {
        cutPieces++;
        rowCut++;
      }
      if (isNarrow) narrowCount++;

      pieces.push({ xMm: cx0, yMm: y0, wMm: cw, hMm: ch, isFull, isNarrow });
    }

    rows.push({
      row: r + 1,
      starterMm: pieces.length ? roundTo(pieces[0].wMm, 2) : 0,
      endMm: pieces.length ? roundTo(pieces[pieces.length - 1].wMm, 2) : 0,
      fullCount: rowFull,
      cutCount: rowCut,
      pieces,
    });
  }

  return {
    rowCount: rows.length,
    cycleLength,
    fullTiles,
    cutPieces,
    stockNoReuse: fullTiles + cutPieces,
    narrowCount,
    rows,
  };
}

// ============================================================================
// TOOL 23: Tile Pattern Generator
// ============================================================================

export interface PaletteColor {
  id: string;
  name: string;
  hex: string;
  pricePerTile: number;
}

export interface TilePatternInput {
  motifSize: number; // e.g. 2, 3, 4
  motifCells: string[][]; // [row][col] palette ID
  palette: PaletteColor[];
  rotationDeg: 0 | 90 | 180 | 270;
  mirrorX: boolean;
  mirrorY: boolean;
  fieldCols: number;
  fieldRows: number;
  tileSizeMm: number;
}

export interface ColorCountEntry {
  id: string;
  name: string;
  hex: string;
  count: number;
  sharePct: number;
  cost: number;
}

export interface TilePatternResult {
  transformedMotif: string[][];
  fieldGrid: string[][]; // [row][col] -> color id
  totalCells: number;
  uniqueColorsUsed: number;
  colorCounts: ColorCountEntry[];
  totalCost: number;
}

export function transformMotif(
  motif: string[][],
  rotationDeg: 0 | 90 | 180 | 270,
  mirrorX: boolean,
  mirrorY: boolean
): string[][] {
  const n = motif.length;
  let grid = motif.map((r) => [...r]);

  const rotate90 = (g: string[][]): string[][] => {
    const out = Array.from({ length: n }, () => new Array<string>(n));
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        out[c][n - 1 - r] = g[r][c];
      }
    }
    return out;
  };

  const steps = (rotationDeg / 90) % 4;
  for (let s = 0; s < steps; s++) grid = rotate90(grid);

  if (mirrorX) {
    grid = grid.map((row) => [...row].reverse());
  }
  if (mirrorY) {
    grid = [...grid].reverse();
  }
  return grid;
}

export function generateTilePattern(input: TilePatternInput): TilePatternResult {
  const m = input.motifSize;
  const transformedMotif = transformMotif(input.motifCells, input.rotationDeg, input.mirrorX, input.mirrorY);
  const counts = new Map<string, number>();
  const fieldGrid: string[][] = [];

  for (let r = 0; r < input.fieldRows; r++) {
    const rowArr: string[] = [];
    for (let c = 0; c < input.fieldCols; c++) {
      const colorId = transformedMotif[r % m][c % m];
      rowArr.push(colorId);
      counts.set(colorId, (counts.get(colorId) ?? 0) + 1);
    }
    fieldGrid.push(rowArr);
  }

  const totalCells = input.fieldRows * input.fieldCols;
  const colorCounts: ColorCountEntry[] = input.palette
    .map((p) => {
      const count = counts.get(p.id) ?? 0;
      return {
        id: p.id,
        name: p.name,
        hex: p.hex,
        count,
        sharePct: totalCells > 0 ? roundTo((count / totalCells) * 100, 1) : 0,
        cost: roundTo(count * p.pricePerTile, 2),
      };
    })
    .filter((c) => c.count > 0);

  return {
    transformedMotif,
    fieldGrid,
    totalCells,
    uniqueColorsUsed: colorCounts.length,
    colorCounts,
    totalCost: roundTo(colorCounts.reduce((s, c) => s + c.cost, 0), 2),
  };
}
