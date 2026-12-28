import { addDays } from 'date-fns';
import { Capacitor } from '@capacitor/core';
import {
  LocalNotifications,
  Weekday,
  type LocalNotificationSchema,
} from '@capacitor/local-notifications';
import type { HabitWithMeta, WeekdayNumber } from '../types/habit';
import { parseLocalDate } from '../utils/date';
import { getActiveSnooze } from './pauses';

export const REMINDER_CHANNEL_ID = 'streakwise-reminders';

/**
 * Mengubah WeekdayNumber aplikasi (1=Senin ... 7=Minggu)
 * ke enum Weekday @capacitor/local-notifications (1=Sunday, 2=Monday ... 7=Saturday).
 */
export function mapToCapacitorWeekday(day: WeekdayNumber): Weekday {
  return (day === 7 ? Weekday.Sunday : day + 1) as Weekday;
}

/**
 * Menghasilkan ID integer 32-bit positif yang deterministik dari kunci string.
 */
export function stableNotificationId(key: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const positive = hash & 0x7fffffff;
  return positive === 0 ? 1 : positive;
}

export function parseReminderTime(
  value: string | null | undefined,
): { hour: number; minute: number } | null {
  if (!value) return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  if (!match) return null;
  return {
    hour: Number(match[1]),
    minute: Number(match[2]),
  };
}

export interface PlannedNotification {
  id: number;
  title: string;
  body: string;
  kind: 'daily' | 'weekday' | 'once_after_snooze';
  weekday?: Weekday;
  hour: number;
  minute: number;
  at?: Date;
}

/**
 * Fungsi murni menyusun daftar pengingat yang harus dijadwalkan (PRD 10):
 * - Nonaktif jika notificationsEnabled === false.
 * - Habit diarsipkan/tanpa reminderTime dilewati.
 * - "Setiap hari" dan "X kali seminggu" diingatkan setiap hari.
 * - "Hari tertentu" diingatkan pada hari terjadwal saja.
 * - Saat ditunda, pengingat berulang diganti sekali jalan sehari setelah penundaan berakhir.
 */
export function buildHabitNotificationPlans(
  habits: readonly HabitWithMeta[],
  options: {
    notificationsEnabled: boolean;
    today: string;
    now?: Date;
  },
): PlannedNotification[] {
  if (!options.notificationsEnabled) {
    return [];
  }

  const now = options.now ?? new Date();
  const plans: PlannedNotification[] = [];

  for (const habit of habits) {
    if (habit.archivedAt !== null) continue;
    const time = parseReminderTime(habit.reminderTime);
    if (!time) continue;

    const title = habit.name;
    const body = 'Waktunya menyelesaikan habit hari ini.';
    const activeSnooze = getActiveSnooze(habit.pauses, options.today);

    if (activeSnooze && activeSnooze.endDate) {
      const resumeDate = addDays(parseLocalDate(activeSnooze.endDate), 1);
      resumeDate.setHours(time.hour, time.minute, 0, 0);
      if (resumeDate.getTime() > now.getTime()) {
        plans.push({
          id: stableNotificationId(`${habit.id}:resume:${activeSnooze.endDate}`),
          title,
          body,
          kind: 'once_after_snooze',
          hour: time.hour,
          minute: time.minute,
          at: resumeDate,
        });
      }
      continue;
    }

    if (habit.currentFrequency.frequencyType === 'specific_days') {
      const days = [...new Set(habit.currentFrequency.daysOfWeek)].sort(
        (a, b) => a - b,
      );
      for (const day of days) {
        plans.push({
          id: stableNotificationId(`${habit.id}:day:${day}`),
          title,
          body,
          kind: 'weekday',
          weekday: mapToCapacitorWeekday(day),
          hour: time.hour,
          minute: time.minute,
        });
      }
    } else {
      // daily & times_per_week diingatkan setiap hari
      plans.push({
        id: stableNotificationId(`${habit.id}:daily`),
        title,
        body,
        kind: 'daily',
        hour: time.hour,
        minute: time.minute,
      });
    }
  }

  return plans;
}

export async function ensureNotificationChannel(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await LocalNotifications.createChannel({
      id: REMINDER_CHANNEL_ID,
      name: 'Pengingat habit',
      description: 'Notifikasi pengingat harian habit Streakwise',
      importance: 3,
      vibration: true,
    });
  } catch {
    // Abaikan jika platform tidak mendukung channel.
  }
}

export async function getNotificationPermissionState(): Promise<
  'granted' | 'denied' | 'prompt' | 'prompt-with-rationale' | 'web'
> {
  if (!Capacitor.isNativePlatform()) return 'web';
  const status = await LocalNotifications.checkPermissions();
  return status.display;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return true;
  const current = await LocalNotifications.checkPermissions();
  if (current.display === 'granted') return true;
  const requested = await LocalNotifications.requestPermissions();
  return requested.display === 'granted';
}

export async function cancelAllScheduledNotifications(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((n) => ({ id: n.id })),
      });
    }
  } catch {
    // Jangan gagalkan alur UI jika API pembatalan bermasalah.
  }
}

export async function syncHabitNotifications(
  habits: readonly HabitWithMeta[],
  options: {
    notificationsEnabled: boolean;
    today: string;
    requestPermissionIfNeeded?: boolean;
  },
): Promise<{ permissionGranted: boolean; scheduledCount: number }> {
  if (!Capacitor.isNativePlatform()) {
    return { permissionGranted: true, scheduledCount: 0 };
  }

  const plans = buildHabitNotificationPlans(habits, {
    notificationsEnabled: options.notificationsEnabled,
    today: options.today,
  });

  if (!options.notificationsEnabled || plans.length === 0) {
    await cancelAllScheduledNotifications();
    return { permissionGranted: true, scheduledCount: 0 };
  }

  let perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted' && options.requestPermissionIfNeeded) {
    perm = await LocalNotifications.requestPermissions();
  }

  if (perm.display !== 'granted') {
    await cancelAllScheduledNotifications();
    return { permissionGranted: false, scheduledCount: 0 };
  }

  await ensureNotificationChannel();
  await cancelAllScheduledNotifications();

  const notifications: LocalNotificationSchema[] = plans.map((plan) => {
    if (plan.kind === 'once_after_snooze' && plan.at) {
      return {
        id: plan.id,
        title: plan.title,
        body: plan.body,
        channelId: REMINDER_CHANNEL_ID,
        isExactNotification: false,
        schedule: {
          at: plan.at,
          allowWhileIdle: true,
        },
      };
    }

    if (plan.kind === 'weekday' && plan.weekday !== undefined) {
      return {
        id: plan.id,
        title: plan.title,
        body: plan.body,
        channelId: REMINDER_CHANNEL_ID,
        isExactNotification: false,
        schedule: {
          on: {
            weekday: plan.weekday,
            hour: plan.hour,
            minute: plan.minute,
          },
          allowWhileIdle: true,
        },
      };
    }

    return {
      id: plan.id,
      title: plan.title,
      body: plan.body,
      channelId: REMINDER_CHANNEL_ID,
      isExactNotification: false,
      schedule: {
        on: {
          hour: plan.hour,
          minute: plan.minute,
        },
        allowWhileIdle: true,
      },
    };
  });

  await LocalNotifications.schedule({ notifications });
  return { permissionGranted: true, scheduledCount: notifications.length };
}
