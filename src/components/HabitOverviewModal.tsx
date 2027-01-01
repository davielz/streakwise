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
  IonToolbar,
} from '@ionic/react';
import {
  archiveOutline,
  closeOutline,
  createOutline,
  ellipsisVertical,
  pauseCircleOutline,
  pencilOutline,
  shareSocialOutline,
} from 'ionicons/icons';
import {
  HABIT_COLOR_MAP,
  formatReminderOffsetLabel,
  getHabitIconSrc,
} from '../constants/habitOptions';
import { useLang, useT } from '../i18n';
import { formatCheckModeLabel, formatGoalSummary } from '../services/goals';
import { formatFrequencySummary } from '../services/habitForm';
import {
  evaluateHabitMilestones,
  getCompactTrackBadges,
} from '../services/milestones';
import { getActiveSnooze } from '../services/pauses';
import { isHabitScheduledOnDate } from '../services/schedule';
import { calculateHabitStats } from '../services/stats';
import type { HabitWithMeta } from '../types/habit';
import { formatReadableLocalDate, formatTimeDisplay } from '../utils/date';
import EditDatesModal from './EditDatesModal';
import HabitAllMilestonesModal from './HabitAllMilestonesModal';
import HabitHeatmap from './HabitHeatmap';
import HabitOverviewStats from './HabitOverviewStats';
import MilestoneBadge from './MilestoneBadge';
import SnoozeModal from './SnoozeModal';
import ShareModal from './share/ShareModal';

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
  onSetDateValue?: (habitId: string, date: string, value: number) => void;
  onEditDatesDone?: (habitId: string) => void;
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
  onSetDateValue,
  onEditDatesDone,
  onSnooze,
  onEndSnooze,
  onArchive,
}) => {
  const lang = useLang();
  const tr = useT();
  const [popoverEvent, setPopoverEvent] = useState<Event | undefined>(undefined);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [isEditDatesOpen, setIsEditDatesOpen] = useState(false);
  const [isSnoozeOpen, setIsSnoozeOpen] = useState(false);
  const [isAllMilestonesOpen, setIsAllMilestonesOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [heatmapScrollTrigger, setHeatmapScrollTrigger] = useState(0);
  const menuBtnRef = useRef<HTMLIonButtonElement | null>(null);
  const repsRowRef = useRef<HTMLDivElement | null>(null);
  const streakRowRef = useRef<HTMLDivElement | null>(null);

  const isOpen = habit !== null;

  useEffect(() => {
    if (!isOpen) {
      setIsPopoverOpen(false);
      setIsEditDatesOpen(false);
      setIsSnoozeOpen(false);
      setIsAllMilestonesOpen(false);
      setIsShareOpen(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const rafId = window.requestAnimationFrame(() => {
      if (repsRowRef.current) {
        repsRowRef.current.scrollLeft = repsRowRef.current.scrollWidth;
      }
      if (streakRowRef.current) {
        streakRowRef.current.scrollLeft = streakRowRef.current.scrollWidth;
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, heatmapScrollTrigger, habit?.id]);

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

      if (
        !isEditDatesOpen &&
        !isSnoozeOpen &&
        !isAllMilestonesOpen &&
        !isShareOpen &&
        !isSuppressedByChildModal
      ) {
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
    isAllMilestonesOpen,
    isShareOpen,
    isSuppressedByChildModal,
    onClose,
  ]);

  const stats = useMemo(() => {
    if (!habit) return null;
    return calculateHabitStats({
      startDate: habit.startDate,
      checkIns: habit.checkIns,
      checkInValues: habit.checkInValues,
      goalHistory: habit.goalHistory,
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
  const isScheduledToday = isHabitScheduledOnDate(habit.frequencyHistory, today);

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
              aria-label={tr.overview.shareHabitAria}
              onClick={() => setIsShareOpen(true)}
            >
              <IonIcon slot="icon-only" icon={shareSocialOutline} aria-hidden="true" />
            </IonButton>
            <IonButton
              ref={menuBtnRef}
              className="sw-icon-btn"
              aria-label={tr.overview.moreMenuAria}
              onClick={(e) => {
                setPopoverEvent(e.nativeEvent);
                setIsPopoverOpen(true);
              }}
            >
              <IonIcon slot="icon-only" icon={ellipsisVertical} aria-hidden="true" />
            </IonButton>
            <IonButton
              className="sw-icon-btn"
              aria-label={tr.overview.closeAria}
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
                <strong>{tr.common.snoozed}</strong>
                <span>
                  {activeSnooze.endDate
                    ? tr.overview.untilDate(formatReadableLocalDate(activeSnooze.endDate, lang))
                    : tr.overview.active}
                </span>
              </div>
              <IonButton
                size="small"
                fill="outline"
                color="primary"
                onClick={() => void onEndSnooze(habit.id)}
              >
                {tr.common.endSnooze}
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
                  <span>{tr.overview.edit}</span>
                </button>
                <span className="sw-overview-reps-count">
                  {tr.units.repetitions(stats.totalRepetitions)}
                </span>
              </div>

              <HabitHeatmap
                variant="detail"
                startDate={habit.startDate}
                today={today}
                checkIns={habit.checkIns}
                checkInValues={habit.checkInValues}
                goalHistory={habit.goalHistory}
                colorCssVar={colorOption.cssVar}
                scrollTrigger={heatmapScrollTrigger}
              />
            </div>
          </section>

          {/* Info habit */}
          <section className="sw-overview-section">
            <h2 className="sw-section-heading">{tr.overview.infoTitle}</h2>
            <div className="sw-card-surface sw-info-list">
              {habit.description && (
                <div className="sw-info-row">
                  <span className="sw-info-label">{tr.habitForm.descriptionLabel}</span>
                  <span className="sw-info-value">{habit.description}</span>
                </div>
              )}
              <div className="sw-info-row">
                <span className="sw-info-label">{tr.overview.typeLabel}</span>
                <span className="sw-info-value">
                  {habit.currentGoal.habitType === 'count'
                    ? tr.habit.count
                    : tr.habit.yesNo}
                </span>
              </div>
              {habit.currentGoal.habitType === 'count' && (
                <>
                  <div className="sw-info-row">
                    <span className="sw-info-label">{tr.overview.targetLabel}</span>
                    <span className="sw-info-value">
                      {formatGoalSummary(habit.currentGoal, lang)}
                    </span>
                  </div>
                  <div className="sw-info-row">
                    <span className="sw-info-label">{tr.habit.checkMode}</span>
                    <span className="sw-info-value">
                      {formatCheckModeLabel(habit.checkMode, lang)}
                    </span>
                  </div>
                </>
              )}
              <div className="sw-info-row">
                <span className="sw-info-label">{tr.overview.frequencyLabel}</span>
                <span className="sw-info-value">
                  {formatFrequencySummary(habit.currentFrequency, lang)}
                </span>
              </div>
              <div className="sw-info-row">
                <span className="sw-info-label">{tr.overview.startDateLabel}</span>
                <span className="sw-info-value">
                  {formatReadableLocalDate(habit.startDate, lang)}
                </span>
              </div>
              <div className="sw-info-row">
                <span className="sw-info-label">{tr.overview.createdDateLabel}</span>
                <span className="sw-info-value">
                  {formatReadableLocalDate(createdDateStr, lang)}
                </span>
              </div>
              <div className="sw-info-row">
                <span className="sw-info-label">{tr.habit.habitTime}</span>
                <span className="sw-info-value">
                  {habit.habitTimes.length > 0
                    ? [...habit.habitTimes]
                        .map((t) => t.time)
                        .sort()
                        .map((val) => formatTimeDisplay(val, lang))
                        .join(', ')
                    : formatTimeDisplay('09:00', lang)}
                </span>
              </div>
              <div className="sw-info-row">
                <span className="sw-info-label">{tr.overview.reminderLabel}</span>
                <span className="sw-info-value">
                  {habit.reminderEnabled
                    ? tr.overview.reminderActive(
                        formatReminderOffsetLabel(habit.reminderOffsetMin, lang),
                      )
                    : tr.overview.off}
                </span>
              </div>
            </div>
          </section>

          {/* Statistik (PRD 5.4) */}
          <section className="sw-overview-section">
            <h2 className="sw-section-heading">{tr.overview.statsTitle}</h2>
            <HabitOverviewStats
              stats={stats}
              isSnoozed={activeSnooze !== null}
              isScheduledToday={isScheduledToday}
              playKey={heatmapScrollTrigger}
            />
          </section>

          {/* Milestones (PRD 8.1 & 8.2) */}
          <section className="sw-overview-section">
            <div className="sw-overview-heatmap-bar">
              <div className="sw-milestones-head-left">
                <h2 className="sw-section-heading">{tr.overview.milestonesTitle}</h2>
                <span className="sw-overview-reps-count">
                  {tr.overview.achievedCount(
                    milestones.totalAchieved,
                    milestones.totalBadges,
                  )}
                </span>
              </div>
              <IonButton
                fill="clear"
                size="small"
                onClick={() => setIsAllMilestonesOpen(true)}
              >
                {tr.common.seeAll}
              </IonButton>
            </div>

            <div className="sw-card-surface sw-milestones-card">
              {[
                {
                  title: tr.stats.totalRepetitions,
                  formatTarget: tr.units.repetitions,
                  track: milestones.repetitions,
                  rowRef: repsRowRef,
                },
                {
                  title: tr.overview.longestStreak,
                  formatTarget: tr.units.days,
                  track: milestones.streak,
                  rowRef: streakRowRef,
                },
              ].map(({ title, formatTarget, track, rowRef }) => {
                const compactBadges = getCompactTrackBadges(track.badges);
                return (
                  <div key={track.category} className="sw-milestone-track">
                    <div className="sw-milestone-track-head">
                      <span className="sw-milestone-track-title">{title}</span>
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
                          backgroundColor: colorOption.cssVar,
                        }}
                      />
                    </div>

                    <div ref={rowRef} className="sw-badge-compact-row">
                      {compactBadges.map((badge) => (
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
                  </div>
                );
              })}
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
            {tr.overview.edit}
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
            {tr.common.snooze}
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
            {tr.common.archiveAction}
          </IonItem>
        </IonList>
      </IonPopover>

      <EditDatesModal
        isOpen={isEditDatesOpen}
        habitName={habit.name}
        habitIcon={habit.icon}
        habitColor={habit.color}
        startDate={habit.startDate}
        today={today}
        checkIns={habit.checkIns}
        checkInValues={habit.checkInValues}
        goalHistory={habit.goalHistory}
        colorCssVar={colorOption.cssVar}
        onToggleDate={(date) => onToggleDate(habit.id, date)}
        onSetDateValue={
          onSetDateValue
            ? (date, value) => onSetDateValue(habit.id, date, value)
            : undefined
        }
        onClose={() => {
          setIsEditDatesOpen(false);
          onEditDatesDone?.(habit.id);
        }}
      />

      <SnoozeModal
        isOpen={isSnoozeOpen}
        habitName={habit.name}
        today={today}
        onConfirm={(startDate, endDate) => onSnooze(habit.id, startDate, endDate)}
        onClose={() => setIsSnoozeOpen(false)}
      />

      <HabitAllMilestonesModal
        isOpen={isAllMilestonesOpen}
        habitName={habit.name}
        milestones={milestones}
        colorCssVar={colorOption.cssVar}
        onClose={() => setIsAllMilestonesOpen(false)}
      />

      <ShareModal
        isOpen={isShareOpen}
        habit={habit}
        today={today}
        milestones={milestones}
        onClose={() => setIsShareOpen(false)}
      />
    </IonModal>
  );
};

export default HabitOverviewModal;
