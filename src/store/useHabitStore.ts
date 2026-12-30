import { create } from 'zustand';
import { habitRepository } from '../db/habitRepository';
import { syncHabitNotifications } from '../services/notifications';
import { resolveSelectedDateAfterRollover } from '../services/schedule';
import type { BackupDatabaseTables } from '../services/backup';
import type { HabitFormInput, HabitWithMeta } from '../types/habit';
import {
  buildSilentCelebrationRows,
  findNewCelebrations,
  type CelebrationItem,
} from '../services/celebrations';
import { getCompletedDates } from '../services/goals';
import { getLast7Days, getLocalDateTimeString, getTodayLocalDate } from '../utils/date';

const SHOW_CARD_HEATMAP_KEY = 'show_card_heatmap';
const NOTIFICATIONS_ENABLED_KEY = 'notifications_enabled';

interface HabitStoreState {
  habits: HabitWithMeta[];
  archivedHabits: HabitWithMeta[];
  today: string;
  selectedDate: string;
  showCardHeatmap: boolean;
  notificationsEnabled: boolean;
  isLoaded: boolean;
  error: string | null;
  celebrationItems: CelebrationItem[];
  dismissCelebration: () => void;
  checkAndCelebrateHabit: (habitId: string) => Promise<void>;
  loadHabits: () => Promise<void>;
  loadArchivedHabits: () => Promise<void>;
  setSelectedDate: (date: string) => void;
  setShowCardHeatmap: (show: boolean) => Promise<void>;
  setNotificationsEnabled: (enabled: boolean) => Promise<boolean>;
  syncNotifications: (requestPermissionIfNeeded?: boolean) => Promise<boolean>;
  syncToday: () => void;
  createHabit: (input: HabitFormInput) => Promise<string>;
  updateHabit: (id: string, input: HabitFormInput) => Promise<void>;
  toggleCheckIn: (
    habitId: string,
    date: string,
    options?: { checkCelebrations?: boolean },
  ) => Promise<boolean>;
  snoozeHabit: (habitId: string, startDate: string, endDate: string) => Promise<void>;
  endSnooze: (habitId: string) => Promise<void>;
  archiveHabit: (habitId: string) => Promise<void>;
  restoreHabit: (habitId: string) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;
  replaceAllData: (data: BackupDatabaseTables) => Promise<void>;
}

const initialToday = getTodayLocalDate();
const toggleQueues = new Map<string, Promise<boolean>>();

export const useHabitStore = create<HabitStoreState>((set, get) => ({
  habits: [],
  archivedHabits: [],
  today: initialToday,
  selectedDate: initialToday,
  showCardHeatmap: true,
  notificationsEnabled: true,
  isLoaded: false,
  error: null,
  celebrationItems: [],

  dismissCelebration() {
    set({ celebrationItems: [] });
  },

  async checkAndCelebrateHabit(habitId) {
    const habit = get().habits.find((h) => h.id === habitId);
    if (!habit) return;
    const today = get().today;
    const celebratedKeys = await habitRepository.getCelebratedBadgeKeys(habitId);
    const newItems = findNewCelebrations({ habit, today, celebratedKeys });
    if (newItems.length === 0) return;

    const timestamp = getLocalDateTimeString();
    await habitRepository.recordBadgeCelebrations(
      newItems.map((item) => ({
        habit_id: item.habitId,
        badge_key: item.badgeId,
        celebrated_at: timestamp,
      })),
    );
    set((state) => ({
      celebrationItems: [...state.celebrationItems, ...newItems],
    }));
  },

  async loadHabits() {
    try {
      const [habits, archivedHabits, heatmapSetting, notifSetting] =
        await Promise.all([
          habitRepository.getActiveHabits(),
          habitRepository.getArchivedHabits(),
          habitRepository.getSetting(SHOW_CARD_HEATMAP_KEY),
          habitRepository.getSetting(NOTIFICATIONS_ENABLED_KEY),
        ]);
      const showCardHeatmap =
        heatmapSetting === null ? true : heatmapSetting === '1';
      const notificationsEnabled =
        notifSetting === null ? true : notifSetting === '1';
      set({
        habits,
        archivedHabits,
        showCardHeatmap,
        notificationsEnabled,
        isLoaded: true,
        error: null,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal memuat daftar habit.';
      set({ error: message, isLoaded: true });
      throw err;
    }
  },

  async loadArchivedHabits() {
    const archivedHabits = await habitRepository.getArchivedHabits();
    set({ archivedHabits });
  },

  setSelectedDate(date) {
    set({ selectedDate: date });
  },

  async setShowCardHeatmap(show) {
    const prev = get().showCardHeatmap;
    set({ showCardHeatmap: show });
    try {
      await habitRepository.setSetting(SHOW_CARD_HEATMAP_KEY, show ? '1' : '0');
    } catch (err) {
      set({ showCardHeatmap: prev });
      throw err;
    }
  },

  async setNotificationsEnabled(enabled) {
    const prev = get().notificationsEnabled;
    set({ notificationsEnabled: enabled });
    try {
      await habitRepository.setSetting(
        NOTIFICATIONS_ENABLED_KEY,
        enabled ? '1' : '0',
      );
      const result = await syncHabitNotifications(get().habits, {
        notificationsEnabled: enabled,
        today: get().today,
        requestPermissionIfNeeded: enabled,
      });
      if (enabled && !result.permissionGranted) {
        set({ notificationsEnabled: false });
        await habitRepository.setSetting(NOTIFICATIONS_ENABLED_KEY, '0');
        return false;
      }
      return true;
    } catch (err) {
      set({ notificationsEnabled: prev });
      throw err;
    }
  },

  async syncNotifications(requestPermissionIfNeeded = false) {
    const result = await syncHabitNotifications(get().habits, {
      notificationsEnabled: get().notificationsEnabled,
      today: get().today,
      requestPermissionIfNeeded,
    });
    return result.permissionGranted;
  },

  syncToday() {
    const newToday = getTodayLocalDate();
    const { today: prevToday, selectedDate } = get();
    if (newToday === prevToday) return;

    const validWindowDates = getLast7Days(newToday).map((d) => d.date);
    const nextSelected = resolveSelectedDateAfterRollover(
      prevToday,
      newToday,
      selectedDate,
      validWindowDates,
    );
    set({ today: newToday, selectedDate: nextSelected });
    void get().syncNotifications(false);
  },

  async createHabit(input) {
    const id = await habitRepository.createHabit(input);
    await get().loadHabits();
    const hasReminder = Boolean(input.reminderTime.trim());
    void get().syncNotifications(hasReminder && get().notificationsEnabled);
    return id;
  },

  async updateHabit(id, input) {
    await habitRepository.updateHabit(id, input);
    await get().loadHabits();
    const updated = get().habits.find((h) => h.id === id);
    if (updated) {
      await habitRepository.recordBadgeCelebrations(
        buildSilentCelebrationRows([updated], get().today, getLocalDateTimeString()),
      );
    }
    const hasReminder = Boolean(input.reminderTime.trim());
    void get().syncNotifications(hasReminder && get().notificationsEnabled);
  },

  async toggleCheckIn(habitId, date, options) {
    const queueKey = `${habitId}:${date}`;
    let optimisticChecked = false;

    set((state) => ({
      habits: state.habits.map((h) => {
        if (h.id !== habitId) return h;
        const nextValues = { ...h.checkInValues };
        const alreadyHasValue = (nextValues[date] ?? 0) > 0;
        if (alreadyHasValue) {
          delete nextValues[date];
          optimisticChecked = false;
        } else {
          nextValues[date] = 1;
          optimisticChecked = true;
        }
        const nextCompleted = getCompletedDates(h.goalHistory, nextValues);
        return {
          ...h,
          checkInValues: nextValues,
          checkIns: nextCompleted,
          totalRepetitions: nextCompleted.length,
        };
      }),
    }));

    const prevTask = toggleQueues.get(queueKey) ?? Promise.resolve(false);
    const nextTask = prevTask
      .catch(() => false)
      .then(async () => {
        try {
          const actualChecked = await habitRepository.toggleCheckIn(habitId, date);
          return actualChecked;
        } catch (err) {
          await get().loadHabits().catch(() => {});
          throw err;
        }
      });

    toggleQueues.set(queueKey, nextTask);

    try {
      const actualChecked = await nextTask;
      if (toggleQueues.get(queueKey) === nextTask && actualChecked !== optimisticChecked) {
        await get().loadHabits();
      }
      if (actualChecked && options?.checkCelebrations) {
        void get().checkAndCelebrateHabit(habitId).catch(() => {});
      }
      return actualChecked;
    } finally {
      if (toggleQueues.get(queueKey) === nextTask) {
        toggleQueues.delete(queueKey);
      }
    }
  },

  async snoozeHabit(habitId, startDate, endDate) {
    await habitRepository.snoozeHabit(habitId, startDate, endDate);
    await get().loadHabits();
    const updated = get().habits.find((h) => h.id === habitId);
    if (updated) {
      await habitRepository.recordBadgeCelebrations(
        buildSilentCelebrationRows([updated], get().today, getLocalDateTimeString()),
      );
    }
    void get().syncNotifications(false);
  },

  async endSnooze(habitId) {
    await habitRepository.endSnooze(habitId, get().today);
    await get().loadHabits();
    const updated = get().habits.find((h) => h.id === habitId);
    if (updated) {
      await habitRepository.recordBadgeCelebrations(
        buildSilentCelebrationRows([updated], get().today, getLocalDateTimeString()),
      );
    }
    void get().syncNotifications(false);
  },

  async archiveHabit(habitId) {
    await habitRepository.archiveHabit(habitId, get().today);
    await get().loadHabits();
    void get().syncNotifications(false);
  },

  async restoreHabit(habitId) {
    await habitRepository.restoreHabit(habitId, get().today);
    await get().loadHabits();
    const restored = get().habits.find((h) => h.id === habitId);
    if (restored) {
      await habitRepository.recordBadgeCelebrations(
        buildSilentCelebrationRows([restored], get().today, getLocalDateTimeString()),
      );
    }
    void get().syncNotifications(false);
  },

  async deleteHabit(habitId) {
    await habitRepository.deleteHabit(habitId);
    await get().loadHabits();
    void get().syncNotifications(false);
  },

  async replaceAllData(data) {
    await habitRepository.replaceAllData(data);
    await habitRepository.recordAllAchievedBadgesSilently(get().today);
    await get().loadHabits();
    void get().syncNotifications(false);
  },
}));
