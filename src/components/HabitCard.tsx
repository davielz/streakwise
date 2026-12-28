import React from 'react';
import { IonIcon } from '@ionic/react';
import { checkmarkOutline } from 'ionicons/icons';
import { HABIT_COLOR_MAP, getHabitIconSrc } from '../constants/habitOptions';
import type { HabitWithMeta } from '../types/habit';
import MountainIcon from './MountainIcon';

interface HabitCardProps {
  habit: HabitWithMeta;
  checked?: boolean;
  isDimmed?: boolean;
  statusLabel?: string;
  onCardClick: (habit: HabitWithMeta) => void;
  onToggleCheck?: (habit: HabitWithMeta) => void;
}

const HabitCard: React.FC<HabitCardProps> = ({
  habit,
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
      <button
        type="button"
        className="sw-habit-card-main"
        onClick={() => onCardClick(habit)}
        aria-label={`Edit habit ${habit.name}`}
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

        <span className="sw-habit-reps" aria-label={`${habit.totalRepetitions} repetisi`}>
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
        aria-label={checked ? `Batalkan ${habit.name}` : `Tandai ${habit.name} selesai`}
        aria-pressed={checked}
        disabled={!onToggleCheck}
        onClick={() => onToggleCheck?.(habit)}
      >
        <IonIcon icon={checkmarkOutline} aria-hidden="true" />
      </button>
    </article>
  );
};

export default HabitCard;
