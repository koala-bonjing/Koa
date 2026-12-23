import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import { scheduleNextWaterNotification } from '@/services/notifications';
import {
  getNextBlinkDelayMs,
  getTodayKey,
  isInQuietHours,
  type BlinkFrequency,
  type DailyRecord,
  type NotificationStyle,
  type WaterLogItem,
  type WaterUnit,
} from '@/services/wellness';

// Throttle disk writes so the 1s active-session ticker never hammers AsyncStorage.
const PERSIST_INTERVAL_MS = 10_000;
let pendingKey: string | null = null;
let pendingValue: string | null = null;
let persistTimer: ReturnType<typeof setTimeout> | null = null;

export function flushKoaStorage(): void {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  if (pendingKey !== null && pendingValue !== null) {
    const k = pendingKey;
    const v = pendingValue;
    pendingKey = null;
    pendingValue = null;
    AsyncStorage.setItem(k, v).catch(() => {});
  }
}

const throttledStorage: StateStorage = {
  getItem: (name) => AsyncStorage.getItem(name),
  setItem: (name, value) => {
    pendingKey = name;
    pendingValue = value;
    if (!persistTimer) {
      persistTimer = setTimeout(() => {
        flushKoaStorage();
      }, PERSIST_INTERVAL_MS);
    }
  },
  removeItem: (name) => {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    pendingKey = null;
    pendingValue = null;
    return AsyncStorage.removeItem(name);
  },
};

export interface KoaState {
  // Preferences
  blinkFrequency: BlinkFrequency;
  autoEscalateBlink: boolean;
  eyeBreakIntervalMin: number;
  waterReminderIntervalMin: number;
  waterGoalMl: number;
  waterUnit: WaterUnit;
  quickAddMl: [number, number, number];
  quietHoursStart: string;
  quietHoursEnd: string;
  lateNightRestEnabled: boolean;
  lateNightStart: string;
  lateNightEnd: string;
  lateNightTriggerMin: number;
  morningRoutineEnabled: boolean;
  morningStart: string;
  morningEnd: string;
  morningWashFace: boolean;
  morningBrushTeeth: boolean;
  pauseDuringCalls: boolean;
  notificationStyle: NotificationStyle;
  hasSeenOnboarding: boolean;

  // Real daily tracking (no mock data!)
  todayKey: string;
  waterLogs: WaterLogItem[];
  completedBreaksToday: number;
  skippedBreaksToday: number;
  screenSecondsToday: number;
  continuousSessionSeconds: number;
  morningWashDoneToday: boolean;
  morningBrushDoneToday: boolean;
  morningPromptedToday: boolean;
  nextEyeBreakAt: number;
  nextWaterReminderAt: number;
  nextBlinkAt: number | null;
  pausedUntil: number | null;
  pauseLabel: string | null;
  history: Record<string, DailyRecord>;

  // Transient UI state (not persisted)
  activePill: 'blink' | 'water' | null;
  hydrated: boolean;

  // Actions
  setHydrated: (v: boolean) => void;
  ensureTodayRollover: () => void;
  addWater: (amountMl: number) => void;
  removeWater: (id: string) => WaterLogItem | null;
  restoreWater: (item: WaterLogItem) => void;
  recordEyeBreakCompleted: () => void;
  recordEyeBreakSkipped: () => void;
  snoozeEyeBreak: (minutes?: number) => void;
  toggleMorningTask: (task: 'wash' | 'brush') => void;
  markMorningPrompted: () => void;
  setPause: (minutes: number | null, label: string | null) => void;
  tickSecond: () => void;
  triggerPill: (kind: 'blink' | 'water') => void;
  dismissPill: () => void;
  updateSettings: (
    patch: Partial<
      Pick<
        KoaState,
        | 'blinkFrequency'
        | 'autoEscalateBlink'
        | 'eyeBreakIntervalMin'
        | 'waterReminderIntervalMin'
        | 'waterGoalMl'
        | 'waterUnit'
        | 'quickAddMl'
        | 'quietHoursStart'
        | 'quietHoursEnd'
        | 'lateNightRestEnabled'
        | 'lateNightStart'
        | 'lateNightEnd'
        | 'lateNightTriggerMin'
        | 'morningRoutineEnabled'
        | 'morningStart'
        | 'morningEnd'
        | 'morningWashFace'
        | 'morningBrushTeeth'
        | 'pauseDuringCalls'
        | 'notificationStyle'
        | 'hasSeenOnboarding'
      >
    >
  ) => void;
  resetAllData: () => void;
}

const nowMs = () => Date.now();

const createFreshDailyState = () => ({
  todayKey: getTodayKey(),
  waterLogs: [] as WaterLogItem[],
  completedBreaksToday: 0,
  skippedBreaksToday: 0,
  screenSecondsToday: 0,
  continuousSessionSeconds: 0,
  morningWashDoneToday: false,
  morningBrushDoneToday: false,
  morningPromptedToday: false,
  nextEyeBreakAt: nowMs() + 20 * 60_000,
  nextWaterReminderAt: nowMs() + 45 * 60_000,
  nextBlinkAt: null as number | null,
  pausedUntil: null as number | null,
  pauseLabel: null as string | null,
});

export const useKoaStore = create<KoaState>()(
  persist(
    (set, get) => ({
      // Default preferences
      blinkFrequency: 'balanced',
      autoEscalateBlink: true,
      eyeBreakIntervalMin: 20,
      waterReminderIntervalMin: 45,
      waterGoalMl: 2000,
      waterUnit: 'ml',
      quickAddMl: [150, 250, 500],
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
      lateNightRestEnabled: false,
      lateNightStart: '01:00',
      lateNightEnd: '04:00',
      lateNightTriggerMin: 30,
      morningRoutineEnabled: true,
      morningStart: '05:00',
      morningEnd: '11:00',
      morningWashFace: true,
      morningBrushTeeth: true,
      pauseDuringCalls: true,
      notificationStyle: 'pill',
      hasSeenOnboarding: false,

      ...createFreshDailyState(),
      history: {},

      activePill: null,
      hydrated: false,

      setHydrated: (hydrated) => set({ hydrated }),

      ensureTodayRollover: () => {
        const s = get();
        const currentKey = getTodayKey();
        if (s.todayKey === currentKey) return;

        // Archive previous day into real history
        const prevWaterMl = s.waterLogs.reduce((sum, item) => sum + item.amountMl, 0);
        const archived: DailyRecord = {
          dateKey: s.todayKey,
          waterMl: prevWaterMl,
          completedBreaks: s.completedBreaksToday,
          skippedBreaks: s.skippedBreaksToday,
          screenSeconds: s.screenSecondsToday,
        };

        const hasActivity =
          archived.waterMl > 0 ||
          archived.completedBreaks > 0 ||
          archived.skippedBreaks > 0 ||
          archived.screenSeconds > 0;

        set({
          todayKey: currentKey,
          history: hasActivity ? { ...s.history, [archived.dateKey]: archived } : s.history,
          waterLogs: [],
          completedBreaksToday: 0,
          skippedBreaksToday: 0,
          screenSecondsToday: 0,
          continuousSessionSeconds: 0,
          morningWashDoneToday: false,
          morningBrushDoneToday: false,
          morningPromptedToday: false,
          nextEyeBreakAt: nowMs() + s.eyeBreakIntervalMin * 60_000,
          nextWaterReminderAt: nowMs() + s.waterReminderIntervalMin * 60_000,
          nextBlinkAt: null,
        });
      },

      addWater: (amountMl) => {
        get().ensureTodayRollover();
        const s = get();
        const entry: WaterLogItem = {
          id: `${nowMs()}-${Math.random().toString(36).slice(2, 6)}`,
          amountMl,
          timestamp: nowMs(),
        };
        const nextWaterAt = nowMs() + s.waterReminderIntervalMin * 60_000;

        set({
          waterLogs: [entry, ...s.waterLogs],
          nextWaterReminderAt: nextWaterAt,
        });

        // Smart reminder reset: push the next scheduled notification forward.
        scheduleNextWaterNotification({
          intervalMin: s.waterReminderIntervalMin,
          quietStart: s.quietHoursStart,
          quietEnd: s.quietHoursEnd,
          pausedUntil: s.pausedUntil,
        }).then((scheduledAt) => {
          if (scheduledAt) {
            set({ nextWaterReminderAt: scheduledAt });
          }
        });
      },

      removeWater: (id) => {
        const s = get();
        const found = s.waterLogs.find((x) => x.id === id) ?? null;
        if (!found) return null;
        set({ waterLogs: s.waterLogs.filter((x) => x.id !== id) });
        return found;
      },

      restoreWater: (item) => {
        const s = get();
        const merged = [item, ...s.waterLogs].sort((a, b) => b.timestamp - a.timestamp);
        set({ waterLogs: merged });
      },

      recordEyeBreakCompleted: () => {
        get().ensureTodayRollover();
        const s = get();
        const nextDelay = getNextBlinkDelayMs(s.blinkFrequency, 0, s.autoEscalateBlink);
        set({
          completedBreaksToday: s.completedBreaksToday + 1,
          continuousSessionSeconds: 0,
          nextEyeBreakAt: nowMs() + s.eyeBreakIntervalMin * 60_000,
          nextBlinkAt: nextDelay ? nowMs() + nextDelay : null,
        });
      },

      recordEyeBreakSkipped: () => {
        get().ensureTodayRollover();
        const s = get();
        set({
          skippedBreaksToday: s.skippedBreaksToday + 1,
          nextEyeBreakAt: nowMs() + s.eyeBreakIntervalMin * 60_000,
        });
      },

      snoozeEyeBreak: (minutes = 5) => {
        set({ nextEyeBreakAt: nowMs() + minutes * 60_000 });
      },

      toggleMorningTask: (task) => {
        const s = get();
        if (task === 'wash') {
          set({ morningWashDoneToday: !s.morningWashDoneToday });
        } else {
          set({ morningBrushDoneToday: !s.morningBrushDoneToday });
        }
      },

      markMorningPrompted: () => set({ morningPromptedToday: true }),

      setPause: (minutes, label) => {
        const s = get();
        const pausedUntil = minutes === null ? null : nowMs() + minutes * 60_000;
        set({
          pausedUntil,
          pauseLabel: minutes === null ? null : label,
          nextEyeBreakAt:
            minutes === null ? nowMs() + s.eyeBreakIntervalMin * 60_000 : s.nextEyeBreakAt,
        });

        scheduleNextWaterNotification({
          intervalMin: s.waterReminderIntervalMin,
          quietStart: s.quietHoursStart,
          quietEnd: s.quietHoursEnd,
          pausedUntil,
        });
      },

      tickSecond: () => {
        get().ensureTodayRollover();
        const s = get();
        const now = nowMs();

        // Auto-clear expired pause
        let pausedUntil = s.pausedUntil;
        let pauseLabel = s.pauseLabel;
        if (pausedUntil && now >= pausedUntil) {
          pausedUntil = null;
          pauseLabel = null;
        }

        const isPaused = Boolean(pausedUntil && now < pausedUntil);
        const quiet = isInQuietHours(new Date(now), s.quietHoursStart, s.quietHoursEnd);

        const screenSecondsToday = s.screenSecondsToday + 1;
        const continuousSessionSeconds = isPaused
          ? s.continuousSessionSeconds
          : s.continuousSessionSeconds + 1;

        let nextBlinkAt = s.nextBlinkAt;
        let activePill = s.activePill;
        let nextWaterReminderAt = s.nextWaterReminderAt;

        if (!isPaused && !quiet && s.notificationStyle === 'pill') {
          const contMin = continuousSessionSeconds / 60;
          const timeUntilBreakMs = s.nextEyeBreakAt - now;

          // Randomized auto-escalating blink pill (skip if 20-20-20 break is within 60s)
          if (s.blinkFrequency !== 'off') {
            if (!nextBlinkAt) {
              const delay = getNextBlinkDelayMs(s.blinkFrequency, contMin, s.autoEscalateBlink);
              nextBlinkAt = delay ? now + delay : null;
            } else if (now >= nextBlinkAt) {
              if (timeUntilBreakMs > 60_000 && !activePill) {
                activePill = 'blink';
              }
              const delay = getNextBlinkDelayMs(s.blinkFrequency, contMin, s.autoEscalateBlink);
              nextBlinkAt = delay ? now + delay : null;
            }
          }

          // In-app water pill when countdown arrives
          if (now >= nextWaterReminderAt && !activePill) {
            activePill = 'water';
            nextWaterReminderAt = now + s.waterReminderIntervalMin * 60_000;
          }
        }

        set({
          pausedUntil,
          pauseLabel,
          screenSecondsToday,
          continuousSessionSeconds,
          nextBlinkAt,
          nextWaterReminderAt,
          activePill,
        });
      },

      triggerPill: (kind) => set({ activePill: kind }),
      dismissPill: () => set({ activePill: null }),

      updateSettings: (patch) => {
        const s = get();
        const merged = { ...s, ...patch };
        const extra: Partial<KoaState> = {};

        if (patch.eyeBreakIntervalMin !== undefined) {
          extra.nextEyeBreakAt = nowMs() + patch.eyeBreakIntervalMin * 60_000;
        }
        if (patch.blinkFrequency !== undefined) {
          const delay = getNextBlinkDelayMs(
            patch.blinkFrequency,
            s.continuousSessionSeconds / 60,
            merged.autoEscalateBlink
          );
          extra.nextBlinkAt = delay ? nowMs() + delay : null;
        }
        if (
          patch.waterReminderIntervalMin !== undefined ||
          patch.quietHoursStart !== undefined ||
          patch.quietHoursEnd !== undefined
        ) {
          extra.nextWaterReminderAt = nowMs() + merged.waterReminderIntervalMin * 60_000;
          scheduleNextWaterNotification({
            intervalMin: merged.waterReminderIntervalMin,
            quietStart: merged.quietHoursStart,
            quietEnd: merged.quietHoursEnd,
            pausedUntil: s.pausedUntil,
          });
        }

        set({ ...patch, ...extra });
      },

      resetAllData: () => {
        set({
          ...createFreshDailyState(),
          history: {},
          activePill: null,
        });
      },
    }),
    {
      name: 'koa-wellness-store-v1',
      storage: createJSONStorage(() => throttledStorage),
      partialize: (state) => ({
        blinkFrequency: state.blinkFrequency,
        autoEscalateBlink: state.autoEscalateBlink,
        eyeBreakIntervalMin: state.eyeBreakIntervalMin,
        waterReminderIntervalMin: state.waterReminderIntervalMin,
        waterGoalMl: state.waterGoalMl,
        waterUnit: state.waterUnit,
        quickAddMl: state.quickAddMl,
        quietHoursStart: state.quietHoursStart,
        quietHoursEnd: state.quietHoursEnd,
        lateNightRestEnabled: state.lateNightRestEnabled,
        lateNightStart: state.lateNightStart,
        lateNightEnd: state.lateNightEnd,
        lateNightTriggerMin: state.lateNightTriggerMin,
        morningRoutineEnabled: state.morningRoutineEnabled,
        morningStart: state.morningStart,
        morningEnd: state.morningEnd,
        morningWashFace: state.morningWashFace,
        morningBrushTeeth: state.morningBrushTeeth,
        pauseDuringCalls: state.pauseDuringCalls,
        notificationStyle: state.notificationStyle,
        hasSeenOnboarding: state.hasSeenOnboarding,
        todayKey: state.todayKey,
        waterLogs: state.waterLogs,
        completedBreaksToday: state.completedBreaksToday,
        skippedBreaksToday: state.skippedBreaksToday,
        screenSecondsToday: state.screenSecondsToday,
        continuousSessionSeconds: state.continuousSessionSeconds,
        morningWashDoneToday: state.morningWashDoneToday,
        morningBrushDoneToday: state.morningBrushDoneToday,
        morningPromptedToday: state.morningPromptedToday,
        nextEyeBreakAt: state.nextEyeBreakAt,
        nextWaterReminderAt: state.nextWaterReminderAt,
        nextBlinkAt: state.nextBlinkAt,
        pausedUntil: state.pausedUntil,
        pauseLabel: state.pauseLabel,
        history: state.history,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
        state?.ensureTodayRollover();
      },
    }
  )
);
