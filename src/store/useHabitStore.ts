import { create } from 'zustand';
import { habitRepository } from '../db/habitRepository';
import { resolveSelectedDateAfterRollover } from '../services/schedule';
import type { HabitFormInput, HabitWithMeta } from '../types/habit';
import { getLast7Days, getTodayLocalDate } from '../utils/date';

const SHOW_CARD_HEATMAP_KEY = 'show_card_heatmap';

interface HabitStoreState {
  habits: HabitWithMeta[];
  today: string;
  selectedDate: string;
  showCardHeatmap: boolean;
  isLoaded: boolean;
  error: string | null;
  loadHabits: () => Promise<void>;
  setSelectedDate: (date: string) => void;
  setShowCardHeatmap: (show: boolean) => Promise<void>;
  syncToday: () => void;
  createHabit: (input: HabitFormInput) => Promise<string>;
  updateHabit: (id: string, input: HabitFormInput) => Promise<void>;
  toggleCheckIn: (habitId: string, date: string) => Promise<boolean>;
}

const initialToday = getTodayLocalDate();

export const useHabitStore = create<HabitStoreState>((set, get) => ({
  habits: [],
  today: initialToday,
  selectedDate: initialToday,
  showCardHeatmap: true,
  isLoaded: false,
  error: null,

  async loadHabits() {
    try {
      const [habits, heatmapSetting] = await Promise.all([
        habitRepository.getActiveHabits(),
        habitRepository.getSetting(SHOW_CARD_HEATMAP_KEY),
      ]);
      const showCardHeatmap = heatmapSetting === null ? true : heatmapSetting === '1';
      set({ habits, showCardHeatmap, isLoaded: true, error: null });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal memuat daftar habit.';
      set({ error: message, isLoaded: true });
      throw err;
    }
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
  },

  async createHabit(input) {
    const id = await habitRepository.createHabit(input);
    await get().loadHabits();
    return id;
  },

  async updateHabit(id, input) {
    await habitRepository.updateHabit(id, input);
    await get().loadHabits();
  },

  async toggleCheckIn(habitId, date) {
    const prevHabits = get().habits;

    // Update optimistik supaya check/uncheck & jumlah repetisi terasa instan.
    let optimisticChecked = false;
    set({
      habits: prevHabits.map((h) => {
        if (h.id !== habitId) return h;
        const alreadyChecked = h.checkIns.includes(date);
        optimisticChecked = !alreadyChecked;
        const nextCheckIns = alreadyChecked
          ? h.checkIns.filter((d) => d !== date)
          : [...h.checkIns, date].sort();
        return {
          ...h,
          checkIns: nextCheckIns,
          totalRepetitions: nextCheckIns.length,
        };
      }),
    });

    try {
      const actualChecked = await habitRepository.toggleCheckIn(habitId, date);
      if (actualChecked !== optimisticChecked) {
        await get().loadHabits();
      }
      return actualChecked;
    } catch (err) {
      set({ habits: prevHabits });
      throw err;
    }
  },
}));
