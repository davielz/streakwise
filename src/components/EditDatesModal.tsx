import React, { useEffect, useMemo, useState } from 'react';
import { addMonths, endOfMonth, startOfMonth } from 'date-fns';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { chevronBackOutline, chevronForwardOutline } from 'ionicons/icons';
import { WEEKDAYS } from '../constants/habitOptions';
import { formatLocalDate, getWeekdayNumber, parseLocalDate } from '../utils/date';

interface IonBackButtonEvent extends Event {
  detail: {
    register: (
      priority: number,
      handler: (processNextHandler: () => void) => void | Promise<void>,
    ) => void;
  };
}

import type { GoalHistoryEntry } from '../types/habit';
import { datesToCheckInValues, isHabitCompletedOnDate } from '../services/goals';

interface EditDatesModalProps {
  isOpen: boolean;
  habitName: string;
  startDate: string;
  today: string;
  checkIns: readonly string[];
  checkInValues?: Readonly<Record<string, number>>;
  goalHistory?: readonly GoalHistoryEntry[];
  colorCssVar: string;
  onToggleDate: (date: string) => void;
  onClose: () => void;
}

const MONTH_FULL_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

const EDIT_DATES_BACK_PRIORITY = 115;

const EditDatesModal: React.FC<EditDatesModalProps> = ({
  isOpen,
  habitName,
  startDate,
  today,
  checkIns,
  checkInValues,
  goalHistory,
  colorCssVar,
  onToggleDate,
  onClose,
}) => {
  const [cursorMonth, setCursorMonth] = useState<Date>(() =>
    startOfMonth(parseLocalDate(today)),
  );

  useEffect(() => {
    if (isOpen) {
      setCursorMonth(startOfMonth(parseLocalDate(today)));
    }
  }, [isOpen, today]);

  useEffect(() => {
    if (!isOpen) return;
    const handleBack = (ev: Event) => {
      const event = ev as IonBackButtonEvent;
      event.detail.register(EDIT_DATES_BACK_PRIORITY, () => {
        onClose();
      });
    };
    document.addEventListener('ionBackButton', handleBack);
    return () => document.removeEventListener('ionBackButton', handleBack);
  }, [isOpen, onClose]);

  const effectiveValues = useMemo(
    () => checkInValues ?? datesToCheckInValues(checkIns),
    [checkInValues, checkIns],
  );
  const minMonth = useMemo(() => startOfMonth(parseLocalDate(startDate)), [startDate]);
  const maxMonth = useMemo(() => startOfMonth(parseLocalDate(today)), [today]);

  const canGoPrev = cursorMonth > minMonth;
  const canGoNext = cursorMonth < maxMonth;

  const calendarCells = useMemo(() => {
    const firstDay = startOfMonth(cursorMonth);
    const lastDay = endOfMonth(cursorMonth);
    const leadingBlanks = getWeekdayNumber(formatLocalDate(firstDay)) - 1; // 0..6 (Sen..Min)
    const cells: ({ date: string; day: number; disabled: boolean } | null)[] = [];

    for (let i = 0; i < leadingBlanks; i += 1) {
      cells.push(null);
    }

    for (let day = 1; day <= lastDay.getDate(); day += 1) {
      const d = new Date(cursorMonth.getFullYear(), cursorMonth.getMonth(), day);
      const dateStr = formatLocalDate(d);
      const disabled = dateStr < startDate || dateStr > today;
      cells.push({ date: dateStr, day, disabled });
    }

    return cells;
  }, [cursorMonth, startDate, today]);

  const monthLabel = `${MONTH_FULL_ID[cursorMonth.getMonth()]} ${cursorMonth.getFullYear()}`;

  return (
    <IonModal isOpen={isOpen} onDidDismiss={onClose}>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonTitle>Edit tanggal</IonTitle>
          <IonButtons slot="end">
            <IonButton strong color="primary" onClick={onClose}>
              Selesai
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <div className="sw-edit-dates-body">
          <p className="sw-caption">{habitName}</p>

          <div className="sw-month-nav">
            <IonButton
              fill="clear"
              className="sw-icon-btn"
              aria-label="Bulan sebelumnya"
              disabled={!canGoPrev}
              onClick={() => setCursorMonth((m) => addMonths(m, -1))}
            >
              <IonIcon slot="icon-only" icon={chevronBackOutline} aria-hidden="true" />
            </IonButton>
            <span className="sw-month-title">{monthLabel}</span>
            <IonButton
              fill="clear"
              className="sw-icon-btn"
              aria-label="Bulan berikutnya"
              disabled={!canGoNext}
              onClick={() => setCursorMonth((m) => addMonths(m, 1))}
            >
              <IonIcon slot="icon-only" icon={chevronForwardOutline} aria-hidden="true" />
            </IonButton>
          </div>

          <div className="sw-month-grid-head" aria-hidden="true">
            {WEEKDAYS.map((w) => (
              <span key={w.value} className="sw-month-weekday">
                {w.shortLabel}
              </span>
            ))}
          </div>

          <div className="sw-month-grid">
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <span key={`blank-${idx}`} className="sw-month-blank" />;
              }
              const isChecked = isHabitCompletedOnDate(
                goalHistory,
                effectiveValues,
                cell.date,
              );
              const isToday = cell.date === today;
              return (
                <button
                  key={cell.date}
                  type="button"
                  className={`sw-month-cell${isChecked ? ' is-checked' : ''}${isToday ? ' is-today' : ''}`}
                  style={
                    isChecked
                      ? { backgroundColor: colorCssVar, borderColor: colorCssVar }
                      : undefined
                  }
                  disabled={cell.disabled}
                  aria-label={`${cell.date}${isChecked ? ', selesai' : ''}${cell.disabled ? ', terkunci' : ''}`}
                  aria-pressed={isChecked}
                  onClick={() => onToggleDate(cell.date)}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <p className="sw-caption">
            Tanggal sebelum tanggal mulai dan masa depan terkunci.
          </p>
        </div>
      </IonContent>
    </IonModal>
  );
};

export default EditDatesModal;
