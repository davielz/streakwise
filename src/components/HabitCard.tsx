import React, { useEffect, useState } from 'react';
import { IonIcon } from '@ionic/react';
import {
  HABIT_COLOR_MAP,
  formatUnitDisplay,
  getContrastIconColor,
  getHabitIconSrc,
} from '../constants/habitOptions';
import { useLang, useT } from '../i18n';
import {
  formatNumber,
  getCheckInValueOnDate,
  getEffectiveGoalOnDate,
  isHabitCompletedOnDate,
  type CheckFeedbackKind,
} from '../services/goals';
import {
  triggerLightHaptic,
  useAnimatedNumber,
  useReducedMotion,
} from '../services/motion';
import type { HabitWithMeta } from '../types/habit';
import HabitHeatmap from './HabitHeatmap';
import MountainIcon from './MountainIcon';

export interface CardFeedbackTrigger {
  habitId: string;
  date: string;
  kind: CheckFeedbackKind;
  key: number;
}

interface HabitCardProps {
  habit: HabitWithMeta;
  today: string;
  selectedDate?: string;
  showHeatmap: boolean;
  checked?: boolean;
  isDimmed?: boolean;
  statusLabel?: string;
  feedbackTrigger?: CardFeedbackTrigger | null;
  onCardClick: (habit: HabitWithMeta) => void;
  onToggleCheck?: (habit: HabitWithMeta) => void;
  onIncrement?: (habit: HabitWithMeta) => void;
  onDecrement?: (habit: HabitWithMeta) => void;
  onOpenTotalSheet?: (habit: HabitWithMeta) => void;
}

const SPARK_OFFSETS: readonly { dx: string; dy: string }[] = [
  { dx: '0px', dy: '-28px' },
  { dx: '20px', dy: '-20px' },
  { dx: '28px', dy: '0px' },
  { dx: '20px', dy: '20px' },
  { dx: '0px', dy: '28px' },
  { dx: '-20px', dy: '20px' },
  { dx: '-28px', dy: '0px' },
  { dx: '-20px', dy: '-20px' },
];

const RING_RADIUS = 19;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  today,
  selectedDate,
  showHeatmap,
  checked: checkedProp,
  isDimmed = false,
  statusLabel,
  feedbackTrigger = null,
  onCardClick,
  onToggleCheck,
  onIncrement,
  onDecrement,
  onOpenTotalSheet,
}) => {
  const lang = useLang();
  const tr = useT();
  const colorOption = HABIT_COLOR_MAP[habit.color] ?? HABIT_COLOR_MAP.orange;
  const contrastIconColor = getContrastIconColor(colorOption.hex);
  const iconSrc = getHabitIconSrc(habit.icon);
  const reducedMotion = useReducedMotion();
  const activeDate = selectedDate ?? today;

  // Aturan tipe/target/satuan mengikuti tanggal terpilih (PRD 4.4)
  const effectiveGoal = getEffectiveGoalOnDate(habit.goalHistory, activeDate);
  const isCountHabit = effectiveGoal.habitType === 'count';
  const currentValue = getCheckInValueOnDate(habit.checkInValues, activeDate);
  const isCompleted =
    checkedProp !== undefined
      ? checkedProp
      : isHabitCompletedOnDate(
          habit.goalHistory,
          habit.checkInValues,
          activeDate,
        );
  const progressRatio =
    isCountHabit && effectiveGoal.target > 0
      ? Math.min(1, Math.max(0, currentValue / effectiveGoal.target))
      : 0;
  const showProgressRing = isCountHabit && !isCompleted && currentValue > 0;
  const showMinus =
    isCountHabit && habit.checkMode === 'add_one' && currentValue > 0;

  const [burstKey, setBurstKey] = useState(0);
  const [popKey, setPopKey] = useState(0);
  const [pulseDate, setPulseDate] = useState<string | null>(null);

  const displayedReps = useAnimatedNumber(habit.totalRepetitions, 300);
  const displayedValue = useAnimatedNumber(
    currentValue,
    240,
    undefined,
    Number.isInteger(currentValue) ? 0 : 2,
  );

  useEffect(() => {
    setBurstKey(0);
    setPopKey(0);
    setPulseDate(null);
  }, [activeDate]);

  useEffect(() => {
    if (!isCompleted && burstKey > 0) {
      setBurstKey(0);
      setPulseDate(null);
    }
  }, [isCompleted, burstKey]);

  // Umpan balik dari luar (mis. setelah sheet "Input total" tertutup, PRD 12)
  useEffect(() => {
    if (
      !feedbackTrigger ||
      feedbackTrigger.habitId !== habit.id ||
      feedbackTrigger.date !== activeDate
    ) {
      return;
    }
    if (feedbackTrigger.kind === 'celebrate') {
      triggerLightHaptic();
      setPulseDate(activeDate);
      setBurstKey((k) => k + 1);
      setPopKey((k) => k + 1);
    } else if (feedbackTrigger.kind === 'partial_up') {
      triggerLightHaptic();
      setPopKey((k) => k + 1);
    } else if (feedbackTrigger.kind === 'over_up') {
      triggerLightHaptic();
    }
  }, [feedbackTrigger, habit.id, activeDate]);

  const handleYesNoClick = () => {
    if (!onToggleCheck) return;
    if (!isCompleted) {
      triggerLightHaptic();
      setPulseDate(activeDate);
      setBurstKey((k) => k + 1);
      setPopKey((k) => k + 1);
    } else {
      setBurstKey(0);
      setPopKey(0);
      setPulseDate(null);
    }
    onToggleCheck(habit);
  };

  const handleCountPrimaryClick = () => {
    if (habit.checkMode === 'total') {
      onOpenTotalSheet?.(habit);
      return;
    }
    if (!onIncrement) return;
    const nextVal = currentValue + 1;
    const wasDone = isCompleted;
    const nowDone = effectiveGoal.target > 0 && nextVal >= effectiveGoal.target;
    triggerLightHaptic();
    if (!wasDone && nowDone) {
      setPulseDate(activeDate);
      setBurstKey((k) => k + 1);
      setPopKey((k) => k + 1);
    } else if (!nowDone) {
      setPopKey((k) => k + 1);
    }
    onIncrement(habit);
  };

  const handleMinusClick = () => {
    if (!onDecrement) return;
    setBurstKey(0);
    setPulseDate(null);
    onDecrement(habit);
  };

  const isCelebrating = isCompleted && burstKey > 0 && !reducedMotion;
  const isPopping = popKey > 0 && !reducedMotion;
  const displayUnit = formatUnitDisplay(effectiveGoal.unit, effectiveGoal.target, lang);
  const unitSuffix = displayUnit ? ` ${displayUnit}` : '';
  const progressText = `${formatNumber(displayedValue, lang)}/${formatNumber(effectiveGoal.target, lang)}${unitSuffix}`;
  const valueForAria = formatNumber(currentValue, lang);
  const targetForAria = formatNumber(effectiveGoal.target, lang);

  const primaryAriaLabel = isCountHabit
    ? habit.checkMode === 'total'
      ? tr.habitCard.ariaTotalFill(habit.name, valueForAria, targetForAria, unitSuffix)
      : tr.habitCard.ariaAddOne(habit.name, valueForAria, targetForAria, unitSuffix)
    : isCompleted
      ? tr.habitCard.ariaUncheck(habit.name)
      : tr.habitCard.ariaCheck(habit.name);

  const visualCircleStyle: React.CSSProperties = isCompleted
    ? {
        backgroundColor: colorOption.cssVar,
        borderColor: colorOption.cssVar,
        color: contrastIconColor,
      }
    : {
        backgroundColor: `color-mix(in oklab, ${colorOption.cssVar} 12%, transparent)`,
        borderColor: `color-mix(in oklab, ${colorOption.cssVar} 38%, transparent)`,
        color: `color-mix(in oklab, ${colorOption.cssVar} 60%, transparent)`,
      };

  return (
    <article className={`sw-habit-card${isDimmed ? ' is-dimmed' : ''}`}>
      <div className="sw-habit-card-top">
        <button
          type="button"
          className="sw-habit-card-main"
          onClick={() => onCardClick(habit)}
          aria-label={tr.habitCard.ariaOpenOverview(habit.name)}
        >
          <span
            className="sw-habit-icon-badge"
            style={{
              backgroundColor: `color-mix(in oklab, ${colorOption.cssVar} 18%, transparent)`,
              color: colorOption.cssVar,
            }}
            aria-hidden="true"
          >
            <IonIcon icon={iconSrc} />
          </span>

          <span className="sw-habit-info">
            <span className="sw-habit-title">{habit.name}</span>
            <span className="sw-habit-meta-row">
              <span
                className="sw-habit-reps"
                aria-label={tr.units.repetitions(habit.totalRepetitions)}
              >
                <span
                  key={isCelebrating ? `mtn-${burstKey}` : 'mtn-idle'}
                  className={`sw-habit-mountain${isCelebrating ? ' is-hopping' : ''}`}
                  aria-hidden="true"
                >
                  <MountainIcon size={14} />
                </span>
                <span className="sw-habit-reps-num">
                  {formatNumber(displayedReps, lang)}
                </span>
              </span>

              {isCountHabit && (
                <span className="sw-habit-progress-text">· {progressText}</span>
              )}

              {statusLabel && (
                <span className="sw-habit-status">· {statusLabel}</span>
              )}
            </span>
          </span>
        </button>

        <div className="sw-habit-actions">
          {isCountHabit && habit.checkMode === 'add_one' && (
            <button
              type="button"
              className={`sw-habit-action-btn sw-habit-minus-btn${showMinus ? ' is-visible' : ' is-hidden'}`}
              aria-label={tr.habitCard.ariaRemoveOne(habit.name)}
              disabled={!showMinus || !onDecrement}
              tabIndex={showMinus ? 0 : -1}
              onClick={handleMinusClick}
            >
              <span
                className="sw-check-circle sw-minus-circle"
                style={{
                  borderColor: `color-mix(in oklab, ${colorOption.cssVar} 55%, var(--sw-border))`,
                  color: colorOption.cssVar,
                }}
                aria-hidden="true"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M6 12h12"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </button>
          )}

          <span className="sw-habit-check-wrap">
            {isCelebrating && (
              <span
                key={`sparks-${burstKey}`}
                className="sw-check-sparks"
                aria-hidden="true"
              >
                {SPARK_OFFSETS.map((offset, idx) => (
                  <span
                    key={idx}
                    className="sw-spark"
                    style={
                      {
                        backgroundColor: colorOption.cssVar,
                        '--sw-spark-dx': offset.dx,
                        '--sw-spark-dy': offset.dy,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </span>
            )}

            <button
              key={isPopping ? `btn-${popKey}` : 'btn-idle'}
              type="button"
              className={`sw-habit-action-btn sw-habit-check-btn${isCompleted ? ' is-checked' : ''}${isPopping ? ' is-popping' : ''}`}
              aria-label={primaryAriaLabel}
              aria-pressed={isCountHabit ? undefined : isCompleted}
              disabled={
                isCountHabit
                  ? habit.checkMode === 'total'
                    ? !onOpenTotalSheet
                    : !onIncrement
                  : !onToggleCheck
              }
              onClick={isCountHabit ? handleCountPrimaryClick : handleYesNoClick}
            >
              {showProgressRing && (
                <svg
                  className="sw-check-progress-ring"
                  width="42"
                  height="42"
                  viewBox="0 0 42 42"
                  aria-hidden="true"
                >
                  <circle
                    cx="21"
                    cy="21"
                    r={RING_RADIUS}
                    fill="none"
                    stroke={colorOption.cssVar}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={RING_CIRCUMFERENCE * (1 - progressRatio)}
                    transform="rotate(-90 21 21)"
                  />
                </svg>
              )}

              <span
                className="sw-check-circle"
                style={visualCircleStyle}
                aria-hidden="true"
              >
                {isCountHabit ? (
                  <svg
                    className="sw-check-svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <path
                      d="M12 5.5v13M5.5 12h13"
                      stroke="currentColor"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                  </svg>
                ) : (
                  <svg
                    className={`sw-check-svg${isCelebrating ? ' is-drawing' : ''}`}
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <path
                      d="M4.5 12.5l5 5L19.5 6.5"
                      pathLength={1}
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </span>
            </button>
          </span>
        </div>
      </div>

      {showHeatmap && (
        <div
          className="sw-habit-card-heatmap"
          onClick={() => onCardClick(habit)}
          role="presentation"
        >
          <HabitHeatmap
            variant="card"
            startDate={habit.startDate}
            today={today}
            checkIns={habit.checkIns}
            checkInValues={habit.checkInValues}
            goalHistory={habit.goalHistory}
            colorCssVar={colorOption.cssVar}
            pulseDate={isCelebrating ? pulseDate : null}
            pulseKey={isCelebrating ? burstKey : 0}
          />
        </div>
      )}
    </article>
  );
};

export default HabitCard;
