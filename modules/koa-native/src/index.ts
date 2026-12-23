import { requireOptionalNativeModule, type EventSubscription } from 'expo-modules-core';

export interface KoaCapabilities {
  canTrackScreenOn: boolean;
  canShowOverlay: boolean;
}

export type KoaOverlayKind = 'blink' | 'water' | 'morning' | 'rest5s';

export type KoaNativeEventName =
  | 'onTick'
  | 'onBlinkDue'
  | 'onEyeBreakDue'
  | 'onBreakReset'
  | 'onMorningRoutineDue'
  | 'onLateNightRestComplete'
  | 'onLateNightRestBypassed';

export interface KoaNativeConfig {
  blinkFrequency: 'off' | 'light' | 'balanced' | 'frequent';
  autoEscalateBlink: boolean;
  eyeBreakIntervalMin: number;
  breakResetMinutes: number;
  pauseDuringCalls: boolean;
  quietStart: string;
  quietEnd: string;
  pausedUntilMs: number;
  darkMode: boolean;
  lateNightRestEnabled: boolean;
  lateNightStart: string;
  lateNightEnd: string;
  lateNightTriggerMin: number;
  morningEnabled: boolean;
  morningStart: string;
  morningEnd: string;
  morningWashFace: boolean;
  morningBrushTeeth: boolean;
}

export interface KoaNativeSnapshot {
  running: boolean;
  screenInteractive: boolean;
  inCall: boolean;
  quietHours: boolean;
  paused: boolean;
  canDrawOverlays: boolean;
  screenSecondsToday: number;
  continuousSessionSeconds: number;
  nextEyeBreakSeconds: number;
  escalationTier: 'normal' | 'elevated' | 'high';
  lastMorningTriggerDateKey: string;
}

interface KoaNativeModuleShape {
  getCapabilities: () => KoaCapabilities;
  canDrawOverlays: () => boolean;
  requestOverlayPermission: () => boolean;
  previewOverlay: (kind: KoaOverlayKind) => boolean;
  dismissOverlays: () => void;
  startMonitoring: () => boolean;
  stopMonitoring: () => boolean;
  updateConfig: (options: KoaNativeConfig) => void;
  markMorningDone: (dateKey: string) => void;
  resetSessionTimers: () => void;
  simulateAddMinutes: (minutes: number) => void;
  getSnapshot: () => KoaNativeSnapshot | null;
  addListener: (
    eventName: KoaNativeEventName,
    listener: (event: Record<string, unknown>) => void
  ) => EventSubscription;
}

export const KoaNative = requireOptionalNativeModule<KoaNativeModuleShape>('KoaNative');
