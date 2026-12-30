import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  IonAlert,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/react';
import {
  addOutline,
  checkmarkOutline,
  removeOutline,
  trashOutline,
} from 'ionicons/icons';
import {
  CUSTOM_UNIT_OPTION,
  DEFAULT_HABIT_TIME,
  HABIT_COLORS,
  HABIT_COLOR_MAP,
  MAX_HABIT_TIMES,
  PRESET_UNITS,
  REMINDER_OFFSET_OPTIONS,
  WEEKDAYS,
  getContrastIconColor,
  getHabitIconLabel,
  getHabitIconSrc,
} from '../constants/habitOptions';
import { requestNotificationPermission } from '../services/notifications';
import IconPickerModal from './IconPickerModal';
import {
  classifyGoalChange,
  formatGoalValue,
  resolveCheckInValueAfterGoalChange,
} from '../services/goals';
import {
  createEmptyHabitForm,
  habitToFormInput,
  isHabitFormDirty,
  isHabitFormValid,
  toGoalConfig,
  validateHabitForm,
} from '../services/habitForm';
import type {
  CheckMode,
  FrequencyType,
  HabitFormInput,
  HabitType,
  HabitWithMeta,
  WeekdayNumber,
} from '../types/habit';
import { getTodayLocalDate } from '../utils/date';

interface IonBackButtonEvent extends Event {
  detail: {
    register: (
      priority: number,
      handler: (processNextHandler: () => void) => void | Promise<void>,
    ) => void;
  };
}

interface HabitFormModalProps {
  isOpen: boolean;
  editingHabit: HabitWithMeta | null;
  availableUnits?: readonly string[];
  onClose: () => void;
  onSave: (input: HabitFormInput, editingId: string | null) => Promise<void>;
}

const MODAL_BACK_PRIORITY = 105;

const HabitFormModal: React.FC<HabitFormModalProps> = ({
  isOpen,
  editingHabit,
  availableUnits = PRESET_UNITS,
  onClose,
  onSave,
}) => {
  const today = useMemo(() => getTodayLocalDate(), [isOpen]);
  const [initialForm, setInitialForm] = useState<HabitFormInput>(() =>
    createEmptyHabitForm(today),
  );
  const [form, setForm] = useState<HabitFormInput>(() =>
    createEmptyHabitForm(today),
  );
  const [touched, setTouched] = useState<{
    name?: boolean;
    target?: boolean;
    unit?: boolean;
    startDate?: boolean;
    frequency?: boolean;
    habitTimes?: boolean;
  }>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showDiscardAlert, setShowDiscardAlert] = useState(false);
  const [goalChangeAlertMsg, setGoalChangeAlertMsg] = useState<string | null>(
    null,
  );
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);
  const [notifDeniedMsg, setNotifDeniedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const base = editingHabit
      ? habitToFormInput(editingHabit, availableUnits)
      : createEmptyHabitForm(today);
    setInitialForm(base);
    setForm(base);
    setTouched({});
    setSaveError(null);
    setIsSaving(false);
    setShowDiscardAlert(false);
    setGoalChangeAlertMsg(null);
    setIsIconPickerOpen(false);
    setNotifDeniedMsg(null);
  }, [isOpen, editingHabit, today, availableUnits]);

  const errors = useMemo(() => validateHabitForm(form, today), [form, today]);
  const isValid = useMemo(() => isHabitFormValid(form, today), [form, today]);
  const isDirty = useMemo(
    () => isHabitFormDirty(initialForm, form),
    [initialForm, form],
  );

  const requestClose = useCallback(() => {
    if (isSaving) return;
    if (isDirty) {
      setShowDiscardAlert(true);
    } else {
      onClose();
    }
  }, [isDirty, isSaving, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const handleBack = (ev: Event) => {
      const event = ev as IonBackButtonEvent;
      event.detail.register(MODAL_BACK_PRIORITY, () => {
        if (isIconPickerOpen) {
          setIsIconPickerOpen(false);
          return;
        }
        if (goalChangeAlertMsg !== null) {
          setGoalChangeAlertMsg(null);
          return;
        }
        if (showDiscardAlert) {
          setShowDiscardAlert(false);
          return;
        }
        requestClose();
      });
    };
    document.addEventListener('ionBackButton', handleBack);
    return () => document.removeEventListener('ionBackButton', handleBack);
  }, [isOpen, isIconPickerOpen, showDiscardAlert, goalChangeAlertMsg, requestClose]);

  const handleToggleDay = (day: WeekdayNumber) => {
    setTouched((prev) => ({ ...prev, frequency: true }));
    setForm((prev) => {
      const exists = prev.daysOfWeek.includes(day);
      const nextDays = exists
        ? prev.daysOfWeek.filter((d) => d !== day)
        : [...prev.daysOfWeek, day].sort((a, b) => a - b);
      return { ...prev, daysOfWeek: nextDays };
    });
  };

  const performSave = async () => {
    setIsSaving(true);
    setSaveError(null);
    try {
      await onSave(form, editingHabit?.id ?? null);
      onClose();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal menyimpan habit.';
      setSaveError(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (event?: React.FormEvent) => {
    if (event) event.preventDefault();
    setTouched({
      name: true,
      target: true,
      unit: true,
      startDate: true,
      frequency: true,
      habitTimes: true,
    });
    if (!isValid || isSaving) return;

    if (editingHabit) {
      const nextGoal = toGoalConfig(form);
      const changeKind = classifyGoalChange(editingHabit.currentGoal, nextGoal);
      if (changeKind !== 'none') {
        const currentTodayValue = editingHabit.checkInValues[today] ?? 0;
        const resolution = resolveCheckInValueAfterGoalChange({
          prevGoal: editingHabit.currentGoal,
          nextGoal,
          currentValue: currentTodayValue,
        });
        let msg =
          'Aturan baru berlaku mulai hari ini dan riwayat lama tidak berubah.';
        if (resolution.willLoseTodayValue) {
          const unitLabel = editingHabit.currentGoal.unit
            ? ` ${editingHabit.currentGoal.unit}`
            : '';
          msg += ` Nilai hari ini (${formatGoalValue(currentTodayValue)}${unitLabel}) akan dihapus.`;
        }
        setGoalChangeAlertMsg(msg);
        return;
      }
    }

    await performSave();
  };

  const handleAddTime = () => {
    setTouched((prev) => ({ ...prev, habitTimes: true }));
    setForm((prev) => {
      if (prev.habitTimes.length >= MAX_HABIT_TIMES) return prev;
      const used = new Set(prev.habitTimes);
      let candidate = DEFAULT_HABIT_TIME;
      if (used.has(candidate)) {
        for (let h = 0; h < 24; h += 1) {
          const next = `${String(h).padStart(2, '0')}:00`;
          if (!used.has(next)) {
            candidate = next;
            break;
          }
        }
      }
      return {
        ...prev,
        habitTimes: [...prev.habitTimes, candidate].sort(),
      };
    });
  };

  const handleUpdateTime = (index: number, value: string) => {
    setTouched((prev) => ({ ...prev, habitTimes: true }));
    setForm((prev) => {
      const next = [...prev.habitTimes];
      next[index] = value;
      return { ...prev, habitTimes: next };
    });
  };

  const handleSortTimesOnBlur = () => {
    setForm((prev) => ({
      ...prev,
      habitTimes: [...prev.habitTimes].sort(),
    }));
  };

  const handleRemoveTime = (index: number) => {
    setTouched((prev) => ({ ...prev, habitTimes: true }));
    setForm((prev) => {
      if (prev.habitTimes.length <= 1) return prev;
      return {
        ...prev,
        habitTimes: prev.habitTimes.filter((_, idx) => idx !== index),
      };
    });
  };

  const handleToggleReminder = async (enabled: boolean) => {
    if (!enabled) {
      setNotifDeniedMsg(null);
      setForm((prev) => ({ ...prev, reminderEnabled: false }));
      return;
    }
    const granted = await requestNotificationPermission();
    if (!granted) {
      setNotifDeniedMsg(
        'Izin notifikasi ditolak. Aktifkan di Pengaturan HP > Aplikasi > Streakwise > Notifikasi.',
      );
      setForm((prev) => ({ ...prev, reminderEnabled: false }));
      return;
    }
    setNotifDeniedMsg(null);
    setForm((prev) => ({ ...prev, reminderEnabled: true }));
  };

  return (
    <IonModal
      isOpen={isOpen}
      canDismiss={async (_data, role) => {
        if (role === 'gesture' && isDirty) {
          setShowDiscardAlert(true);
          return false;
        }
        return true;
      }}
      onDidDismiss={() => {
        if (!showDiscardAlert) {
          onClose();
        }
      }}
    >
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton type="button" onClick={requestClose} disabled={isSaving}>
              Batal
            </IonButton>
          </IonButtons>
          <IonTitle>{editingHabit ? 'Edit habit' : 'Habit baru'}</IonTitle>
          <IonButtons slot="end">
            <IonButton
              type="button"
              strong
              color="primary"
              disabled={!isValid || isSaving}
              onClick={() => void handleSubmit()}
            >
              Simpan
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <form
          className="sw-form"
          onSubmit={(e) => void handleSubmit(e)}
          noValidate
        >
          {saveError && (
            <div className="sw-form-banner-error" role="alert">
              {saveError}
            </div>
          )}

          {/* 1. Nama */}
          <div className="sw-field">
            <label htmlFor="habit-name" className="sw-label">
              Nama <span className="sw-required" aria-hidden="true">*</span>
            </label>
            <input
              id="habit-name"
              name="name"
              type="text"
              className={`sw-input${touched.name && errors.name ? ' is-invalid' : ''}`}
              placeholder="Contoh: Baca 10 halaman"
              value={form.name}
              required
              aria-invalid={touched.name && Boolean(errors.name)}
              aria-describedby={touched.name && errors.name ? 'habit-name-error' : undefined}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
            />
            {touched.name && errors.name && (
              <span id="habit-name-error" className="sw-field-error" role="alert">
                {errors.name}
              </span>
            )}
          </div>

          {/* 2. Ikon (PRD 6.5) */}
          <div className="sw-field">
            <span className="sw-label">
              Ikon <span className="sw-required" aria-hidden="true">*</span>
            </span>
            <button
              type="button"
              className="sw-icon-trigger"
              onClick={() => setIsIconPickerOpen(true)}
            >
              <span
                className="sw-habit-icon-badge"
                style={{
                  backgroundColor: `color-mix(in oklab, ${(HABIT_COLOR_MAP[form.color] ?? HABIT_COLOR_MAP.orange).cssVar} 18%, transparent)`,
                  color: (HABIT_COLOR_MAP[form.color] ?? HABIT_COLOR_MAP.orange).cssVar,
                }}
                aria-hidden="true"
              >
                <IonIcon icon={getHabitIconSrc(form.icon)} />
              </span>
              <span className="sw-icon-trigger-meta">
                <span className="sw-icon-trigger-name">
                  {getHabitIconLabel(form.icon)}
                </span>
                <span className="sw-caption">Pilih ikon</span>
              </span>
            </button>
          </div>

          {/* 3. Warna (PRD 6.4: grid 3x6) */}
          <fieldset className="sw-fieldset">
            <legend className="sw-label">
              Warna <span className="sw-required" aria-hidden="true">*</span>
            </legend>
            <div className="sw-color-grid">
              {HABIT_COLORS.map((opt) => {
                const selected = form.color === opt.key;
                const checkColor = getContrastIconColor(opt.hex);
                return (
                  <button
                    key={opt.key}
                    type="button"
                    className={`sw-color-swatch${selected ? ' is-selected' : ''}`}
                    style={{
                      backgroundColor: opt.cssVar,
                      color: checkColor,
                    }}
                    aria-label={opt.label}
                    aria-pressed={selected}
                    title={opt.label}
                    onClick={() => setForm((prev) => ({ ...prev, color: opt.key }))}
                  >
                    {selected && (
                      <IonIcon icon={checkmarkOutline} aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 4. Tipe (PRD 6.1 & 6.2) */}
          <fieldset className="sw-fieldset">
            <legend className="sw-label">
              Tipe <span className="sw-required" aria-hidden="true">*</span>
            </legend>
            <div className="sw-freq-options">
              {(
                [
                  { value: 'yes_no', label: 'Ya/Tidak' },
                  { value: 'count', label: 'Hitungan' },
                ] as { value: HabitType; label: string }[]
              ).map((opt) => {
                const selected = form.habitType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={`sw-chip${selected ? ' is-selected' : ''}`}
                    aria-pressed={selected}
                    onClick={() =>
                      setForm((prev) => ({ ...prev, habitType: opt.value }))
                    }
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {form.habitType === 'count' && (
              <div className="sw-form-subpanel">
                <div className="sw-field">
                  <label htmlFor="habit-target" className="sw-label">
                    Target harian{' '}
                    <span className="sw-required" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="habit-target"
                    name="targetInput"
                    type="text"
                    inputMode="decimal"
                    className={`sw-input${touched.target && errors.target ? ' is-invalid' : ''}`}
                    placeholder="Contoh: 8 atau 2,5"
                    value={form.targetInput}
                    aria-invalid={touched.target && Boolean(errors.target)}
                    aria-describedby={
                      touched.target && errors.target
                        ? 'habit-target-error'
                        : undefined
                    }
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        targetInput: e.target.value,
                      }))
                    }
                    onBlur={() =>
                      setTouched((prev) => ({ ...prev, target: true }))
                    }
                  />
                  {touched.target && errors.target && (
                    <span
                      id="habit-target-error"
                      className="sw-field-error"
                      role="alert"
                    >
                      {errors.target}
                    </span>
                  )}
                </div>

                <fieldset className="sw-fieldset">
                  <legend className="sw-label">
                    Satuan{' '}
                    <span className="sw-required" aria-hidden="true">*</span>
                  </legend>
                  <div className="sw-freq-options">
                    {availableUnits.map((unit) => {
                      const selected = form.unitOption === unit;
                      return (
                        <button
                          key={unit}
                          type="button"
                          className={`sw-chip${selected ? ' is-selected' : ''}`}
                          aria-pressed={selected}
                          onClick={() => {
                            setTouched((prev) => ({ ...prev, unit: true }));
                            setForm((prev) => ({ ...prev, unitOption: unit }));
                          }}
                        >
                          {unit}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      className={`sw-chip${form.unitOption === CUSTOM_UNIT_OPTION ? ' is-selected' : ''}`}
                      aria-pressed={form.unitOption === CUSTOM_UNIT_OPTION}
                      onClick={() => {
                        setTouched((prev) => ({ ...prev, unit: true }));
                        setForm((prev) => ({
                          ...prev,
                          unitOption: CUSTOM_UNIT_OPTION,
                        }));
                      }}
                    >
                      Satuan lain…
                    </button>
                  </div>

                  {form.unitOption === CUSTOM_UNIT_OPTION && (
                    <input
                      id="habit-custom-unit"
                      name="customUnit"
                      type="text"
                      maxLength={12}
                      className={`sw-input${touched.unit && errors.unit ? ' is-invalid' : ''}`}
                      placeholder="1–12 karakter (mis. push-up)"
                      value={form.customUnit}
                      aria-label="Satuan custom"
                      aria-invalid={touched.unit && Boolean(errors.unit)}
                      aria-describedby={
                        touched.unit && errors.unit
                          ? 'habit-unit-error'
                          : undefined
                      }
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          customUnit: e.target.value,
                        }))
                      }
                      onBlur={() =>
                        setTouched((prev) => ({ ...prev, unit: true }))
                      }
                    />
                  )}

                  {touched.unit && errors.unit && (
                    <span
                      id="habit-unit-error"
                      className="sw-field-error"
                      role="alert"
                    >
                      {errors.unit}
                    </span>
                  )}
                </fieldset>

                <fieldset className="sw-fieldset">
                  <legend className="sw-label">Cara check</legend>
                  <div className="sw-freq-options">
                    {(
                      [
                        { value: 'add_one', label: 'Tambah 1' },
                        { value: 'total', label: 'Input total' },
                      ] as { value: CheckMode; label: string }[]
                    ).map((opt) => {
                      const selected = form.checkMode === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          className={`sw-chip${selected ? ' is-selected' : ''}`}
                          aria-pressed={selected}
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              checkMode: opt.value,
                            }))
                          }
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <span className="sw-caption">
                    {form.checkMode === 'total'
                      ? 'Ketuk tombol check untuk mengisi total harian sekaligus.'
                      : 'Setiap ketukan menambah 1 menuju target harian.'}
                  </span>
                </fieldset>
              </div>
            )}
          </fieldset>

          {/* 5. Frekuensi */}
          <fieldset className="sw-fieldset">
            <legend className="sw-label">
              Frekuensi <span className="sw-required" aria-hidden="true">*</span>
            </legend>
            <div className="sw-freq-options">
              {(
                [
                  { value: 'daily', label: 'Setiap hari' },
                  { value: 'specific_days', label: 'Hari tertentu' },
                  { value: 'times_per_week', label: 'X kali seminggu' },
                ] as { value: FrequencyType; label: string }[]
              ).map((opt) => {
                const selected = form.frequencyType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={`sw-chip${selected ? ' is-selected' : ''}`}
                    aria-pressed={selected}
                    onClick={() => {
                      setTouched((prev) => ({ ...prev, frequency: true }));
                      setForm((prev) => ({ ...prev, frequencyType: opt.value }));
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {form.frequencyType === 'specific_days' && (
              <div className="sw-weekday-row" role="group" aria-label="Pilih hari">
                {WEEKDAYS.map((day) => {
                  const selected = form.daysOfWeek.includes(day.value);
                  return (
                    <button
                      key={day.value}
                      type="button"
                      className={`sw-day-chip${selected ? ' is-selected' : ''}`}
                      aria-label={day.fullLabel}
                      aria-pressed={selected}
                      onClick={() => handleToggleDay(day.value)}
                    >
                      {day.shortLabel}
                    </button>
                  );
                })}
              </div>
            )}

            {form.frequencyType === 'times_per_week' && (
              <div className="sw-stepper">
                <button
                  type="button"
                  className="sw-stepper-btn"
                  aria-label="Kurangi target mingguan"
                  disabled={form.timesPerWeek <= 1}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      timesPerWeek: Math.max(1, prev.timesPerWeek - 1),
                    }))
                  }
                >
                  <IonIcon icon={removeOutline} aria-hidden="true" />
                </button>
                <span className="sw-stepper-value" aria-live="polite">
                  {form.timesPerWeek} kali seminggu
                </span>
                <button
                  type="button"
                  className="sw-stepper-btn"
                  aria-label="Tambah target mingguan"
                  disabled={form.timesPerWeek >= 6}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      timesPerWeek: Math.min(6, prev.timesPerWeek + 1),
                    }))
                  }
                >
                  <IonIcon icon={addOutline} aria-hidden="true" />
                </button>
              </div>
            )}

            {touched.frequency && errors.frequency && (
              <span className="sw-field-error" role="alert">
                {errors.frequency}
              </span>
            )}
          </fieldset>

          {/* 5. Tanggal mulai */}
          <div className="sw-field">
            <label htmlFor="habit-start-date" className="sw-label">
              Tanggal mulai <span className="sw-required" aria-hidden="true">*</span>
            </label>
            <input
              id="habit-start-date"
              name="startDate"
              type="date"
              max={today}
              required
              className={`sw-input${touched.startDate && errors.startDate ? ' is-invalid' : ''}`}
              value={form.startDate}
              aria-invalid={touched.startDate && Boolean(errors.startDate)}
              aria-describedby={
                touched.startDate && errors.startDate
                  ? 'habit-start-date-error'
                  : undefined
              }
              onChange={(e) =>
                setForm((prev) => ({ ...prev, startDate: e.target.value }))
              }
              onBlur={() => setTouched((prev) => ({ ...prev, startDate: true }))}
            />
            {touched.startDate && errors.startDate && (
              <span id="habit-start-date-error" className="sw-field-error" role="alert">
                {errors.startDate}
              </span>
            )}
          </div>

          {/* 7. Waktu kebiasaan (PRD 6.6) */}
          <fieldset className="sw-fieldset">
            <legend className="sw-label">
              Waktu kebiasaan{' '}
              <span className="sw-required" aria-hidden="true">*</span>
            </legend>
            <div className="sw-times-list">
              {form.habitTimes.map((timeVal, idx) => (
                <div key={idx} className="sw-time-row">
                  <input
                    type="time"
                    className="sw-input sw-time-input"
                    aria-label={`Waktu kebiasaan ${idx + 1}`}
                    value={timeVal}
                    onChange={(e) => handleUpdateTime(idx, e.target.value)}
                    onBlur={handleSortTimesOnBlur}
                  />
                  <button
                    type="button"
                    className="sw-time-delete-btn"
                    aria-label={`Hapus waktu ${timeVal}`}
                    disabled={form.habitTimes.length <= 1}
                    onClick={() => handleRemoveTime(idx)}
                  >
                    <IonIcon icon={trashOutline} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
            {form.habitTimes.length < MAX_HABIT_TIMES && (
              <button
                type="button"
                className="sw-chip sw-add-time-btn"
                onClick={handleAddTime}
              >
                + Tambah waktu
              </button>
            )}
            {touched.habitTimes && errors.habitTimes && (
              <span className="sw-field-error" role="alert">
                {errors.habitTimes}
              </span>
            )}
          </fieldset>

          {/* 8. Pengingat (PRD 6.6) */}
          <div className="sw-field">
            <div className="sw-reminder-toggle-row">
              <span className="sw-label">Pengingat</span>
              <IonToggle
                checked={form.reminderEnabled}
                aria-label="Aktifkan pengingat"
                onIonChange={(e) => {
                  void handleToggleReminder(Boolean(e.detail.checked));
                }}
              />
            </div>

            {form.reminderEnabled && (
              <div className="sw-field">
                <label htmlFor="habit-reminder-offset" className="sw-caption">
                  Ingatkan
                </label>
                <select
                  id="habit-reminder-offset"
                  className="sw-input"
                  value={form.reminderOffsetMin}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      reminderOffsetMin: Number(e.target.value),
                    }))
                  }
                >
                  {REMINDER_OFFSET_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {notifDeniedMsg && (
              <span className="sw-field-error" role="alert">
                {notifDeniedMsg}
              </span>
            )}

            <span className="sw-caption">
              Pengingat berlaku untuk semua waktu kebiasaan di atas. Waktu dapat
              meleset sedikit tanpa alarm presisi.
            </span>
          </div>

          {/* 9. Deskripsi */}
          <div className="sw-field">
            <label htmlFor="habit-description" className="sw-label">
              Deskripsi
            </label>
            <textarea
              id="habit-description"
              name="description"
              rows={3}
              className="sw-input sw-textarea"
              placeholder="Catatan singkat atau alasan kamu membangun habit ini"
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
            />
          </div>
        </form>
      </IonContent>

      <IconPickerModal
        isOpen={isIconPickerOpen}
        selectedKey={form.icon}
        accentCssVar={(HABIT_COLOR_MAP[form.color] ?? HABIT_COLOR_MAP.orange).cssVar}
        onSelect={(icon) => setForm((prev) => ({ ...prev, icon }))}
        onClose={() => setIsIconPickerOpen(false)}
      />

      <IonAlert
        isOpen={goalChangeAlertMsg !== null}
        header="Ubah aturan target?"
        message={goalChangeAlertMsg ?? ''}
        buttons={[
          {
            text: 'Batal',
            role: 'cancel',
            handler: () => setGoalChangeAlertMsg(null),
          },
          {
            text: 'Simpan',
            handler: () => {
              setGoalChangeAlertMsg(null);
              void performSave();
            },
          },
        ]}
        onDidDismiss={() => setGoalChangeAlertMsg(null)}
      />

      <IonAlert
        isOpen={showDiscardAlert}
        header="Buang perubahan?"
        message="Perubahan yang belum disimpan akan hilang."
        buttons={[
          {
            text: 'Lanjut edit',
            role: 'cancel',
            handler: () => setShowDiscardAlert(false),
          },
          {
            text: 'Buang',
            role: 'destructive',
            handler: () => {
              setShowDiscardAlert(false);
              onClose();
            },
          },
        ]}
        onDidDismiss={() => setShowDiscardAlert(false)}
      />
    </IonModal>
  );
};

export default HabitFormModal;
