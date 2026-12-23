export type BlinkFrequency = 'off' | 'light' | 'balanced' | 'frequent';
export type NotificationStyle = 'pill' | 'chime' | 'haptic';
export type WaterUnit = 'ml' | 'oz';

export interface WaterLogItem {
  id: string;
  amountMl: number;
  timestamp: number;
}

export interface DailyRecord {
  dateKey: string;
  waterMl: number;
  completedBreaks: number;
  skippedBreaks: number;
  screenSeconds: number;
}

export interface WeeklyDayPoint {
  dateKey: string;
  label: string;
  screenMinutes: number;
  eyeBreaks: number;
  waterMl: number;
}

export const BLINK_FREQUENCY_OPTIONS: {
  key: BlinkFrequency;
  label: string;
  hint: string;
  warmupMin: number;
  minMs: number;
  maxMs: number;
}[] = [
  { key: 'off', label: 'Off', hint: '20-20-20 breaks only.', warmupMin: 0, minMs: 0, maxMs: 0 },
  {
    key: 'light',
    label: 'Light',
    hint: 'Occasional gentle cue during long sessions.',
    warmupMin: 5,
    minMs: 8 * 60_000,
    maxMs: 12 * 60_000,
  },
  {
    key: 'balanced',
    label: 'Balanced',
    hint: 'Natural rhythm — adjusts automatically over time.',
    warmupMin: 3,
    minMs: 4 * 60_000,
    maxMs: 8 * 60_000,
  },
  {
    key: 'frequent',
    label: 'Frequent',
    hint: 'More attentive cues for heavy reading or scrolling.',
    warmupMin: 2,
    minMs: 2.5 * 60_000,
    maxMs: 4.5 * 60_000,
  },
];

const HARD_MIN_BLINK_COOLDOWN_MS = 90_000;
const ML_PER_OZ = 29.5735;

export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatTimeLabel(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatHeaderDate(date: Date = new Date()): string {
  return date.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
}

export function formatVolume(ml: number, unit: WaterUnit): string {
  if (unit === 'oz') {
    const oz = Math.round(ml / ML_PER_OZ);
    return `${oz.toLocaleString()} oz`;
  }
  return `${Math.round(ml).toLocaleString()} ml`;
}

export function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}

export function formatCountdown(remainingMs: number): string {
  const clamped = Math.max(0, Math.floor(remainingMs / 1000));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function parseMinutesOfDay(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => Number(n) || 0);
  return h * 60 + m;
}

export function formatQuietWindow(start: string, end: string): string {
  const fmt = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map((n) => Number(n) || 0);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  };
  return `${fmt(start)} – ${fmt(end)}`;
}

export function isInQuietHours(date: Date, start: string, end: string): boolean {
  const nowMin = date.getHours() * 60 + date.getMinutes();
  const s = parseMinutesOfDay(start);
  const e = parseMinutesOfDay(end);
  if (s === e) return false;
  // Overnight window (e.g., 22:00 – 07:00)
  return s > e ? nowMin >= s || nowMin < e : nowMin >= s && nowMin < e;
}

/**
 * Returns the next randomized blink delay in ms, scaling down automatically
 * as continuous screen-on time climbs past 20 min and 45 min.
 */
export function getNextBlinkDelayMs(
  frequency: BlinkFrequency,
  continuousMinutes: number,
  autoEscalate: boolean
): number | null {
  if (frequency === 'off') return null;
  const preset = BLINK_FREQUENCY_OPTIONS.find((o) => o.key === frequency);
  if (!preset || preset.maxMs <= 0) return null;

  let multiplier = 1;
  if (autoEscalate) {
    if (continuousMinutes >= 45) multiplier = 0.55;
    else if (continuousMinutes >= 20) multiplier = 0.75;
  }

  const minMs = Math.max(HARD_MIN_BLINK_COOLDOWN_MS, preset.minMs * multiplier);
  const maxMs = Math.max(minMs + 10_000, preset.maxMs * multiplier);
  return Math.round(minMs + Math.random() * (maxMs - minMs));
}

export function getExpectedHydrationProgress(date: Date = new Date()): number {
  const minutes = date.getHours() * 60 + date.getMinutes();
  // Active hydration window assumed 7:00 AM (420) to 10:00 PM (1320)
  const start = 420;
  const end = 1320;
  return Math.max(0, Math.min(1, (minutes - start) / (end - start)));
}

export function computeKoaStatus(params: {
  isPaused: boolean;
  pauseLabel: string | null;
  inQuietHours: boolean;
  waterMl: number;
  waterGoalMl: number;
  continuousMinutes: number;
  completedBreaks: number;
}): { headline: string; subtitle: string; tone: 'good' | 'nudge' | 'rest' } {
  if (params.isPaused) {
    return {
      headline: 'Koa is resting',
      subtitle: `Reminders paused${params.pauseLabel ? ` (${params.pauseLabel})` : ''}.`,
      tone: 'rest',
    };
  }
  if (params.inQuietHours) {
    return {
      headline: 'Quiet hours active',
      subtitle: 'Routine chimes are hushed so you can wind down.',
      tone: 'rest',
    };
  }
  if (params.continuousMinutes >= 20) {
    return {
      headline: 'Time for a blink',
      subtitle: `Screen active for ${Math.floor(params.continuousMinutes)} min — look away soon.`,
      tone: 'nudge',
    };
  }
  const expected = getExpectedHydrationProgress();
  const actual = params.waterGoalMl > 0 ? params.waterMl / params.waterGoalMl : 0;
  if (expected > 0.2 && actual < expected - 0.18 && params.waterMl < params.waterGoalMl) {
    return {
      headline: 'Stay hydrated',
      subtitle: 'A quick sip will put you right back on pace.',
      tone: 'nudge',
    };
  }
  if (params.waterMl === 0 && params.completedBreaks === 0) {
    return {
      headline: 'Ready when you are',
      subtitle: 'Log your first drink or start a 20-20-20 reset.',
      tone: 'good',
    };
  }
  return {
    headline: 'Koa feels great',
    subtitle: 'Eyes rested and hydration is steady.',
    tone: 'good',
  };
}

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function buildWeeklyStats(
  history: Record<string, DailyRecord>,
  today: DailyRecord
): WeeklyDayPoint[] {
  const result: WeeklyDayPoint[] = [];
  const base = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    const key = getTodayKey(d);
    const rec = key === today.dateKey ? today : history[key];
    result.push({
      dateKey: key,
      label: DAY_LETTERS[d.getDay()],
      screenMinutes: rec ? Math.round(rec.screenSeconds / 60) : 0,
      eyeBreaks: rec ? rec.completedBreaks : 0,
      waterMl: rec ? rec.waterMl : 0,
    });
  }
  return result;
}

/**
 * Streak rule: a day counts if the user reached their water goal OR completed >= 4 eye breaks.
 */
export function computeStreaks(
  history: Record<string, DailyRecord>,
  today: DailyRecord,
  waterGoalMl: number
): { currentDays: number; bestDays: number; completionRatePct: number | null } {
  const allMap: Record<string, DailyRecord> = { ...history, [today.dateKey]: today };
  const qualifies = (r?: DailyRecord) =>
    Boolean(r && (r.waterMl >= waterGoalMl || r.completedBreaks >= 4));

  let currentDays = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i++) {
    const key = getTodayKey(cursor);
    const rec = allMap[key];
    if (qualifies(rec)) {
      currentDays += 1;
    } else if (i === 0) {
      // Today hasn't finished yet — keep streak alive if yesterday qualified
    } else {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }

  const keys = Object.keys(allMap).sort();
  let bestDays = 0;
  let running = 0;
  let prevTime: number | null = null;
  let totalCompleted = 0;
  let totalSkipped = 0;

  for (const k of keys) {
    const rec = allMap[k];
    totalCompleted += rec.completedBreaks;
    totalSkipped += rec.skippedBreaks;
    const t = new Date(`${k}T00:00:00`).getTime();
    const consecutive = prevTime !== null && Math.round((t - prevTime) / 86_400_000) === 1;
    if (qualifies(rec)) {
      running = consecutive ? running + 1 : 1;
      if (running > bestDays) bestDays = running;
    } else {
      running = 0;
    }
    prevTime = t;
  }

  const totalAttempts = totalCompleted + totalSkipped;
  const completionRatePct =
    totalAttempts > 0 ? Math.round((totalCompleted / totalAttempts) * 100) : null;

  return { currentDays, bestDays, completionRatePct };
}
