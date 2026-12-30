import React, { useEffect, useState } from 'react';
import { IonIcon } from '@ionic/react';
import { HABIT_COLOR_MAP, getHabitIconSrc } from '../constants/habitOptions';
import {
  triggerLightHaptic,
  useAnimatedNumber,
  useReducedMotion,
} from '../services/motion';
import type { HabitWithMeta } from '../types/habit';
import HabitHeatmap from './HabitHeatmap';
import MountainIcon from './MountainIcon';

interface HabitCardProps {
  habit: HabitWithMeta;
  today: string;
  selectedDate?: string;
  showHeatmap: boolean;
  checked?: boolean;
  isDimmed?: boolean;
  statusLabel?: string;
  onCardClick: (habit: HabitWithMeta) => void;
  onToggleCheck?: (habit: HabitWithMeta) => void;
}

const SPARK_OFFSETS: readonly { dx: string; dy: string }[] = [
  { dx: '0px', dy: '-30px' },
  { dx: '21px', dy: '-21px' },
  { dx: '30px', dy: '0px' },
  { dx: '21px', dy: '21px' },
  { dx: '0px', dy: '30px' },
  { dx: '-21px', dy: '21px' },
  { dx: '-30px', dy: '0px' },
  { dx: '-21px', dy: '-21px' },
];

const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  today,
  selectedDate,
  showHeatmap,
  checked = false,
  isDimmed = false,
  statusLabel,
  onCardClick,
  onToggleCheck,
}) => {
  const colorOption = HABIT_COLOR_MAP[habit.color] ?? HABIT_COLOR_MAP.orange;
  const iconSrc = getHabitIconSrc(habit.icon);
  const reducedMotion = useReducedMotion();
  const activeDate = selectedDate ?? today;

  const [burstKey, setBurstKey] = useState(0);
  const [pulseDate, setPulseDate] = useState<string | null>(null);

  const displayedReps = useAnimatedNumber(habit.totalRepetitions, 300);

  useEffect(() => {
    setBurstKey(0);
    setPulseDate(null);
  }, [activeDate]);

  useEffect(() => {
    if (!checked && burstKey > 0) {
      setBurstKey(0);
      setPulseDate(null);
    }
  }, [checked, burstKey]);

  const handleCheckClick = () => {
    if (!onToggleCheck) return;
    if (!checked) {
      triggerLightHaptic();
      setPulseDate(activeDate);
      setBurstKey((k) => k + 1);
    } else {
      setBurstKey(0);
      setPulseDate(null);
    }
    onToggleCheck(habit);
  };

  const isAnimating = checked && burstKey > 0 && !reducedMotion;

  return (
    <article className={`sw-habit-card${isDimmed ? ' is-dimmed' : ''}`}>
      <div className="sw-habit-card-top">
        <button
          type="button"
          className="sw-habit-card-main"
          onClick={() => onCardClick(habit)}
          aria-label={`Buka ringkasan ${habit.name}`}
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
            {statusLabel && (
              <span className="sw-habit-status">{statusLabel}</span>
            )}
          </span>

          <span
            className="sw-habit-reps"
            aria-label={`${habit.totalRepetitions} repetisi`}
          >
            <span
              key={isAnimating ? `mtn-${burstKey}` : 'mtn-idle'}
              className={`sw-habit-mountain${isAnimating ? ' is-hopping' : ''}`}
              aria-hidden="true"
            >
              <MountainIcon size={16} />
            </span>
            <span className="sw-habit-reps-num">{displayedReps}</span>
          </span>
        </button>

        <span className="sw-habit-check-wrap">
          {isAnimating && (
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
            key={isAnimating ? `btn-${burstKey}` : 'btn-idle'}
            type="button"
            className={`sw-habit-check-btn${checked ? ' is-checked' : ''}${isAnimating ? ' is-popping' : ''}`}
            style={
              checked
                ? { backgroundColor: colorOption.cssVar, borderColor: colorOption.cssVar }
                : { borderColor: colorOption.cssVar, color: colorOption.cssVar }
            }
            aria-label={
              checked
                ? `Batalkan selesai: ${habit.name}`
                : `Tandai selesai: ${habit.name}`
            }
            aria-pressed={checked}
            disabled={!onToggleCheck}
            onClick={handleCheckClick}
          >
            {checked && (
              <svg
                className={`sw-check-svg${isAnimating ? ' is-drawing' : ''}`}
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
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
          </button>
        </span>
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
            pulseDate={isAnimating ? pulseDate : null}
            pulseKey={isAnimating ? burstKey : 0}
          />
        </div>
      )}
    </article>
  );
};

export default HabitCard;
