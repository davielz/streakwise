import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IonButton, IonIcon, IonModal } from '@ionic/react';
import {
  HABIT_COLOR_MAP,
  formatUnitDisplay,
  getHabitIconSrc,
} from '../constants/habitOptions';
import { useLang, useT } from '../i18n';
import {
  applyQuickAddValue,
  formatGoalValue,
  formatNumber,
  parseTotalSheetInput,
} from '../services/goals';
import type { HabitColorKey } from '../types/habit';
import { formatDateWithoutYear } from '../utils/date';

interface IonBackButtonEvent extends Event {
  detail: {
    register: (
      priority: number,
      handler: (processNextHandler: () => void) => void | Promise<void>,
    ) => void;
  };
}

export interface TotalInputSheetProps {
  isOpen: boolean;
  habitName: string;
  habitIcon: string;
  habitColor: HabitColorKey;
  date: string;
  today: string;
  currentValue: number;
  target: number;
  unit: string | null;
  onSave: (value: number) => void;
  onClose: () => void;
}

const TOTAL_SHEET_BACK_PRIORITY = 125;

const TotalInputSheet: React.FC<TotalInputSheetProps> = ({
  isOpen,
  habitName,
  habitIcon,
  habitColor,
  date,
  today,
  currentValue,
  target,
  unit,
  onSave,
  onClose,
}) => {
  const lang = useLang();
  const tr = useT();
  const [inputText, setInputText] = useState<string>('');
  const [keyboardOffset, setKeyboardOffset] = useState<number>(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const actionsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setKeyboardOffset(0);
      return;
    }
    setInputText(currentValue > 0 ? formatGoalValue(currentValue, lang) : '0');
  }, [isOpen, currentValue, date, lang]);

  useEffect(() => {
    if (!isOpen) return;
    const handleBack = (ev: Event) => {
      const event = ev as IonBackButtonEvent;
      event.detail.register(TOTAL_SHEET_BACK_PRIORITY, () => {
        onClose();
      });
    };
    document.addEventListener('ionBackButton', handleBack);
    return () => document.removeEventListener('ionBackButton', handleBack);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined' || !window.visualViewport) {
      return;
    }
    const vv = window.visualViewport;
    const update = () => {
      const occluded = Math.max(
        0,
        Math.round(window.innerHeight - vv.height - vv.offsetTop),
      );
      setKeyboardOffset(occluded);
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, [isOpen]);

  const parsed = useMemo(() => parseTotalSheetInput(inputText, lang), [inputText, lang]);
  const colorOption = HABIT_COLOR_MAP[habitColor] ?? HABIT_COLOR_MAP.orange;
  const iconSrc = getHabitIconSrc(habitIcon);
  const displayUnit = formatUnitDisplay(unit, target, lang);
  const dateLabel =
    date === today ? tr.common.today : formatDateWithoutYear(date, lang);

  const handleSave = () => {
    if (!parsed.ok) return;
    onSave(parsed.value);
  };

  return (
    <IonModal
      isOpen={isOpen}
      initialBreakpoint={1}
      breakpoints={[0, 1]}
      handle
      className="sw-bottom-sheet"
      onDidDismiss={onClose}
    >
      <div
        className="sw-total-sheet"
        style={
          keyboardOffset > 0
            ? { paddingBottom: `${keyboardOffset + 16}px` }
            : undefined
        }
      >
        <div className="sw-total-sheet-header">
          <div className="sw-total-sheet-habit">
            <span
              className="sw-habit-icon-badge sw-total-sheet-icon"
              style={{
                backgroundColor: `color-mix(in oklab, ${colorOption.cssVar} 18%, transparent)`,
                color: colorOption.cssVar,
              }}
              aria-hidden="true"
            >
              <IonIcon icon={iconSrc} />
            </span>
            <span className="sw-total-sheet-name">{habitName}</span>
          </div>
          <span className="sw-total-sheet-date">{dateLabel}</span>
        </div>

        <div className="sw-total-input-row">
          <input
            ref={inputRef}
            type="text"
            inputMode="decimal"
            autoFocus={false}
            className={`sw-input sw-total-input${!parsed.ok ? ' is-invalid' : ''}`}
            value={inputText}
            aria-label={tr.totalSheet.ariaTotalFor(habitName)}
            aria-invalid={!parsed.ok}
            onFocus={() => {
              window.setTimeout(() => {
                actionsRef.current?.scrollIntoView({ block: 'nearest' });
              }, 220);
            }}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && parsed.ok) {
                e.preventDefault();
                handleSave();
              }
            }}
          />
          <span className="sw-total-target-label">
            / {formatNumber(target, lang)}
            {displayUnit ? ` ${displayUnit}` : ''}
          </span>
        </div>

        {!parsed.ok && (
          <p className="sw-field-error sw-total-error" role="alert">
            {parsed.error}
          </p>
        )}

        <div className="sw-total-quick-row">
          {[1, 5, 10].map((delta) => (
            <button
              key={delta}
              type="button"
              className="sw-chip sw-total-quick-btn"
              onClick={() =>
                setInputText((prev) => applyQuickAddValue(prev, delta))
              }
            >
              +{delta}
            </button>
          ))}
        </div>

        <div className="sw-total-quick-row">
          <button
            type="button"
            className="sw-chip sw-total-quick-btn"
            onClick={() => setInputText(formatGoalValue(target, lang))}
          >
            {tr.totalSheet.fillTarget}
          </button>
          <button
            type="button"
            className="sw-chip sw-total-quick-btn"
            onClick={() => setInputText('0')}
          >
            {tr.common.reset}
          </button>
        </div>

        <div ref={actionsRef} className="sw-total-actions">
          <IonButton
            fill="outline"
            color="medium"
            expand="block"
            onClick={onClose}
          >
            {tr.common.cancel}
          </IonButton>
          <IonButton
            color="primary"
            expand="block"
            disabled={!parsed.ok}
            onClick={handleSave}
          >
            {tr.common.save}
          </IonButton>
        </div>
      </div>
    </IonModal>
  );
};

export default TotalInputSheet;
