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
import { ellipseOutline, flameOutline, trophyOutline } from 'ionicons/icons';
import { HABIT_COLOR_MAP, getHabitIconSrc } from '../constants/habitOptions';
import { evaluateHabitMilestones } from '../services/milestones';
import { getAchievedMilestones } from '../services/progress';
import { calculateHabitStats } from '../services/stats';
import { useHabitStore } from '../store/useHabitStore';
import { formatReadableLocalDate } from '../utils/date';

const MilestonesPage: React.FC = () => {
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
            <IonBackButton defaultHref="/tabs/progress" text="" aria-label="Kembali" />
          </IonButtons>
          <IonTitle>Semua milestone</IonTitle>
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
            <p className="sw-empty-subtitle">Belum ada milestone diraih</p>
          </div>
        ) : (
          <div className="sw-progress-body">
            <section className="sw-overview-section">
              <h2 className="sw-section-heading">
                Diraih ({achieved.length})
              </h2>
              <div className="sw-card-surface sw-recent-milestones">
                {achieved.map((item) => {
                  const colorOption =
                    HABIT_COLOR_MAP[item.habitColor] ?? HABIT_COLOR_MAP.orange;
                  return (
                    <div key={item.key} className="sw-recent-milestone-row">
                      <span
                        className="sw-milestone-icon"
                        style={{
                          backgroundColor: colorOption.cssVar,
                          color: '#17100E',
                        }}
                        aria-hidden="true"
                      >
                        <IonIcon
                          icon={
                            item.category === 'streak'
                              ? flameOutline
                              : trophyOutline
                          }
                        />
                      </span>
                      <div className="sw-habit-info">
                        <span className="sw-ranking-name">{item.badgeName}</span>
                        <span className="sw-caption">
                          {item.habitName} · target {item.target}
                          {item.achievedDate
                            ? ` · ${formatReadableLocalDate(item.achievedDate)}`
                            : ''}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="sw-overview-section">
              <h2 className="sw-section-heading">Per habit</h2>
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
                    <div className="sw-milestone-grid">
                      {badges.map((badge) => (
                        <div
                          key={badge.id}
                          className={`sw-milestone-badge${badge.achieved ? ' is-achieved' : ''}`}
                        >
                          <span
                            className="sw-milestone-icon"
                            style={
                              badge.achieved
                                ? {
                                    backgroundColor: colorOption.cssVar,
                                    color: '#17100E',
                                  }
                                : undefined
                            }
                            aria-hidden="true"
                          >
                            <IonIcon
                              icon={
                                badge.achieved
                                  ? badge.category === 'streak'
                                    ? flameOutline
                                    : trophyOutline
                                  : ellipseOutline
                              }
                            />
                          </span>
                          <span className="sw-milestone-name">{badge.name}</span>
                          <span className="sw-milestone-target">{badge.target}</span>
                        </div>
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
