import React, { useId } from 'react';
import { AlertCircle } from 'lucide-react';

interface UnitInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  unit?: string;
  error?: string;
  hint?: string;
  placeholder?: string;
  inputMode?: 'decimal' | 'text' | 'numeric';
  disabled?: boolean;
}

export const UnitInput: React.FC<UnitInputProps> = ({
  label,
  value,
  onChange,
  unit,
  error,
  hint,
  placeholder,
  inputMode = 'decimal',
  disabled = false,
}) => {
  const id = useId();
  const errorId = `${id}-err`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className="space-y-1 min-w-0">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_minmax(130px,180px)] items-start sm:items-center gap-1.5 sm:gap-3">
        <label htmlFor={id} className="text-[14px] font-medium text-[#344054] leading-snug min-w-0">
          {label}
        </label>
        <div
          className={`flex items-stretch h-11 min-w-0 w-full rounded-[8px] border bg-white overflow-hidden transition-colors focus-within:ring-2 focus-within:ring-[#087B72]/25 focus-within:border-[#087B72] ${
            error ? 'border-[#B42318]' : 'border-[#DCE3E8]'
          } ${disabled ? 'bg-[#F5F7F9] opacity-60' : ''}`}
        >
          <input
            id={id}
            type="text"
            inputMode={inputMode}
            value={value}
            disabled={disabled}
            placeholder={placeholder}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            onChange={(e) => onChange(e.target.value)}
            className="w-full min-w-0 px-3 text-[16px] sm:text-[15px] text-[#101828] tabular-nums bg-transparent focus:outline-none"
          />
          {unit && (
            <span className="px-2.5 flex items-center bg-[#F8FAFC] border-l border-[#DCE3E8] text-[13px] font-medium text-[#475467] whitespace-nowrap shrink-0">
              {unit}
            </span>
          )}
        </div>
      </div>
      {hint && !error && (
        <p id={hintId} className="text-[12px] text-[#475467] sm:text-right">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-[12px] text-[#B42318] flex items-center gap-1 sm:justify-end">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
};

interface PairedInputProps {
  label: string;
  valueA: string;
  valueB: string;
  onChangeA: (v: string) => void;
  onChangeB: (v: string) => void;
  unitA: string;
  unitB: string;
  ariaLabelA: string;
  ariaLabelB: string;
  errorA?: string;
  errorB?: string;
  separator?: string;
}

export const PairedInput: React.FC<PairedInputProps> = ({
  label,
  valueA,
  valueB,
  onChangeA,
  onChangeB,
  unitA,
  unitB,
  ariaLabelA,
  ariaLabelB,
  errorA,
  errorB,
  separator = '×',
}) => {
  const baseId = useId();
  const combinedError = errorA || errorB;
  const errId = `${baseId}-err`;

  return (
    <div className="space-y-1 min-w-0">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_minmax(175px,215px)] items-start sm:items-center gap-1.5 sm:gap-3">
        <span className="text-[14px] font-medium text-[#344054] min-w-0">{label}</span>
        <div className="flex items-center gap-1.5 min-w-0 w-full">
          <div
            className={`flex-1 min-w-0 flex items-stretch h-11 rounded-[8px] border bg-white overflow-hidden focus-within:ring-2 focus-within:ring-[#087B72]/25 focus-within:border-[#087B72] ${
              errorA ? 'border-[#B42318]' : 'border-[#DCE3E8]'
            }`}
          >
            <input
              id={`${baseId}-a`}
              type="text"
              inputMode="decimal"
              aria-label={ariaLabelA}
              aria-invalid={Boolean(errorA)}
              aria-describedby={combinedError ? errId : undefined}
              value={valueA}
              onChange={(e) => onChangeA(e.target.value)}
              className="w-full min-w-0 px-2.5 text-[16px] sm:text-[14px] text-[#101828] tabular-nums bg-transparent focus:outline-none"
            />
            <span className="px-2 flex items-center bg-[#F8FAFC] border-l border-[#DCE3E8] text-[12px] font-medium text-[#475467] shrink-0">
              {unitA}
            </span>
          </div>
          <span className="text-[#475467] text-[13px] shrink-0" aria-hidden="true">
            {separator}
          </span>
          <div
            className={`flex-1 min-w-0 flex items-stretch h-11 rounded-[8px] border bg-white overflow-hidden focus-within:ring-2 focus-within:ring-[#087B72]/25 focus-within:border-[#087B72] ${
              errorB ? 'border-[#B42318]' : 'border-[#DCE3E8]'
            }`}
          >
            <input
              id={`${baseId}-b`}
              type="text"
              inputMode="decimal"
              aria-label={ariaLabelB}
              aria-invalid={Boolean(errorB)}
              aria-describedby={combinedError ? errId : undefined}
              value={valueB}
              onChange={(e) => onChangeB(e.target.value)}
              className="w-full min-w-0 px-2.5 text-[16px] sm:text-[14px] text-[#101828] tabular-nums bg-transparent focus:outline-none"
            />
            <span className="px-2 flex items-center bg-[#F8FAFC] border-l border-[#DCE3E8] text-[12px] font-medium text-[#475467] shrink-0">
              {unitB}
            </span>
          </div>
        </div>
      </div>
      {combinedError && (
        <p id={errId} role="alert" className="text-[12px] text-[#B42318] flex items-center gap-1 sm:justify-end">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{combinedError}</span>
        </p>
      )}
    </div>
  );
};

interface SelectFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  hint?: string;
}

export const SelectField: React.FC<SelectFieldProps> = ({ label, value, onChange, options, hint }) => {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className="space-y-1 min-w-0">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_minmax(130px,215px)] items-start sm:items-center gap-1.5 sm:gap-3">
        <label htmlFor={id} className="text-[14px] font-medium text-[#344054] min-w-0">
          {label}
        </label>
        <select
          id={id}
          value={value}
          aria-describedby={hint ? hintId : undefined}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 min-w-0 w-full px-3 rounded-[8px] border border-[#DCE3E8] bg-white text-[16px] sm:text-[14px] text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#087B72]/25 focus:border-[#087B72]"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
      {hint && (
        <p id={hintId} className="text-[12px] text-[#475467] sm:text-right">
          {hint}
        </p>
      )}
    </div>
  );
};

interface SegmentedFieldProps<T extends string> {
  label: string;
  value: T;
  onChange: (val: T) => void;
  options: { value: T; label: string }[];
}

export function SegmentedField<T extends string>({ label, value, onChange, options }: SegmentedFieldProps<T>) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[1fr_minmax(175px,215px)] items-start sm:items-center gap-1.5 sm:gap-3 min-w-0">
      <span className="text-[14px] font-medium text-[#344054] min-w-0">{label}</span>
      <div className="grid grid-cols-2 gap-2 min-w-0 w-full" role="group" aria-label={label}>
        {options.map((opt) => {
          const active = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(opt.value)}
              className={`min-h-[44px] px-2.5 rounded-[8px] border text-[13px] font-medium whitespace-nowrap truncate transition-colors cursor-pointer ${
                active
                  ? 'bg-[#E6F4F3] border-[#087B72] text-[#087B72] font-semibold'
                  : 'bg-white border-[#DCE3E8] text-[#344054] hover:bg-[#F5F7F9]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
