import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

import { isInQuietHours } from '@/services/wellness';

const WATER_CHANNEL_ID = 'koa-water-reminders';
const EYE_CHANNEL_ID = 'koa-eye-reminders';
const WATER_CATEGORY_ID = 'koa-water-actions';
const EYE_CATEGORY_ID = 'koa-eye-actions';

let configured = false;

export async function initNotifications(): Promise<void> {
  if (Platform.OS === 'web' || configured) return;
  configured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  try {
    if (Platform.OS === 'android') {
      const importance =
        typeof AndroidImportance?.DEFAULT === 'number' ? AndroidImportance.DEFAULT : 3;
      await Notifications.setNotificationChannelAsync(WATER_CHANNEL_ID, {
        name: 'Water reminders',
        importance,
        vibrationPattern: [0, 120],
      });
      await Notifications.setNotificationChannelAsync(EYE_CHANNEL_ID, {
        name: 'Eye break reminders',
        importance,
        vibrationPattern: [0, 150, 80, 150],
      });
    }

    await Notifications.setNotificationCategoryAsync(WATER_CATEGORY_ID, [
      {
        identifier: 'ADD_WATER_250',
        buttonTitle: '+250 ml',
        options: { opensAppToForeground: false },
      },
    ]);

    await Notifications.setNotificationCategoryAsync(EYE_CATEGORY_ID, [
      {
        identifier: 'START_BREAK',
        buttonTitle: 'Start 20s break',
        options: { opensAppToForeground: true },
      },
      {
        identifier: 'SNOOZE_BREAK',
        buttonTitle: 'Snooze 5 min',
        options: { opensAppToForeground: false },
      },
    ]);
  } catch {
    // Expo Go on Android limits channel/category APIs; full support activates in the dev build.
  }
}

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

export async function getNotificationPermissionGranted(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    return current.granted;
  } catch {
    return false;
  }
}

/**
 * Cancels any pending water notification and schedules the next one
 * (smart reset whenever the user logs a drink). Skips quiet hours cleanly.
 */
export async function scheduleNextWaterNotification(params: {
  intervalMin: number;
  quietStart: string;
  quietEnd: string;
  pausedUntil: number | null;
}): Promise<number | null> {
  const now = Date.now();
  const baseTarget = now + params.intervalMin * 60_000;
  let targetTime = params.pausedUntil && params.pausedUntil > baseTarget
    ? params.pausedUntil + 60_000
    : baseTarget;

  // Push out of quiet hours if the scheduled time lands inside them.
  const targetDate = new Date(targetTime);
  if (isInQuietHours(targetDate, params.quietStart, params.quietEnd)) {
    const [endH, endM] = params.quietEnd.split(':').map((n) => Number(n) || 0);
    const resume = new Date(targetDate);
    resume.setHours(endH, endM, 0, 0);
    if (resume.getTime() <= targetTime) {
      resume.setDate(resume.getDate() + 1);
    }
    targetTime = resume.getTime() + 5 * 60_000;
  }

  if (Platform.OS === 'web') return targetTime;

  try {
    const granted = await getNotificationPermissionGranted();
    if (!granted) return targetTime;

    // Cancel existing water notifications before scheduling the replacement.
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      if (item.content.data?.kind === 'water') {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }

    const seconds = Math.max(5, Math.round((targetTime - now) / 1000));
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Time for a sip of water',
        body: 'Stay steady — tap +250 ml to log a glass.',
        categoryIdentifier: WATER_CATEGORY_ID,
        data: { kind: 'water' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds,
        channelId: WATER_CHANNEL_ID,
      },
    });
  } catch {
    // Non-fatal in simulators/restricted environments
  }

  return targetTime;
}

export async function cancelAllKoaNotifications(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Ignore
  }
}
