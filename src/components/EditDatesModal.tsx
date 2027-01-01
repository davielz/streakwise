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
import {
  HABIT_COLOR_MAP,
  WEEKDAYS,
  formatUnitDisplay,
  getContrastIconColor,
} from '../constants/habitOptions';
import { useLang, useT } from '../i18n';
import { getHeatmapLevel, getHeatmapLevelFill } from '../services/heatmap';
import { formatLocalDate, getWeekdayNumber, parseLocalDate } from '../utils/date';

interface IonBackButtonEvent extends Event {
  detail: {
    register: (
      priority: number,
      handler: (processNextHandler: () => void) => void | Promise<void>,
    ) => void;
  };
}

import type { GoalHistoryEntry, HabitColorKey } from '../types/habit';
import {
  datesToCheckInValues,
  formatNumber,
  getCheckInValueOnDate,
  getEffectiveGoalOnDate,
} from '../services/goals';
import TotalInputSheet from './TotalInputSheet';

interface EditDatesModalProps {
  isOpen: boolean;
  habitName: string;
  habitIcon?: string;
  habitColor?: HabitColorKey;
  startDate: string;
  today: string;
  checkIns: readonly string[];
  checkInValues?: Readonly<Record<string, number>>;
  goalHistory?: readonly GoalHistoryEntry[];
  colorCssVar: string;
  onToggleDate: (date: string) => void;
  onSetDateValue?: (date: string, value: number) => void;
  onClose: () => void;
}

const EDIT_DATES_BACK_PRIORITY = 115;

const EditDatesModal: React.FC<EditDatesModalProps> = ({
  isOpen,
  habitName,
  habitIcon = 'water',
  habitColor = 'orange',
  startDate,
  today,
  checkIns,
  checkInValues,
  goalHistory,
  colorCssVar,
  onToggleDate,
  onSetDateValue,
  onClose,
}) => {
  const lang = useLang();
  const tr = useT();
  const [cursorMonth, setCursorMonth] = useState<Date>(() =>
    startOfMonth(parseLocalDate(today)),
  );
  const [totalSheetDate, setTotalSheetDate] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setCursorMonth(startOfMonth(parseLocalDate(today)));
      setTotalSheetDate(null);
    } else {
      setTotalSheetDate(null);
    }
  }, [isOpen, today]);

  useEffect(() => {
    if (!isOpen) return;
    const handleBack = (ev: Event) => {
      const event = ev as IonBackButtonEvent;
      event.detail.register(EDIT_DATES_BACK_PRIORITY, () => {
        if (totalSheetDate !== null) {
          setTotalSheetDate(null);
          return;
        }
        onClose();
      });
    };
    document.addEventListener('ionBackButton', handleBack);
    return () => document.removeEventListener('ionBackButton', handleBack);
  }, [isOpen, totalSheetDate, onClose]);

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

  const monthLabel = `${tr.date.monthsFull[cursorMonth.getMonth()]} ${cursorMonth.getFullYear()}`;

  return (
    <IonModal isOpen={isOpen} onDidDismiss={onClose}>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonTitle>{tr.editDates.title}</IonTitle>
          <IonButtons slot="end">
            <IonButton strong color="primary" onClick={onClose}>
              {tr.common.done}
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
              aria-label={tr.editDates.prevMonthAria}
              disabled={!canGoPrev}
              onClick={() => setCursorMonth((m) => addMonths(m, -1))}
            >
              <IonIcon slot="icon-only" icon={chevronBackOutline} aria-hidden="true" />
            </IonButton>
            <span className="sw-month-title">{monthLabel}</span>
            <IonButton
              fill="clear"
              className="sw-icon-btn"
              aria-label={tr.editDates.nextMonthAria}
              disabled={!canGoNext}
              onClick={() => setCursorMonth((m) => addMonths(m, 1))}
            >
              <IonIcon slot="icon-only" icon={chevronForwardOutline} aria-hidden="true" />
            </IonButton>
          </div>

          <div className="sw-month-grid-head" aria-hidden="true">
            {WEEKDAYS.map((w) => (
              <span key={w.value} className="sw-month-weekday">
                {tr.date.daysShort[w.value - 1]}
              </span>
            ))}
          </div>

          <div className="sw-month-grid">
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <span key={`blank-${idx}`} className="sw-month-blank" />;
              }
              const cellGoal = getEffectiveGoalOnDate(
                goalHistory ?? [],
                cell.date,
              );
              const cellValue = getCheckInValueOnDate(
                effectiveValues,
                cell.date,
              );
              const cellLevel =
                cellGoal.habitType === 'yes_no'
                  ? cellValue >= 1
                    ? 4
                    : 0
                  : getHeatmapLevel(cellValue, cellGoal.target);
              const isChecked = cellLevel === 4;
              const isPartial = cellLevel > 0 && cellLevel < 4;
              const isToday = cell.date === today;
              const displayUnit = formatUnitDisplay(cellGoal.unit, cellGoal.target, lang);
              const unitText = displayUnit ? ` ${displayUnit}` : '';
              const statusAria =
                cellGoal.habitType === 'count'
                  ? `, ${tr.editDates.ofTarget(
                      formatNumber(cellValue, lang),
                      formatNumber(cellGoal.target, lang),
                      unitText,
                    )}`
                  : isChecked
                    ? `, ${tr.heatmap.done}`
                    : '';
              const colorHex =
                HABIT_COLOR_MAP[habitColor]?.hex ?? HABIT_COLOR_MAP.orange.hex;
              const cellStyle: React.CSSProperties | undefined =
                cellLevel > 0
                  ? {
                      backgroundColor: getHeatmapLevelFill(
                        cellLevel,
                        colorCssVar,
                      ),
                      borderColor: isChecked
                        ? colorCssVar
                        : `color-mix(in oklab, ${colorCssVar} 55%, var(--sw-border))`,
                      color: isChecked
                        ? getContrastIconColor(colorHex)
                        : 'var(--sw-text)',
                    }
                  : undefined;
              return (
                <button
                  key={cell.date}
                  type="button"
                  className={`sw-month-cell${isChecked ? ' is-checked' : ''}${isPartial ? ' is-partial' : ''}${isToday ? ' is-today' : ''}`}
                  style={cellStyle}
                  disabled={cell.disabled}
                  aria-label={`${cell.date}${statusAria}${cell.disabled ? `, ${tr.editDates.lockedAria}` : ''}`}
                  aria-pressed={cellGoal.habitType === 'yes_no' ? isChecked : undefined}
                  onClick={() => {
                    if (cellGoal.habitType === 'count' && onSetDateValue) {
                      setTotalSheetDate(cell.date);
                    } else {
                      onToggleDate(cell.date);
                    }
                  }}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <p className="sw-caption">{tr.editDates.note}</p>
        </div>
      </IonContent>

      {totalSheetDate !== null && (() => {
        const sheetGoal = getEffectiveGoalOnDate(
          goalHistory ?? [],
          totalSheetDate,
        );
        return (
          <TotalInputSheet
            isOpen
            habitName={habitName}
            habitIcon={habitIcon}
            habitColor={habitColor}
            date={totalSheetDate}
            today={today}
            currentValue={getCheckInValueOnDate(effectiveValues, totalSheetDate)}
            target={sheetGoal.target}
            unit={sheetGoal.unit}
            onSave={(val) => {
              onSetDateValue?.(totalSheetDate, val);
              setTotalSheetDate(null);
            }}
            onClose={() => setTotalSheetDate(null)}
          />
        );
      })()}
    </IonModal>
  );
};

export default EditDatesModal;
