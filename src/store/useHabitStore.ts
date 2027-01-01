import { create } from 'zustand';
import { habitRepository } from '../db/habitRepository';
import {
  LANGUAGE_STORAGE_KEY,
  applyLangToDocument,
  getInitialLang,
  parseLang,
  syncActiveLang,
  t,
  writeStoredLang,
  type Lang,
} from '../i18n';
import { syncHabitNotifications } from '../services/notifications';
import { resolveSelectedDateAfterRollover } from '../services/schedule';
import {
  preserveLanguageSetting,
  type BackupDatabaseTables,
  type BackupModuleName,
} from '../services/backup';
import type { HabitFormInput, HabitWithMeta } from '../types/habit';
import {
  buildSilentCelebrationRows,
  findNewCelebrations,
  type CelebrationItem,
} from '../services/celebrations';
import {
  MAX_CHECK_IN_VALUE,
  getCheckInValueOnDate,
  getCompletedDates,
  getEffectiveGoalOnDate,
  roundToTwoDecimals,
} from '../services/goals';
import { getLast7Days, getLocalDateTimeString, getTodayLocalDate } from '../utils/date';

const SHOW_CARD_HEATMAP_KEY = 'show_card_heatmap';
const NOTIFICATIONS_ENABLED_KEY = 'notifications_enabled';

export interface CheckInWriteResult {
  prevValue: number;
  nextValue: number;
  reachedTarget: boolean;
}

interface HabitStoreState {
  habits: HabitWithMeta[];
  archivedHabits: HabitWithMeta[];
  today: string;
  selectedDate: string;
  showCardHeatmap: boolean;
  notificationsEnabled: boolean;
  language: Lang;
  hasLanguageSetting: boolean;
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
  setLanguage: (lang: Lang) => Promise<void>;
  syncNotifications: (requestPermissionIfNeeded?: boolean) => Promise<boolean>;
  syncToday: () => void;
  createHabit: (input: HabitFormInput) => Promise<string>;
  updateHabit: (id: string, input: HabitFormInput) => Promise<void>;
  toggleCheckIn: (
    habitId: string,
    date: string,
    options?: { checkCelebrations?: boolean },
  ) => Promise<boolean>;
  adjustCheckInValue: (
    habitId: string,
    date: string,
    delta: number,
    options?: { checkCelebrations?: boolean },
  ) => Promise<CheckInWriteResult>;
  setCheckInValue: (
    habitId: string,
    date: string,
    value: number,
    options?: { checkCelebrations?: boolean },
  ) => Promise<CheckInWriteResult>;
  snoozeHabit: (habitId: string, startDate: string, endDate: string) => Promise<void>;
  endSnooze: (habitId: string) => Promise<void>;
  archiveHabit: (habitId: string) => Promise<void>;
  restoreHabit: (habitId: string) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;
  replaceAllData: (
    data: BackupDatabaseTables,
    modules?: readonly BackupModuleName[],
  ) => Promise<void>;
}

const initialToday = getTodayLocalDate();
const checkInQueues = new Map<string, Promise<number>>();

export const useHabitStore = create<HabitStoreState>((set, get) => ({
  habits: [],
  archivedHabits: [],
  today: initialToday,
  selectedDate: initialToday,
  showCardHeatmap: true,
  notificationsEnabled: true,
  language: getInitialLang(),
  hasLanguageSetting: false,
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
      const [habits, archivedHabits, heatmapSetting, notifSetting, langSetting] =
        await Promise.all([
          habitRepository.getActiveHabits(),
          habitRepository.getArchivedHabits(),
          habitRepository.getSetting(SHOW_CARD_HEATMAP_KEY),
          habitRepository.getSetting(NOTIFICATIONS_ENABLED_KEY),
          habitRepository.getSetting(LANGUAGE_STORAGE_KEY),
        ]);
      const showCardHeatmap =
        heatmapSetting === null ? true : heatmapSetting === '1';
      const notificationsEnabled =
        notifSetting === null ? true : notifSetting === '1';
      const storedLang = parseLang(langSetting);
      const language = storedLang ?? get().language;
      if (storedLang) {
        writeStoredLang(storedLang);
      }
      set({
        habits,
        archivedHabits,
        showCardHeatmap,
        notificationsEnabled,
        language,
        hasLanguageSetting: storedLang !== null,
        isLoaded: true,
        error: null,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t(get().language).errors.loadHabitsFailed;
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

  async setLanguage(lang) {
    const prev = get().language;
    const prevHasSetting = get().hasLanguageSetting;
    set({ language: lang, hasLanguageSetting: true });
    writeStoredLang(lang);
    try {
      await habitRepository.setSetting(LANGUAGE_STORAGE_KEY, lang);
      void get().syncNotifications(false);
    } catch (err) {
      set({ language: prev, hasLanguageSetting: prevHasSetting });
      writeStoredLang(prev);
      throw err;
    }
  },

  async syncNotifications(requestPermissionIfNeeded = false) {
    const result = await syncHabitNotifications(get().habits, {
      notificationsEnabled: get().notificationsEnabled,
      today: get().today,
      requestPermissionIfNeeded,
      lang: get().language,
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
    void get().syncNotifications(input.reminderEnabled && get().notificationsEnabled);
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
    void get().syncNotifications(input.reminderEnabled && get().notificationsEnabled);
  },

  async toggleCheckIn(habitId, date, options) {
    const habit = get().habits.find((h) => h.id === habitId);
    const current = habit ? getCheckInValueOnDate(habit.checkInValues, date) : 0;
    const nextValue = current > 0 ? 0 : 1;
    const result = await get().setCheckInValue(habitId, date, nextValue, options);
    return result.nextValue > 0;
  },

  async adjustCheckInValue(habitId, date, delta, options) {
    const queueKey = `${habitId}:${date}`;
    let prevValue = 0;
    let optimisticValue = 0;
    let reachedTarget = false;

    set((state) => ({
      habits: state.habits.map((h) => {
        if (h.id !== habitId) return h;
        const goal = getEffectiveGoalOnDate(h.goalHistory, date);
        prevValue = getCheckInValueOnDate(h.checkInValues, date);
        optimisticValue = roundToTwoDecimals(
          Math.min(MAX_CHECK_IN_VALUE, Math.max(0, prevValue + delta)),
        );
        reachedTarget =
          goal.target > 0 && prevValue < goal.target && optimisticValue >= goal.target;
        const nextValues = { ...h.checkInValues };
        if (optimisticValue <= 0) {
          delete nextValues[date];
        } else {
          nextValues[date] = optimisticValue;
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

    const prevTask = checkInQueues.get(queueKey) ?? Promise.resolve(prevValue);
    const nextTask = prevTask
      .catch(() => prevValue)
      .then(async () => {
        try {
          return await habitRepository.adjustCheckInValue(habitId, date, delta);
        } catch (err) {
          await get().loadHabits().catch(() => {});
          throw err;
        }
      });

    checkInQueues.set(queueKey, nextTask);

    try {
      const actualValue = await nextTask;
      if (checkInQueues.get(queueKey) === nextTask) {
        const latestHabit = get().habits.find((h) => h.id === habitId);
        const latestOptimistic = latestHabit
          ? getCheckInValueOnDate(latestHabit.checkInValues, date)
          : 0;
        if (actualValue !== latestOptimistic) {
          await get().loadHabits();
        }
      }
      if (reachedTarget && options?.checkCelebrations) {
        void get().checkAndCelebrateHabit(habitId).catch(() => {});
      }
      return { prevValue, nextValue: actualValue, reachedTarget };
    } finally {
      if (checkInQueues.get(queueKey) === nextTask) {
        checkInQueues.delete(queueKey);
      }
    }
  },

  async setCheckInValue(habitId, date, rawValue, options) {
    const queueKey = `${habitId}:${date}`;
    let prevValue = 0;
    const clampedValue = roundToTwoDecimals(
      Math.min(MAX_CHECK_IN_VALUE, Math.max(0, rawValue)),
    );
    let reachedTarget = false;

    set((state) => ({
      habits: state.habits.map((h) => {
        if (h.id !== habitId) return h;
        const goal = getEffectiveGoalOnDate(h.goalHistory, date);
        prevValue = getCheckInValueOnDate(h.checkInValues, date);
        reachedTarget =
          goal.target > 0 && prevValue < goal.target && clampedValue >= goal.target;
        const nextValues = { ...h.checkInValues };
        if (clampedValue <= 0) {
          delete nextValues[date];
        } else {
          nextValues[date] = clampedValue;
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

    const prevTask = checkInQueues.get(queueKey) ?? Promise.resolve(prevValue);
    const nextTask = prevTask
      .catch(() => prevValue)
      .then(async () => {
        try {
          return await habitRepository.setCheckInValue(
            habitId,
            date,
            clampedValue,
          );
        } catch (err) {
          await get().loadHabits().catch(() => {});
          throw err;
        }
      });

    checkInQueues.set(queueKey, nextTask);

    try {
      const actualValue = await nextTask;
      if (checkInQueues.get(queueKey) === nextTask) {
        const latestHabit = get().habits.find((h) => h.id === habitId);
        const latestOptimistic = latestHabit
          ? getCheckInValueOnDate(latestHabit.checkInValues, date)
          : 0;
        if (actualValue !== latestOptimistic) {
          await get().loadHabits();
        }
      }
      if (reachedTarget && options?.checkCelebrations) {
        void get().checkAndCelebrateHabit(habitId).catch(() => {});
      }
      return { prevValue, nextValue: actualValue, reachedTarget };
    } finally {
      if (checkInQueues.get(queueKey) === nextTask) {
        checkInQueues.delete(queueKey);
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

  async replaceAllData(data, modules = ['habits', 'settings']) {
    const nextData: BackupDatabaseTables = modules.includes('settings')
      ? {
          ...data,
          settings: preserveLanguageSetting(data.settings, get().language),
        }
      : data;
    await habitRepository.replaceAllData(nextData, modules);
    if (modules.includes('habits')) {
      await habitRepository.recordAllAchievedBadgesSilently(get().today);
    }
    await get().loadHabits();
    void get().syncNotifications(false);
  },
}));

applyLangToDocument(useHabitStore.getState().language);
syncActiveLang(useHabitStore.getState().language);
useHabitStore.subscribe((state, prevState) => {
  if (state.language !== prevState.language) {
    applyLangToDocument(state.language);
    syncActiveLang(state.language);
  }
});
