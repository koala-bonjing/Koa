import {
  KoaNative,
  type KoaCapabilities,
  type KoaNativeConfig,
  type KoaNativeSnapshot,
} from '../../modules/koa-native/src';

export type { KoaCapabilities, KoaNativeConfig, KoaNativeSnapshot };

const DEFAULT_CAPABILITIES: KoaCapabilities = {
  canTrackScreenOn: false,
  canShowOverlay: false,
};

export function getNativeCapabilities(): KoaCapabilities {
  if (!KoaNative) return DEFAULT_CAPABILITIES;
  try {
    return KoaNative.getCapabilities();
  } catch {
    return DEFAULT_CAPABILITIES;
  }
}

export function isNativeMonitorAvailable(): boolean {
  return getNativeCapabilities().canTrackScreenOn;
}

export function startNativeMonitoring(): boolean {
  if (!KoaNative) return false;
  try {
    return KoaNative.startMonitoring();
  } catch {
    return false;
  }
}

export function stopNativeMonitoring(): boolean {
  if (!KoaNative) return false;
  try {
    return KoaNative.stopMonitoring();
  } catch {
    return false;
  }
}

export function syncNativeConfig(config: KoaNativeConfig): void {
  if (!KoaNative) return;
  try {
    KoaNative.updateConfig(config);
  } catch {
    // Non-fatal
  }
}

export function resetNativeSessionTimers(): void {
  if (!KoaNative) return;
  try {
    KoaNative.resetSessionTimers();
  } catch {
    // Non-fatal
  }
}

export function simulateNativeMinutes(minutes: number): boolean {
  if (!KoaNative) return false;
  try {
    KoaNative.simulateAddMinutes(minutes);
    return true;
  } catch {
    return false;
  }
}

export function getNativeSnapshot(): KoaNativeSnapshot | null {
  if (!KoaNative) return null;
  try {
    return KoaNative.getSnapshot();
  } catch {
    return null;
  }
}

export function subscribeNativeEvents(handlers: {
  onTick?: (payload: {
    screenSecondsToday?: number;
    continuousSessionSeconds?: number;
    escalationTier?: string;
  }) => void;
  onBlinkDue?: (payload: { escalationTier?: string; continuousSessionSeconds?: number }) => void;
  onEyeBreakDue?: (payload: { continuousSessionSeconds?: number }) => void;
  onBreakReset?: (payload: { offSeconds?: number }) => void;
}): () => void {
  if (!KoaNative) return () => {};

  const subs = [
    handlers.onTick
      ? KoaNative.addListener('onTick', (e) => handlers.onTick?.(e as Parameters<NonNullable<typeof handlers.onTick>>[0]))
      : null,
    handlers.onBlinkDue
      ? KoaNative.addListener('onBlinkDue', (e) =>
          handlers.onBlinkDue?.(e as Parameters<NonNullable<typeof handlers.onBlinkDue>>[0])
        )
      : null,
    handlers.onEyeBreakDue
      ? KoaNative.addListener('onEyeBreakDue', (e) =>
          handlers.onEyeBreakDue?.(e as Parameters<NonNullable<typeof handlers.onEyeBreakDue>>[0])
        )
      : null,
    handlers.onBreakReset
      ? KoaNative.addListener('onBreakReset', (e) =>
          handlers.onBreakReset?.(e as Parameters<NonNullable<typeof handlers.onBreakReset>>[0])
        )
      : null,
  ].filter(Boolean);

  return () => {
    for (const sub of subs) {
      sub?.remove();
    }
  };
}
