import { create } from 'zustand';
import { habitRepository } from '../db/habitRepository';
import type { HabitFormInput, HabitWithMeta } from '../types/habit';

interface HabitStoreState {
  habits: HabitWithMeta[];
  isLoaded: boolean;
  error: string | null;
  loadHabits: () => Promise<void>;
  createHabit: (input: HabitFormInput) => Promise<string>;
  updateHabit: (id: string, input: HabitFormInput) => Promise<void>;
}

export const useHabitStore = create<HabitStoreState>((set, get) => ({
  habits: [],
  isLoaded: false,
  error: null,

  async loadHabits() {
    try {
      const habits = await habitRepository.getActiveHabits();
      set({ habits, isLoaded: true, error: null });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal memuat daftar habit.';
      set({ error: message, isLoaded: true });
      throw err;
    }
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
}));
