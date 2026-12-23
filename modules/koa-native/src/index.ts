import { requireOptionalNativeModule, type EventSubscription } from 'expo-modules-core';

export interface KoaCapabilities {
  canTrackScreenOn: boolean;
  canShowOverlay: boolean;
}

export interface KoaNativeConfig {
  blinkFrequency: 'off' | 'light' | 'balanced' | 'frequent';
  autoEscalateBlink: boolean;
  eyeBreakIntervalMin: number;
  breakResetMinutes: number;
  pauseDuringCalls: boolean;
  quietStart: string;
  quietEnd: string;
  pausedUntilMs: number;
}

export interface KoaNativeSnapshot {
  running: boolean;
  screenInteractive: boolean;
  inCall: boolean;
  quietHours: boolean;
  paused: boolean;
  screenSecondsToday: number;
  continuousSessionSeconds: number;
  nextEyeBreakSeconds: number;
  escalationTier: 'normal' | 'elevated' | 'high';
}

interface KoaNativeModuleShape {
  getCapabilities: () => KoaCapabilities;
  startMonitoring: () => boolean;
  stopMonitoring: () => boolean;
  updateConfig: (options: KoaNativeConfig) => void;
  resetSessionTimers: () => void;
  simulateAddMinutes: (minutes: number) => void;
  getSnapshot: () => KoaNativeSnapshot | null;
  addListener: (
    eventName: 'onTick' | 'onBlinkDue' | 'onEyeBreakDue' | 'onBreakReset',
    listener: (event: Record<string, unknown>) => void
  ) => EventSubscription;
}

export const KoaNative = requireOptionalNativeModule<KoaNativeModuleShape>('KoaNative');
