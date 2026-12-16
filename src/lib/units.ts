export type UnitSystem = 'imperial' | 'metric';
export type LengthUnit = 'ft' | 'in' | 'm' | 'cm' | 'mm';
export type AreaUnit = 'sq_ft' | 'sq_m';

export const MM_PER_INCH = 25.4;
export const MM_PER_FOOT = 304.8;
export const MM_PER_CM = 10;
export const MM_PER_METER = 1000;
export const SQM_PER_SQFT = 0.09290304;
export const KG_PER_LB = 0.45359237;

export function roundTo(value: number, decimals = 6): number {
  if (!Number.isFinite(value)) return value;
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON * Math.sign(value || 1)) * factor) / factor;
}

/**
 * Decimal-safe ceiling so exact boundaries like 198 / 22 = 9.000000000000002
 * stay at 9, while 198.01 / 22 = 9.0004545... rounds up to 10.
 */
export function safeCeil(value: number, eps = 1e-9): number {
  if (!Number.isFinite(value)) return NaN;
  if (value <= 0) return 0;
  return Math.ceil(value - eps);
}

export function safeFloor(value: number, eps = 1e-9): number {
  if (!Number.isFinite(value)) return NaN;
  return Math.floor(value + eps);
}

export function nearZero(value: number, eps = 1e-7): boolean {
  return Math.abs(value) <= eps;
}

export function nearEqual(a: number, b: number, eps = 1e-7): boolean {
  return Math.abs(a - b) <= eps;
}

export interface ParseResult {
  ok: boolean;
  value?: number;
  error?: string;
}

/**
 * Parses decimals ("12.5"), common fractions ("1/4", "1 1/2", "12-1/2"),
 * or feet+inches ("12' 6\"", "12ft 6in") when allowFeetInches is true.
 * Rejects blanks, NaN, invalid fractions (e.g. 1/0), and disallowed negatives/zeros.
 */
export function parseNumberOrFraction(
  raw: string,
  options: {
    min?: number;
    max?: number;
    allowZero?: boolean;
    integerOnly?: boolean;
    label?: string;
    allowFeetInches?: boolean;
    defaultUnitForFeetInches?: 'ft' | 'in';
  } = {}
): ParseResult {
  const {
    min,
    max,
    allowZero = false,
    integerOnly = false,
    label = 'Value',
    allowFeetInches = false,
    defaultUnitForFeetInches = 'ft',
  } = options;

  const trimmed = String(raw ?? '').trim();
  if (!trimmed) {
    return { ok: false, error: `${label} is required.` };
  }

  let parsed: number | null = null;

  // Check feet + inches notation e.g. 12' 6", 12'6", 12ft 6in, 12' 6 1/2"
  if (allowFeetInches && /['"ftin]/i.test(trimmed)) {
    const ftInMatch = trimmed.match(
      /^\s*(-?\d+(?:\.\d+)?)\s*(?:'|ft|feet)\s*(?:(\d+(?:\.\d+)?(?:\s+\d+\/\d+|-\d+\/\d+)?|\d+\/\d+)\s*(?:"|in|inch|inches)?)?\s*$/i
    );
    if (ftInMatch) {
      const feetPart = Number(ftInMatch[1]);
      let inchesPart = 0;
      if (ftInMatch[2]) {
        const sub = parseSimpleFractionOrNumber(ftInMatch[2]);
        if (sub === null) {
          return { ok: false, error: `${label} has an invalid inches fraction.` };
        }
        inchesPart = sub;
      }
      if (!Number.isFinite(feetPart) || !Number.isFinite(inchesPart)) {
        return { ok: false, error: `${label} must be a valid measurement.` };
      }
      if (feetPart < 0 || inchesPart < 0) {
        return { ok: false, error: `${label} cannot be negative.` };
      }
      const totalInches = feetPart * 12 + inchesPart;
      parsed = defaultUnitForFeetInches === 'ft' ? totalInches / 12 : totalInches;
    } else {
      const inOnlyMatch = trimmed.match(/^\s*(.+?)\s*(?:"|in|inch|inches)\s*$/i);
      if (inOnlyMatch) {
        const sub = parseSimpleFractionOrNumber(inOnlyMatch[1]);
        if (sub === null) {
          return { ok: false, error: `${label} has an invalid fraction.` };
        }
        parsed = defaultUnitForFeetInches === 'ft' ? sub / 12 : sub;
      }
    }
  }

  if (parsed === null) {
    parsed = parseSimpleFractionOrNumber(trimmed);
  }

  if (parsed === null || !Number.isFinite(parsed)) {
    return { ok: false, error: `${label} must be a valid number or fraction (such as 1/4 or 1 1/2).` };
  }

  if (parsed < 0) {
    return { ok: false, error: `${label} cannot be negative.` };
  }

  if (!allowZero && parsed === 0) {
    return { ok: false, error: `${label} must be greater than zero.` };
  }

  if (integerOnly && !Number.isInteger(parsed)) {
    return { ok: false, error: `${label} must be a whole integer.` };
  }

  if (min !== undefined && parsed < min) {
    return { ok: false, error: `${label} must be at least ${min}.` };
  }

  if (max !== undefined && parsed > max) {
    return { ok: false, error: `${label} must be ${max} or less.` };
  }

  return { ok: true, value: parsed };
}

function parseSimpleFractionOrNumber(str: string): number | null {
  const s = str.trim();
  if (!s) return null;

  // Reject characters outside digits, decimal point, space, slash, hyphen, plus
  if (!/^[+-]?\d[\d\s./-]*$/.test(s)) {
    return null;
  }

  // Plain decimal or integer
  if (/^[+-]?\d+(?:\.\d+)?$/.test(s)) {
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  // Mixed fraction: "1 1/2" or "1-1/2"
  const mixedMatch = s.match(/^([+-]?\d+)[\s-]+(\d+)\/(\d+)$/);
  if (mixedMatch) {
    const whole = Number(mixedMatch[1]);
    const num = Number(mixedMatch[2]);
    const den = Number(mixedMatch[3]);
    if (den === 0 || !Number.isFinite(whole) || !Number.isFinite(num) || !Number.isFinite(den)) {
      return null;
    }
    const sign = whole < 0 ? -1 : 1;
    return whole + sign * (num / den);
  }

  // Simple fraction: "1/4"
  const fracMatch = s.match(/^([+-]?\d+)\/(\d+)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (den === 0 || !Number.isFinite(num) || !Number.isFinite(den)) {
      return null;
    }
    return num / den;
  }

  return null;
}

export function toMm(value: number, unit: LengthUnit): number {
  switch (unit) {
    case 'mm':
      return value;
    case 'cm':
      return value * MM_PER_CM;
    case 'm':
      return value * MM_PER_METER;
    case 'in':
      return value * MM_PER_INCH;
    case 'ft':
      return value * MM_PER_FOOT;
  }
}

export function fromMm(mm: number, unit: LengthUnit): number {
  switch (unit) {
    case 'mm':
      return mm;
    case 'cm':
      return mm / MM_PER_CM;
    case 'm':
      return mm / MM_PER_METER;
    case 'in':
      return mm / MM_PER_INCH;
    case 'ft':
      return mm / MM_PER_FOOT;
  }
}

export function toSqM(value: number, unit: AreaUnit): number {
  return unit === 'sq_m' ? value : value * SQM_PER_SQFT;
}

export function fromSqM(sqM: number, unit: AreaUnit): number {
  return unit === 'sq_m' ? sqM : sqM / SQM_PER_SQFT;
}

export function convertLengthString(raw: string, fromUnit: LengthUnit, toUnit: LengthUnit, decimals = 3): string {
  const parsed = parseNumberOrFraction(raw, { allowZero: true, allowFeetInches: true, defaultUnitForFeetInches: fromUnit === 'in' ? 'in' : 'ft' });
  if (!parsed.ok || parsed.value === undefined) return raw;
  const mm = toMm(parsed.value, fromUnit);
  const converted = roundTo(fromMm(mm, toUnit), decimals);
  return formatInputNumber(converted, decimals);
}

export function convertAreaString(raw: string, fromUnit: AreaUnit, toUnit: AreaUnit, decimals = 3): string {
  const parsed = parseNumberOrFraction(raw, { allowZero: true });
  if (!parsed.ok || parsed.value === undefined) return raw;
  const sqM = toSqM(parsed.value, fromUnit);
  const converted = roundTo(fromSqM(sqM, toUnit), decimals);
  return formatInputNumber(converted, decimals);
}

export function formatInputNumber(value: number, maxDecimals = 3): string {
  const r = roundTo(value, maxDecimals);
  return String(r);
}

export function formatNum(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = roundTo(value, decimals);
  return rounded.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

export function formatCurrency(value: number, symbol = '$'): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = roundTo(value, 2);
  const formatted = rounded.toLocaleString('en-US', {
    minimumFractionDigits: Math.abs(rounded % 1) < 1e-6 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${symbol}${formatted}`;
}

export function formatLengthFromMm(mm: number, unit: LengthUnit, decimals = 2): string {
  const val = fromMm(mm, unit);
  return `${formatNum(val, decimals)} ${unit}`;
}

export function formatAreaFromSqM(sqM: number, unit: AreaUnit, decimals = 2): string {
  const val = fromSqM(sqM, unit);
  return `${formatNum(val, decimals)} ${unit === 'sq_ft' ? 'sq ft' : 'm²'}`;
}

export function formatAreaUnitLabel(unit: AreaUnit): string {
  return unit === 'sq_ft' ? 'sq ft' : 'm²';
}
