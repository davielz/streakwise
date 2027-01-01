import React, { useMemo } from 'react';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonPage,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { trophyOutline } from 'ionicons/icons';
import MilestoneBadge from '../components/MilestoneBadge';
import { HABIT_COLOR_MAP, getHabitIconSrc } from '../constants/habitOptions';
import { useLang, useT } from '../i18n';
import { evaluateHabitMilestones } from '../services/milestones';
import { getAchievedMilestones } from '../services/progress';
import { calculateHabitStats } from '../services/stats';
import { useHabitStore } from '../store/useHabitStore';
import { formatReadableLocalDate } from '../utils/date';

const MilestonesPage: React.FC = () => {
  const lang = useLang();
  const tr = useT();
  const habits = useHabitStore((s) => s.habits);
  const today = useHabitStore((s) => s.today);

  const achieved = useMemo(
    () => getAchievedMilestones(habits, today),
    [habits, today],
  );

  const perHabit = useMemo(() => {
    return habits.map((habit) => {
      const stats = calculateHabitStats({
        startDate: habit.startDate,
        checkIns: habit.checkIns,
        checkInValues: habit.checkInValues,
        goalHistory: habit.goalHistory,
        frequencyHistory: habit.frequencyHistory,
        pauses: habit.pauses,
        today,
      });
      const evaluation = evaluateHabitMilestones(stats);
      return { habit, evaluation };
    });
  }, [habits, today]);

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton
              defaultHref="/tabs/progress"
              text=""
              aria-label={tr.common.back}
            />
          </IonButtons>
          <IonTitle>{tr.milestones.allTitle}</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        {habits.length === 0 || achieved.length === 0 ? (
          <div className="sw-empty-state">
            <IonIcon
              icon={trophyOutline}
              className="sw-empty-icon"
              aria-hidden="true"
            />
            <p className="sw-empty-subtitle">{tr.milestones.empty}</p>
          </div>
        ) : (
          <div className="sw-progress-body">
            <section className="sw-overview-section">
              <h2 className="sw-section-heading">
                {tr.milestones.achievedHeading(achieved.length)}
              </h2>
              <div className="sw-card-surface sw-recent-milestones">
                {achieved.map((item) => (
                  <div key={item.key} className="sw-recent-milestone-row">
                    <MilestoneBadge
                      badgeId={item.badgeId}
                      name={item.badgeName}
                      achieved
                      size="sm"
                      showLabel={false}
                    />
                    <div className="sw-habit-info">
                      <span className="sw-ranking-name">{item.badgeName}</span>
                      <span className="sw-caption">
                        {item.habitName} · {tr.milestones.targetValue(item.target)}
                        {item.achievedDate
                          ? ` · ${formatReadableLocalDate(item.achievedDate, lang)}`
                          : ''}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="sw-overview-section">
              <h2 className="sw-section-heading">
                {tr.milestones.perHabitHeading}
              </h2>
              {perHabit.map(({ habit, evaluation }) => {
                const colorOption =
                  HABIT_COLOR_MAP[habit.color] ?? HABIT_COLOR_MAP.orange;
                const iconSrc = getHabitIconSrc(habit.icon);
                const badges = [
                  ...evaluation.repetitions.badges,
                  ...evaluation.streak.badges,
                ];
                return (
                  <div key={habit.id} className="sw-card-surface sw-milestones-card">
                    <div className="sw-archive-head">
                      <span
                        className="sw-ranking-icon"
                        style={{
                          backgroundColor: `color-mix(in oklab, ${colorOption.cssVar} 18%, transparent)`,
                          color: colorOption.cssVar,
                        }}
                        aria-hidden="true"
                      >
                        <IonIcon icon={iconSrc} />
                      </span>
                      <span className="sw-habit-title">{habit.name}</span>
                      <span className="sw-caption">
                        {evaluation.totalAchieved}/{evaluation.totalBadges}
                      </span>
                    </div>
                    <div className="sw-badge-grid-all">
                      {badges.map((badge) => (
                        <MilestoneBadge
                          key={badge.id}
                          badgeId={badge.id}
                          name={badge.name}
                          achieved={badge.achieved}
                          subtitle={
                            badge.achieved
                              ? tr.overview.achievedLabel
                              : badge.category === 'streak'
                                ? tr.units.days(badge.target)
                                : tr.units.repetitions(badge.target)
                          }
                          size="md"
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </section>
          </div>
        )}
      </IonContent>
    </IonPage>
  );
};

export default MilestonesPage;
