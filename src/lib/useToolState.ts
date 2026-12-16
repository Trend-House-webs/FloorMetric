import { useCallback, useEffect, useState } from 'react';
import { UnitSystem } from './units';
import { ValidationMap } from './types';
import { clearProjectFromDevice, loadProjectFromDevice, saveProjectToDevice } from './export';

export interface UseToolStateOptions<TForm, TResult> {
  slug: string;
  exampleUnit: UnitSystem;
  exampleForm: TForm;
  emptyForm: TForm;
  validate: (form: TForm, unit: UnitSystem) => ValidationMap;
  compute: (form: TForm, unit: UnitSystem) => TResult;
  convertFormUnits: (form: TForm, from: UnitSystem, to: UnitSystem) => TForm;
  formatAnnouncement: (res: TResult, unit: UnitSystem) => string;
}

export function useToolState<TForm, TResult>(opts: UseToolStateOptions<TForm, TResult>) {
  const {
    slug,
    exampleUnit,
    exampleForm,
    emptyForm,
    validate,
    compute,
    convertFormUnits,
    formatAnnouncement,
  } = opts;

  const [unitSystem, setUnitSystem] = useState<UnitSystem>(exampleUnit);
  const [form, setForm] = useState<TForm>(exampleForm);
  const [errors, setErrors] = useState<ValidationMap>({});
  const [result, setResult] = useState<TResult>(() => compute(exampleForm, exampleUnit));
  const [submittedForm, setSubmittedForm] = useState<TForm>(exampleForm);
  const [submittedUnit, setSubmittedUnit] = useState<UnitSystem>(exampleUnit);
  const [isStale, setIsStale] = useState(false);
  const [hasSavedDevice, setHasSavedDevice] = useState(false);
  const [deviceStatusMsg, setDeviceStatusMsg] = useState<string | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  useEffect(() => {
    const saved = loadProjectFromDevice<{ unitSystem: UnitSystem; form: TForm }>(slug);
    if (saved) {
      setHasSavedDevice(true);
    }
  }, [slug]);

  const hasValidationError = Object.values(errors).some(Boolean);

  const updateForm = useCallback(
    (updater: TForm | ((prev: TForm) => TForm)) => {
      setForm((prev) => {
        const next = typeof updater === 'function' ? (updater as (p: TForm) => TForm)(prev) : updater;
        const nextErrors = validate(next, unitSystem);
        setErrors(nextErrors);
        setIsStale(true);
        setDeviceStatusMsg(null);
        return next;
      });
    },
    [unitSystem, validate]
  );

  const toggleUnitSystem = useCallback(
    (nextUnit: UnitSystem) => {
      if (nextUnit === unitSystem) return;
      const converted = convertFormUnits(form, unitSystem, nextUnit);
      const nextErrors = validate(converted, nextUnit);
      setUnitSystem(nextUnit);
      setForm(converted);
      setErrors(nextErrors);

      const hasErr = Object.values(nextErrors).some(Boolean);
      if (!hasErr && !isStale) {
        const nextRes = compute(converted, nextUnit);
        setResult(nextRes);
        setSubmittedForm(converted);
        setSubmittedUnit(nextUnit);
        setLiveAnnouncement(formatAnnouncement(nextRes, nextUnit));
      } else {
        setIsStale(true);
      }
    },
    [compute, convertFormUnits, form, formatAnnouncement, isStale, unitSystem, validate]
  );

  const handleSubmit = useCallback(() => {
    const nextErrors = validate(form, unitSystem);
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      setIsStale(true);
      return;
    }
    const nextRes = compute(form, unitSystem);
    setResult(nextRes);
    setSubmittedForm(form);
    setSubmittedUnit(unitSystem);
    setIsStale(false);
    setLiveAnnouncement(formatAnnouncement(nextRes, unitSystem));
  }, [compute, form, formatAnnouncement, unitSystem, validate]);

  const loadExample = useCallback(() => {
    setUnitSystem(exampleUnit);
    setForm(exampleForm);
    setErrors({});
    const nextRes = compute(exampleForm, exampleUnit);
    setResult(nextRes);
    setSubmittedForm(exampleForm);
    setSubmittedUnit(exampleUnit);
    setIsStale(false);
    setDeviceStatusMsg('Loaded worked example.');
    setLiveAnnouncement(formatAnnouncement(nextRes, exampleUnit));
  }, [compute, exampleForm, exampleUnit, formatAnnouncement]);

  const reset = useCallback(() => {
    clearProjectFromDevice(slug);
    setHasSavedDevice(false);
    setForm(emptyForm);
    setErrors(validate(emptyForm, unitSystem));
    setIsStale(true);
    setDeviceStatusMsg('Project cleared.');
    setLiveAnnouncement('Project cleared. Enter measurements or load the example.');
  }, [emptyForm, slug, unitSystem, validate]);

  const saveDevice = useCallback(() => {
    const ok = saveProjectToDevice(slug, { unitSystem, form });
    if (ok) {
      setHasSavedDevice(true);
      setDeviceStatusMsg('Saved on this device.');
    }
  }, [form, slug, unitSystem]);

  const clearDevice = useCallback(() => {
    clearProjectFromDevice(slug);
    setHasSavedDevice(false);
    setDeviceStatusMsg('Saved measurement cleared.');
  }, [slug]);

  const applyFormAndSubmit = useCallback(
    (nextForm: TForm, targetUnit?: UnitSystem) => {
      const effectiveUnit = targetUnit ?? unitSystem;
      const nextErrors = validate(nextForm, effectiveUnit);
      setUnitSystem(effectiveUnit);
      setForm(nextForm);
      setErrors(nextErrors);
      if (!Object.values(nextErrors).some(Boolean)) {
        const nextRes = compute(nextForm, effectiveUnit);
        setResult(nextRes);
        setSubmittedForm(nextForm);
        setSubmittedUnit(effectiveUnit);
        setIsStale(false);
        setLiveAnnouncement(formatAnnouncement(nextRes, effectiveUnit));
      } else {
        setIsStale(true);
      }
    },
    [compute, formatAnnouncement, unitSystem, validate]
  );

  return {
    unitSystem,
    form,
    errors,
    result,
    submittedForm,
    submittedUnit,
    isStale,
    hasValidationError,
    liveAnnouncement,
    hasSavedDevice,
    deviceStatusMsg,
    updateForm,
    toggleUnitSystem,
    handleSubmit,
    loadExample,
    reset,
    saveDevice,
    clearDevice,
    applyFormAndSubmit,
  };
}
