import React, { useEffect } from 'react';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import { useT } from '../i18n';
import type { HabitMilestonesResult } from '../services/milestones';
import MilestoneBadge from './MilestoneBadge';

interface IonBackButtonEvent extends Event {
  detail: {
    register: (
      priority: number,
      handler: (processNextHandler: () => void) => void | Promise<void>,
    ) => void;
  };
}

interface HabitAllMilestonesModalProps {
  isOpen: boolean;
  habitName: string;
  milestones: HabitMilestonesResult;
  colorCssVar: string;
  onClose: () => void;
}

const ALL_MILESTONES_BACK_PRIORITY = 115;

const HabitAllMilestonesModal: React.FC<HabitAllMilestonesModalProps> = ({
  isOpen,
  habitName,
  milestones,
  colorCssVar,
  onClose,
}) => {
  const tr = useT();
  useEffect(() => {
    if (!isOpen) return;
    const handleBack = (ev: Event) => {
      const event = ev as IonBackButtonEvent;
      event.detail.register(ALL_MILESTONES_BACK_PRIORITY, () => {
        onClose();
      });
    };
    document.addEventListener('ionBackButton', handleBack);
    return () => document.removeEventListener('ionBackButton', handleBack);
  }, [isOpen, onClose]);

  const tracks = [
    {
      title: tr.stats.totalRepetitions,
      formatTarget: tr.units.repetitions,
      track: milestones.repetitions,
    },
    {
      title: tr.overview.longestStreak,
      formatTarget: tr.units.days,
      track: milestones.streak,
    },
  ];

  return (
    <IonModal isOpen={isOpen} onDidDismiss={onClose}>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonTitle>{tr.milestones.allTitle}</IonTitle>
          <IonButtons slot="end">
            <IonButton strong color="primary" onClick={onClose}>
              {tr.common.done}
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <div className="sw-overview-body">
          <div className="sw-overview-heatmap-bar">
            <span className="sw-caption">{habitName}</span>
            <span className="sw-overview-reps-count">
              {tr.overview.achievedCount(
                milestones.totalAchieved,
                milestones.totalBadges,
              )}
            </span>
          </div>

          {tracks.map(({ title, formatTarget, track }) => (
            <section key={track.category} className="sw-overview-section">
              <div className="sw-milestone-track-head">
                <h2 className="sw-section-heading">{title}</h2>
                <span className="sw-caption">
                  {track.nextTarget
                    ? `${track.currentValue}/${track.nextTarget.target} → ${track.nextTarget.name}`
                    : tr.overview.allAchieved}
                </span>
              </div>

              <div
                className="sw-milestone-progress"
                role="progressbar"
                aria-label={tr.overview.progressAria(title)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={track.progressPercent}
              >
                <div
                  className="sw-milestone-progress-fill sw-bar-scale"
                  style={{
                    transform: `scaleX(${track.progressPercent / 100})`,
                    backgroundColor: colorCssVar,
                  }}
                />
              </div>

              <div className="sw-card-surface sw-badge-grid-all">
                {track.badges.map((badge) => (
                  <MilestoneBadge
                    key={badge.id}
                    badgeId={badge.id}
                    name={badge.name}
                    achieved={badge.achieved}
                    subtitle={
                      badge.achieved
                        ? tr.overview.achievedLabel
                        : formatTarget(badge.target)
                    }
                    size="md"
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      </IonContent>
    </IonModal>
  );
};

export default HabitAllMilestonesModal;
