import React from 'react';
import { IonIcon } from '@ionic/react';
import { checkmarkOutline } from 'ionicons/icons';
import { HABIT_COLOR_MAP, getHabitIconSrc } from '../constants/habitOptions';
import type { HabitWithMeta } from '../types/habit';
import HabitHeatmap from './HabitHeatmap';
import MountainIcon from './MountainIcon';

interface HabitCardProps {
  habit: HabitWithMeta;
  today: string;
  showHeatmap: boolean;
  checked?: boolean;
  isDimmed?: boolean;
  statusLabel?: string;
  onCardClick: (habit: HabitWithMeta) => void;
  onToggleCheck?: (habit: HabitWithMeta) => void;
}

const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  today,
  showHeatmap,
  checked = false,
  isDimmed = false,
  statusLabel,
  onCardClick,
  onToggleCheck,
}) => {
  const colorOption = HABIT_COLOR_MAP[habit.color] ?? HABIT_COLOR_MAP.orange;
  const iconSrc = getHabitIconSrc(habit.icon);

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
            <MountainIcon size={16} />
            <span>{habit.totalRepetitions}</span>
          </span>
        </button>

        <button
          type="button"
          className={`sw-habit-check-btn${checked ? ' is-checked' : ''}`}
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
          onClick={() => onToggleCheck?.(habit)}
        >
          {checked && <IonIcon icon={checkmarkOutline} aria-hidden="true" />}
        </button>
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
            colorCssVar={colorOption.cssVar}
          />
        </div>
      )}
    </article>
  );
};

export default HabitCard;
