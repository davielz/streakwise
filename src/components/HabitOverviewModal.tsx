import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonList,
  IonModal,
  IonPopover,
  IonToast,
  IonToolbar,
} from '@ionic/react';
import {
  archiveOutline,
  closeOutline,
  createOutline,
  ellipseOutline,
  ellipsisVertical,
  flameOutline,
  pauseCircleOutline,
  pencilOutline,
  shareSocialOutline,
  trophyOutline,
} from 'ionicons/icons';
import { HABIT_COLOR_MAP, getHabitIconSrc } from '../constants/habitOptions';
import { formatFrequencySummary } from '../services/habitForm';
import { evaluateHabitMilestones } from '../services/milestones';
import { getActiveSnooze } from '../services/pauses';
import { calculateHabitStats, formatSuccessRate } from '../services/stats';
import type { HabitWithMeta } from '../types/habit';
import { formatReadableLocalDate } from '../utils/date';
import EditDatesModal from './EditDatesModal';
import HabitHeatmap from './HabitHeatmap';
import SnoozeModal from './SnoozeModal';

interface IonBackButtonEvent extends Event {
  detail: {
    register: (
      priority: number,
      handler: (processNextHandler: () => void) => void | Promise<void>,
    ) => void;
  };
}

interface HabitOverviewModalProps {
  habit: HabitWithMeta | null;
  today: string;
  isSuppressedByChildModal: boolean;
  onClose: () => void;
  onEdit: (habit: HabitWithMeta) => void;
  onToggleDate: (habitId: string, date: string) => void;
  onSnooze: (habitId: string, startDate: string, endDate: string) => Promise<void>;
  onEndSnooze: (habitId: string) => Promise<void>;
  onArchive: (habitId: string) => Promise<void>;
}

const POPOVER_BACK_PRIORITY = 120;
const OVERVIEW_BACK_PRIORITY = 100;

const HabitOverviewModal: React.FC<HabitOverviewModalProps> = ({
  habit,
  today,
  isSuppressedByChildModal,
  onClose,
  onEdit,
  onToggleDate,
  onSnooze,
  onEndSnooze,
  onArchive,
}) => {
  const [popoverEvent, setPopoverEvent] = useState<Event | undefined>(undefined);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [isEditDatesOpen, setIsEditDatesOpen] = useState(false);
  const [isSnoozeOpen, setIsSnoozeOpen] = useState(false);
  const [heatmapScrollTrigger, setHeatmapScrollTrigger] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const menuBtnRef = useRef<HTMLIonButtonElement | null>(null);

  const isOpen = habit !== null;

  useEffect(() => {
    if (!isOpen) {
      setIsPopoverOpen(false);
      setIsEditDatesOpen(false);
      setIsSnoozeOpen(false);
    }
  }, [isOpen]);

  // Back menutup lapisan teratas satu per satu (PRD 3.4).
  useEffect(() => {
    if (!isOpen) return;

    const handleBack = (ev: Event) => {
      const event = ev as IonBackButtonEvent;

      if (isPopoverOpen) {
        event.detail.register(POPOVER_BACK_PRIORITY, () => {
          setIsPopoverOpen(false);
        });
        return;
      }

      if (!isEditDatesOpen && !isSnoozeOpen && !isSuppressedByChildModal) {
        event.detail.register(OVERVIEW_BACK_PRIORITY, () => {
          onClose();
        });
      }
    };

    document.addEventListener('ionBackButton', handleBack);
    return () => document.removeEventListener('ionBackButton', handleBack);
  }, [
    isOpen,
    isPopoverOpen,
    isEditDatesOpen,
    isSnoozeOpen,
    isSuppressedByChildModal,
    onClose,
  ]);

  const stats = useMemo(() => {
    if (!habit) return null;
    return calculateHabitStats({
      startDate: habit.startDate,
      checkIns: habit.checkIns,
      frequencyHistory: habit.frequencyHistory,
      pauses: habit.pauses,
      today,
    });
  }, [habit, today]);

  const milestones = useMemo(
    () => (stats ? evaluateHabitMilestones(stats) : null),
    [stats],
  );

  if (!habit || !stats || !milestones) {
    return null;
  }

  const colorOption = HABIT_COLOR_MAP[habit.color] ?? HABIT_COLOR_MAP.orange;
  const iconSrc = getHabitIconSrc(habit.icon);
  const createdDateStr = habit.createdAt.slice(0, 10);
  const activeSnooze = getActiveSnooze(habit.pauses, today);

  return (
    <IonModal
      isOpen={isOpen}
      initialBreakpoint={1}
      breakpoints={[0, 1]}
      onDidPresent={() => setHeatmapScrollTrigger((n) => n + 1)}
      onDidDismiss={onClose}
    >
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonButtons slot="end">
            <IonButton
              className="sw-icon-btn"
              aria-label="Bagikan habit"
              onClick={() => setToastMessage('Bagikan habit: Segera Hadir')}
            >
              <IonIcon slot="icon-only" icon={shareSocialOutline} aria-hidden="true" />
            </IonButton>
            <IonButton
              ref={menuBtnRef}
              className="sw-icon-btn"
              aria-label="Menu lainnya"
              onClick={(e) => {
                setPopoverEvent(e.nativeEvent);
                setIsPopoverOpen(true);
              }}
            >
              <IonIcon slot="icon-only" icon={ellipsisVertical} aria-hidden="true" />
            </IonButton>
            <IonButton
              className="sw-icon-btn"
              aria-label="Tutup overview"
              onClick={onClose}
            >
              <IonIcon slot="icon-only" icon={closeOutline} aria-hidden="true" />
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        <div className="sw-overview-body">
          {/* Judul & ikon habit */}
          <div className="sw-overview-hero">
            <span
              className="sw-overview-icon-badge"
              style={{
                backgroundColor: `color-mix(in oklab, ${colorOption.cssVar} 18%, transparent)`,
                color: colorOption.cssVar,
              }}
              aria-hidden="true"
            >
              <IonIcon icon={iconSrc} />
            </span>
            <h1 className="sw-overview-title">{habit.name}</h1>
          </div>

          {activeSnooze && (
            <div className="sw-snooze-banner">
              <div className="sw-snooze-banner-text">
                <strong>Sedang ditunda</strong>
                <span>
                  {activeSnooze.endDate
                    ? `Sampai ${formatReadableLocalDate(activeSnooze.endDate)}`
                    : 'Aktif'}
                </span>
              </div>
              <IonButton
                size="small"
                fill="outline"
                color="primary"
                onClick={() => void onEndSnooze(habit.id)}
              >
                Akhiri penundaan
              </IonButton>
            </div>
          )}

          {/* Heatmap detail (PRD 5.2 & 11.4) */}
          <section className="sw-overview-section">
            <div className="sw-card-surface sw-heatmap-card">
              <div className="sw-overview-heatmap-bar">
                <button
                  type="button"
                  className="sw-edit-dates-btn"
                  onClick={() => setIsEditDatesOpen(true)}
                >
                  <IonIcon icon={pencilOutline} aria-hidden="true" />
                  <span>Edit</span>
                </button>
                <span className="sw-overview-reps-count">
                  {stats.totalRepetitions} repetisi
                </span>
              </div>

              <HabitHeatmap
                variant="detail"
                startDate={habit.startDate}
                today={today}
                checkIns={habit.checkIns}
                colorCssVar={colorOption.cssVar}
                scrollTrigger={heatmapScrollTrigger}
              />
            </div>
          </section>

          {/* Info habit */}
          <section className="sw-overview-section">
            <h2 className="sw-section-heading">Info habit</h2>
            <div className="sw-card-surface sw-info-list">
              {habit.description && (
                <div className="sw-info-row">
                  <span className="sw-info-label">Deskripsi</span>
                  <span className="sw-info-value">{habit.description}</span>
                </div>
              )}
              <div className="sw-info-row">
                <span className="sw-info-label">Frekuensi</span>
                <span className="sw-info-value">
                  {formatFrequencySummary(habit.currentFrequency)}
                </span>
              </div>
              <div className="sw-info-row">
                <span className="sw-info-label">Tanggal mulai</span>
                <span className="sw-info-value">
                  {formatReadableLocalDate(habit.startDate)}
                </span>
              </div>
              <div className="sw-info-row">
                <span className="sw-info-label">Tanggal dibuat</span>
                <span className="sw-info-value">
                  {formatReadableLocalDate(createdDateStr)}
                </span>
              </div>
              <div className="sw-info-row">
                <span className="sw-info-label">Pengingat</span>
                <span className="sw-info-value">
                  {habit.reminderTime ?? 'Tidak ada'}
                </span>
              </div>
            </div>
          </section>

          {/* Statistik (Tahap 5) */}
          <section className="sw-overview-section">
            <h2 className="sw-section-heading">Statistik</h2>
            <div className="sw-stats-grid">
              <div className="sw-stat-box">
                <span className="sw-stat-value">{stats.totalRepetitions}</span>
                <span className="sw-stat-label">Total repetisi</span>
              </div>
              <div className="sw-stat-box">
                <span className="sw-stat-value">
                  {formatSuccessRate(stats.successRate)}
                </span>
                <span className="sw-stat-label">Tingkat keberhasilan</span>
              </div>
              <div className="sw-stat-box">
                <span className="sw-stat-value sw-stat-highlight">
                  {stats.currentStreak}
                </span>
                <span className="sw-stat-label">Streak saat ini</span>
              </div>
              <div className="sw-stat-box">
                <span className="sw-stat-value sw-stat-highlight">
                  {stats.bestStreak}
                </span>
                <span className="sw-stat-label">Streak tertinggi</span>
              </div>
            </div>
          </section>

          {/* Milestones (PRD 8 & 11.4) */}
          <section className="sw-overview-section">
            <div className="sw-overview-heatmap-bar">
              <h2 className="sw-section-heading">Milestones</h2>
              <span className="sw-overview-reps-count">
                {milestones.totalAchieved}/{milestones.totalBadges} diraih
              </span>
            </div>

            <div className="sw-card-surface sw-milestones-card">
              {[
                {
                  title: 'Total repetisi',
                  track: milestones.repetitions,
                  icon: trophyOutline,
                },
                {
                  title: 'Streak terpanjang',
                  track: milestones.streak,
                  icon: flameOutline,
                },
              ].map(({ title, track, icon }) => (
                <div key={track.category} className="sw-milestone-track">
                  <div className="sw-milestone-track-head">
                    <span className="sw-milestone-track-title">{title}</span>
                    <span className="sw-caption">
                      {track.nextTarget
                        ? `${track.currentValue}/${track.nextTarget.target} → ${track.nextTarget.name}`
                        : 'Semua diraih'}
                    </span>
                  </div>

                  <div
                    className="sw-milestone-progress"
                    role="progressbar"
                    aria-label={`Progres ${title}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={track.progressPercent}
                  >
                    <div
                      className="sw-milestone-progress-fill"
                      style={{
                        width: `${track.progressPercent}%`,
                        backgroundColor: colorOption.cssVar,
                      }}
                    />
                  </div>

                  <div className="sw-milestone-grid">
                    {track.badges.map((badge) => (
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
                          <IonIcon icon={badge.achieved ? icon : ellipseOutline} />
                        </span>
                        <span className="sw-milestone-name">{badge.name}</span>
                        <span className="sw-milestone-target">{badge.target}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </IonContent>

      <IonPopover
        isOpen={isPopoverOpen}
        event={popoverEvent}
        onDidDismiss={() => setIsPopoverOpen(false)}
      >
        <IonList lines="none">
          <IonItem
            button
            detail={false}
            onClick={() => {
              setIsPopoverOpen(false);
              onEdit(habit);
            }}
          >
            <IonIcon slot="start" icon={createOutline} aria-hidden="true" />
            Edit
          </IonItem>
          <IonItem
            button
            detail={false}
            onClick={() => {
              setIsPopoverOpen(false);
              setIsSnoozeOpen(true);
            }}
          >
            <IonIcon slot="start" icon={pauseCircleOutline} aria-hidden="true" />
            Tunda
          </IonItem>
          <IonItem
            button
            detail={false}
            onClick={() => {
              setIsPopoverOpen(false);
              void onArchive(habit.id).then(() => onClose());
            }}
          >
            <IonIcon slot="start" icon={archiveOutline} aria-hidden="true" />
            Arsipkan
          </IonItem>
        </IonList>
      </IonPopover>

      <EditDatesModal
        isOpen={isEditDatesOpen}
        habitName={habit.name}
        startDate={habit.startDate}
        today={today}
        checkIns={habit.checkIns}
        colorCssVar={colorOption.cssVar}
        onToggleDate={(date) => onToggleDate(habit.id, date)}
        onClose={() => setIsEditDatesOpen(false)}
      />

      <SnoozeModal
        isOpen={isSnoozeOpen}
        habitName={habit.name}
        today={today}
        onConfirm={(startDate, endDate) => onSnooze(habit.id, startDate, endDate)}
        onClose={() => setIsSnoozeOpen(false)}
      />

      <IonToast
        isOpen={toastMessage !== null}
        message={toastMessage ?? ''}
        duration={2000}
        onDidDismiss={() => setToastMessage(null)}
      />
    </IonModal>
  );
};

export default HabitOverviewModal;
