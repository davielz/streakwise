import React, { useMemo, useState } from 'react';
import { IonButton, IonContent, IonIcon, IonPage, IonToast, IonToggle } from '@ionic/react';
import { checkmarkCircleOutline } from 'ionicons/icons';
import AppHeader from '../components/AppHeader';
import DailyMountainCard from '../components/DailyMountainCard';
import HabitCard, { type CardFeedbackTrigger } from '../components/HabitCard';
import HabitFormModal from '../components/HabitFormModal';
import HabitOverviewModal from '../components/HabitOverviewModal';
import TotalInputSheet from '../components/TotalInputSheet';
import WeeklyCalendar from '../components/WeeklyCalendar';
import { getAvailableUnitOptions } from '../services/habitForm';
import {
  classifyCheckFeedback,
  getCheckInValueOnDate,
  getEffectiveGoalOnDate,
  isHabitCompletedOnDate,
} from '../services/goals';
import { calculateDailySummary } from '../services/progress';
import {
  isHabitScheduledOnDate,
  isHabitSnoozedOnDate,
  isHabitVisibleOnDate,
} from '../services/schedule';
import { useHabitStore } from '../store/useHabitStore';
import type { HabitFormInput, HabitWithMeta } from '../types/habit';

const HabitsPage: React.FC = () => {
  const habits = useHabitStore((s) => s.habits);
  const archivedHabits = useHabitStore((s) => s.archivedHabits);
  const today = useHabitStore((s) => s.today);
  const selectedDate = useHabitStore((s) => s.selectedDate);
  const showCardHeatmap = useHabitStore((s) => s.showCardHeatmap);
  const setSelectedDate = useHabitStore((s) => s.setSelectedDate);
  const setShowCardHeatmap = useHabitStore((s) => s.setShowCardHeatmap);
  const createHabit = useHabitStore((s) => s.createHabit);
  const updateHabit = useHabitStore((s) => s.updateHabit);
  const toggleCheckIn = useHabitStore((s) => s.toggleCheckIn);
  const adjustCheckInValue = useHabitStore((s) => s.adjustCheckInValue);
  const setCheckInValue = useHabitStore((s) => s.setCheckInValue);
  const checkAndCelebrateHabit = useHabitStore((s) => s.checkAndCelebrateHabit);
  const celebrationCount = useHabitStore((s) => s.celebrationItems.length);
  const snoozeHabit = useHabitStore((s) => s.snoozeHabit);
  const endSnooze = useHabitStore((s) => s.endSnooze);
  const archiveHabit = useHabitStore((s) => s.archiveHabit);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<HabitWithMeta | null>(null);
  const [overviewHabitId, setOverviewHabitId] = useState<string | null>(null);
  const [totalSheetHabitId, setTotalSheetHabitId] = useState<string | null>(
    null,
  );
  const [feedbackTrigger, setFeedbackTrigger] =
    useState<CardFeedbackTrigger | null>(null);
  const [toastError, setToastError] = useState<string | null>(null);

  const overviewHabit = useMemo(
    () => habits.find((h) => h.id === overviewHabitId) ?? null,
    [habits, overviewHabitId],
  );
  const totalSheetHabit = useMemo(
    () => habits.find((h) => h.id === totalSheetHabitId) ?? null,
    [habits, totalSheetHabitId],
  );
  const totalSheetGoal = useMemo(
    () =>
      totalSheetHabit
        ? getEffectiveGoalOnDate(totalSheetHabit.goalHistory, selectedDate)
        : null,
    [totalSheetHabit, selectedDate],
  );

  const availableUnits = useMemo(
    () => getAvailableUnitOptions([...habits, ...archivedHabits]),
    [habits, archivedHabits],
  );

  const dailySummary = useMemo(
    () => calculateDailySummary(habits, selectedDate, today),
    [habits, selectedDate, today],
  );

  const visibleItems = useMemo(() => {
    return habits
      .filter((habit) => isHabitVisibleOnDate(habit, selectedDate))
      .map((habit) => {
        const isScheduled = isHabitScheduledOnDate(
          habit.frequencyHistory,
          selectedDate,
        );
        const isSnoozed = isHabitSnoozedOnDate(habit.pauses, selectedDate);
        const isChecked = isHabitCompletedOnDate(
          habit.goalHistory,
          habit.checkInValues,
          selectedDate,
        );
        const isDimmed = !isScheduled || isSnoozed;
        const statusLabel = isSnoozed
          ? 'Ditunda'
          : !isScheduled
            ? 'Tidak dijadwalkan'
            : undefined;
        return { habit, isChecked, isDimmed, statusLabel };
      });
  }, [habits, selectedDate]);

  const openCreateForm = () => {
    setEditingHabit(null);
    setIsFormOpen(true);
  };

  const openEditForm = (habit: HabitWithMeta) => {
    setEditingHabit(habit);
    setIsFormOpen(true);
  };

  const openOverview = (habit: HabitWithMeta) => {
    setOverviewHabitId(habit.id);
  };

  const handleSave = async (input: HabitFormInput, editingId: string | null) => {
    if (editingId) {
      await updateHabit(editingId, input);
    } else {
      await createHabit(input);
    }
  };

  const handleToggleCheck = (habit: HabitWithMeta) => {
    void toggleCheckIn(habit.id, selectedDate, {
      checkCelebrations: true,
    }).catch(() => {
      setToastError('Gagal menyimpan perubahan. Tampilan dikembalikan.');
    });
  };

  const handleIncrement = (habit: HabitWithMeta) => {
    void adjustCheckInValue(habit.id, selectedDate, 1, {
      checkCelebrations: true,
    }).catch(() => {
      setToastError('Gagal menyimpan perubahan. Tampilan dikembalikan.');
    });
  };

  const handleDecrement = (habit: HabitWithMeta) => {
    void adjustCheckInValue(habit.id, selectedDate, -1).catch(() => {
      setToastError('Gagal menyimpan perubahan. Tampilan dikembalikan.');
    });
  };

  const handleSaveTotalSheet = (value: number) => {
    if (!totalSheetHabit || !totalSheetGoal) return;
    const habitId = totalSheetHabit.id;
    const targetDate = selectedDate;
    const prevValue = getCheckInValueOnDate(
      totalSheetHabit.checkInValues,
      targetDate,
    );
    const kind = classifyCheckFeedback({
      habitType: totalSheetGoal.habitType,
      target: totalSheetGoal.target,
      prevValue,
      nextValue: value,
    });

    setTotalSheetHabitId(null);

    // Putar umpan balik setelah sheet tertutup (PRD 12)
    window.setTimeout(() => {
      if (kind !== 'none' && kind !== 'down') {
        setFeedbackTrigger({
          habitId,
          date: targetDate,
          kind,
          key: Date.now(),
        });
      }
      void setCheckInValue(habitId, targetDate, value, {
        checkCelebrations: true,
      }).catch(() => {
        setToastError('Gagal menyimpan perubahan. Tampilan dikembalikan.');
      });
    }, 180);
  };

  return (
    <IonPage>
      <AppHeader onAddHabit={openCreateForm}>
        <WeeklyCalendar
          today={today}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />
      </AppHeader>

      <IonContent fullscreen>
        {habits.length === 0 ? (
          <div className="sw-empty-state">
            <IonIcon
              icon={checkmarkCircleOutline}
              className="sw-empty-icon"
              aria-hidden="true"
            />
            <h1 className="sw-empty-title">Belum ada habit</h1>
            <IonButton color="primary" onClick={openCreateForm}>
              Buat habit
            </IonButton>
          </div>
        ) : (
          <>
            <div className="sw-heatmap-toggle-bar">
              <IonToggle
                checked={showCardHeatmap}
                labelPlacement="start"
                onIonChange={(e) => {
                  void setShowCardHeatmap(Boolean(e.detail.checked));
                }}
              >
                <span className="sw-caption">Heatmap</span>
              </IonToggle>
            </div>

            <DailyMountainCard
              summary={dailySummary}
              holdSunRise={celebrationCount > 0}
            />

            {visibleItems.length === 0 ? (
              <div className="sw-empty-state">
                <p className="sw-empty-subtitle">
                  Belum ada habit aktif pada tanggal ini
                </p>
              </div>
            ) : (
              <div className="sw-habit-list">
                {visibleItems.map(({ habit, isChecked, isDimmed, statusLabel }) => (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    today={today}
                    selectedDate={selectedDate}
                    showHeatmap={showCardHeatmap}
                    checked={isChecked}
                    isDimmed={isDimmed}
                    statusLabel={statusLabel}
                    feedbackTrigger={feedbackTrigger}
                    onCardClick={openOverview}
                    onToggleCheck={handleToggleCheck}
                    onIncrement={handleIncrement}
                    onDecrement={handleDecrement}
                    onOpenTotalSheet={(h) => setTotalSheetHabitId(h.id)}
                  />
                ))}
              </div>
            )}
          </>
        )}

        <HabitOverviewModal
          habit={overviewHabit}
          today={today}
          isSuppressedByChildModal={isFormOpen}
          onClose={() => setOverviewHabitId(null)}
          onEdit={openEditForm}
          onToggleDate={(habitId, date) => {
            void toggleCheckIn(habitId, date).catch(() => {
              setToastError('Gagal menyimpan perubahan. Tampilan dikembalikan.');
            });
          }}
          onSetDateValue={(habitId, date, value) => {
            void setCheckInValue(habitId, date, value).catch(() => {
              setToastError('Gagal menyimpan perubahan. Tampilan dikembalikan.');
            });
          }}
          onEditDatesDone={(habitId) => {
            void checkAndCelebrateHabit(habitId).catch(() => {});
          }}
          onSnooze={snoozeHabit}
          onEndSnooze={endSnooze}
          onArchive={archiveHabit}
        />

        <HabitFormModal
          isOpen={isFormOpen}
          editingHabit={editingHabit}
          availableUnits={availableUnits}
          onClose={() => {
            setIsFormOpen(false);
            setEditingHabit(null);
          }}
          onSave={handleSave}
        />

        <TotalInputSheet
          isOpen={totalSheetHabit !== null && totalSheetGoal !== null}
          habitName={totalSheetHabit?.name ?? ''}
          habitIcon={totalSheetHabit?.icon ?? 'water'}
          habitColor={totalSheetHabit?.color ?? 'orange'}
          date={selectedDate}
          today={today}
          currentValue={
            totalSheetHabit
              ? getCheckInValueOnDate(totalSheetHabit.checkInValues, selectedDate)
              : 0
          }
          target={totalSheetGoal?.target ?? 1}
          unit={totalSheetGoal?.unit ?? null}
          onSave={handleSaveTotalSheet}
          onClose={() => setTotalSheetHabitId(null)}
        />

        <IonToast
          isOpen={toastError !== null}
          message={toastError ?? ''}
          duration={2600}
          color="danger"
          onDidDismiss={() => setToastError(null)}
        />
      </IonContent>
    </IonPage>
  );
};

export default HabitsPage;
