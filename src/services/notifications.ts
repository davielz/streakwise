import { addDays } from 'date-fns';
import { Capacitor } from '@capacitor/core';
import {
  LocalNotifications,
  Weekday,
  type LocalNotificationSchema,
} from '@capacitor/local-notifications';
import { t, type Lang } from '../i18n';
import type { HabitWithMeta, WeekdayNumber } from '../types/habit';
import { formatTimeDisplay, parseLocalDate } from '../utils/date';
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
 * Menggeser hari dalam minggu mundur sebanyak `dayOffset` hari (negatif = mundur).
 */
export function shiftWeekday(
  day: WeekdayNumber,
  dayOffset: number,
): WeekdayNumber {
  const zeroBased = (((day - 1 + dayOffset) % 7) + 7) % 7;
  return (zeroBased + 1) as WeekdayNumber;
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

/**
 * Menghitung jam notifikasi setelah dikurangi `offsetMin` menit.
 * Jika melewati tengah malam, `dayOffset` bernilai -1.
 */
export function computeReminderScheduleTime(
  habitTime: string,
  offsetMin: number,
): { hour: number; minute: number; dayOffset: number } | null {
  const parsed = parseReminderTime(habitTime);
  if (!parsed) return null;
  const safeOffset =
    typeof offsetMin === 'number' && Number.isFinite(offsetMin)
      ? Math.max(0, Math.round(offsetMin))
      : 0;
  const totalMin = parsed.hour * 60 + parsed.minute - safeOffset;
  const dayOffset = Math.floor(totalMin / 1440);
  const wrapped = ((totalMin % 1440) + 1440) % 1440;
  return {
    hour: Math.floor(wrapped / 60),
    minute: wrapped % 60,
    dayOffset,
  };
}

/**
 * Menyusun isi teks notifikasi sesuai PRD 6.6:
 * - Tepat waktu: "Saatnya pukul 09.00"
 * - Offset 60: "1 jam lagi, pukul 09.00"
 * - Offset lain: "5 menit lagi, pukul 09.00"
 */
export function formatNotificationBody(
  habitTime: string,
  offsetMin: number,
  lang: Lang = 'id',
): string {
  const displayTime = formatTimeDisplay(habitTime, lang);
  const dict = t(lang).notifications;
  if (offsetMin <= 0) {
    return dict.atTime(displayTime);
  }
  if (offsetMin === 60) {
    return dict.oneHourBefore(displayTime);
  }
  return dict.minutesBefore(offsetMin, displayTime);
}

export interface PlannedNotification {
  id: number;
  habitId: string;
  sourceTime: string;
  title: string;
  body: string;
  kind: 'daily' | 'weekday' | 'once_after_snooze';
  weekday?: Weekday;
  hour: number;
  minute: number;
  at?: Date;
}

/**
 * Fungsi murni menyusun daftar pengingat yang harus dijadwalkan (PRD 6.6):
 * - Nonaktif jika notificationsEnabled === false.
 * - Habit diarsipkan atau reminderEnabled === false dilewati.
 * - "Setiap hari" dan "X kali seminggu" memakai satu jadwal harian per waktu.
 * - "Hari tertentu" memakai jadwal mingguan per hari × per waktu (mundur bila lewat tengah malam).
 * - Saat ditunda, semua waktu diganti pengingat sekali jalan setelah penundaan berakhir.
 */
export function buildHabitNotificationPlans(
  habits: readonly HabitWithMeta[],
  options: {
    notificationsEnabled: boolean;
    today: string;
    now?: Date;
    lang?: Lang;
  },
): PlannedNotification[] {
  if (!options.notificationsEnabled) {
    return [];
  }

  const now = options.now ?? new Date();
  const lang = options.lang ?? 'id';
  const plans: PlannedNotification[] = [];
  const seenIds = new Set<number>();

  const pushUnique = (plan: PlannedNotification) => {
    if (seenIds.has(plan.id)) return;
    seenIds.add(plan.id);
    plans.push(plan);
  };

  for (const habit of habits) {
    if (habit.archivedAt !== null) continue;
    if (!habit.reminderEnabled) continue;

    const times = [...new Set(habit.habitTimes.map((t) => t.time.trim()))]
      .filter((t) => parseReminderTime(t) !== null)
      .sort();
    if (times.length === 0) continue;

    const offsetMin = Math.max(0, Math.round(habit.reminderOffsetMin || 0));
    const title = habit.name;
    const activeSnooze = getActiveSnooze(habit.pauses, options.today);

    for (const sourceTime of times) {
      const shifted = computeReminderScheduleTime(sourceTime, offsetMin);
      if (!shifted) continue;
      const body = formatNotificationBody(sourceTime, offsetMin, lang);

      if (activeSnooze && activeSnooze.endDate) {
        const resumeDate = addDays(
          parseLocalDate(activeSnooze.endDate),
          1 + shifted.dayOffset,
        );
        resumeDate.setHours(shifted.hour, shifted.minute, 0, 0);
        if (resumeDate.getTime() > now.getTime()) {
          pushUnique({
            id: stableNotificationId(
              `${habit.id}:resume:${activeSnooze.endDate}:${sourceTime}`,
            ),
            habitId: habit.id,
            sourceTime,
            title,
            body,
            kind: 'once_after_snooze',
            hour: shifted.hour,
            minute: shifted.minute,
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
          const targetDay = shiftWeekday(day, shifted.dayOffset);
          pushUnique({
            id: stableNotificationId(`${habit.id}:time:${sourceTime}:day:${targetDay}`),
            habitId: habit.id,
            sourceTime,
            title,
            body,
            kind: 'weekday',
            weekday: mapToCapacitorWeekday(targetDay),
            hour: shifted.hour,
            minute: shifted.minute,
          });
        }
      } else {
        // daily & times_per_week memakai satu jadwal harian per waktu
        pushUnique({
          id: stableNotificationId(`${habit.id}:time:${sourceTime}:daily`),
          habitId: habit.id,
          sourceTime,
          title,
          body,
          kind: 'daily',
          hour: shifted.hour,
          minute: shifted.minute,
        });
      }
    }
  }

  return plans;
}

export async function ensureNotificationChannel(lang: Lang = 'id'): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const dict = t(lang).notifications;
  try {
    await LocalNotifications.createChannel({
      id: REMINDER_CHANNEL_ID,
      name: dict.channelName,
      description: dict.channelDesc,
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
    lang?: Lang;
  },
): Promise<{ permissionGranted: boolean; scheduledCount: number }> {
  if (!Capacitor.isNativePlatform()) {
    return { permissionGranted: true, scheduledCount: 0 };
  }

  const plans = buildHabitNotificationPlans(habits, {
    notificationsEnabled: options.notificationsEnabled,
    today: options.today,
    lang: options.lang ?? 'id',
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

  await ensureNotificationChannel(options.lang ?? 'id');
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
