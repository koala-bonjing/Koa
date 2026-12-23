import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { GlassCard } from '@/components/GlassCard';
import { PressableScale } from '@/components/PressableScale';
import { ScreenBackdrop, ScreenHeader } from '@/components/ScreenBackdrop';
import { SegmentedControl } from '@/components/SegmentedControl';
import {
  getNativeSnapshot,
  isNativeMonitorAvailable,
  previewNativeOverlay,
  simulateNativeMinutes,
  startNativeMonitoring,
  stopNativeMonitoring,
} from '@/services/nativeEngine';
import { ensureNotificationPermission } from '@/services/notifications';
import {
  BLINK_FREQUENCY_OPTIONS,
  formatQuietWindow,
  formatVolume,
  type NotificationStyle,
} from '@/services/wellness';
import { useKoaStore } from '@/store/useKoaStore';
import { useKoaTheme } from '@/theme/ThemeContext';
import { FontFamily, Motion, Radii, Spacing, Typography } from '@/theme/tokens';

const EYE_INTERVALS = [15, 20, 30];
const WATER_INTERVALS = [30, 45, 60];
const WATER_GOALS = [1500, 2000, 2500, 3000];

export default function SettingsScreen() {
  const { colors } = useKoaTheme();
  const blinkFrequency = useKoaStore((s) => s.blinkFrequency);
  const autoEscalateBlink = useKoaStore((s) => s.autoEscalateBlink);
  const eyeBreakIntervalMin = useKoaStore((s) => s.eyeBreakIntervalMin);
  const waterReminderIntervalMin = useKoaStore((s) => s.waterReminderIntervalMin);
  const waterGoalMl = useKoaStore((s) => s.waterGoalMl);
  const waterUnit = useKoaStore((s) => s.waterUnit);
  const quietHoursStart = useKoaStore((s) => s.quietHoursStart);
  const quietHoursEnd = useKoaStore((s) => s.quietHoursEnd);
  const lateNightRestEnabled = useKoaStore((s) => s.lateNightRestEnabled);
  const morningRoutineEnabled = useKoaStore((s) => s.morningRoutineEnabled);
  const morningStart = useKoaStore((s) => s.morningStart);
  const morningEnd = useKoaStore((s) => s.morningEnd);
  const morningWashFace = useKoaStore((s) => s.morningWashFace);
  const morningBrushTeeth = useKoaStore((s) => s.morningBrushTeeth);
  const pauseDuringCalls = useKoaStore((s) => s.pauseDuringCalls);
  const notificationStyle = useKoaStore((s) => s.notificationStyle);
  const updateSettings = useKoaStore((s) => s.updateSettings);
  const triggerPill = useKoaStore((s) => s.triggerPill);
  const resetAllData = useKoaStore((s) => s.resetAllData);

  const [testUnlocked, setTestUnlocked] = useState(false);
  const [versionTaps, setVersionTaps] = useState(0);
  const nativeAvailable = isNativeMonitorAvailable();
  const [monitorRunning, setMonitorRunning] = useState(
    () => getNativeSnapshot()?.running ?? false
  );

  const handleToggleMonitor = async (enabled: boolean) => {
    if (!nativeAvailable) {
      Alert.alert(
        'Requires Development Build',
        'System-wide screen-on tracking uses Koa’s Kotlin foreground service. Build the dev APK with `npx expo run:android` (Expo Go cannot run background Kotlin services).'
      );
      return;
    }
    if (enabled) {
      await ensureNotificationPermission();
      const ok = startNativeMonitoring();
      setMonitorRunning(ok);
    } else {
      stopNativeMonitoring();
      setMonitorRunning(false);
    }
  };

  const handleInspectSnapshot = () => {
    const snap = getNativeSnapshot();
    if (!snap) {
      Alert.alert('Native snapshot', 'Not available in Expo Go — run the Android dev build APK.');
      return;
    }
    Alert.alert(
      'Kotlin Service Snapshot',
      `Running: ${snap.running}\nInteractive: ${snap.screenInteractive}\nIn call: ${snap.inCall}\nQuiet hours: ${snap.quietHours}\nToday: ${snap.screenSecondsToday}s\nContinuous: ${snap.continuousSessionSeconds}s\nEscalation: ${snap.escalationTier}\nNext break in: ${snap.nextEyeBreakSeconds}s`
    );
  };

  const activeBlinkOption = BLINK_FREQUENCY_OPTIONS.find((o) => o.key === blinkFrequency);

  const cycle = <T,>(arr: T[], current: T): T =>
    arr[(arr.indexOf(current) + 1) % arr.length];

  const handleVersionTap = () => {
    const next = versionTaps + 1;
    if (next >= 5) {
      setVersionTaps(0);
      setTestUnlocked(true);
    } else {
      setVersionTaps(next);
    }
  };

  const handleResetData = () => {
    Alert.alert(
      'Reset all Koa data?',
      'This clears today’s logs, eye breaks, active time, and streak history stored on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: resetAllData },
      ]
    );
  };

  return (
    <ScreenBackdrop>
      <ScreenHeader eyebrow="Preferences" title="Settings" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Blink cues */}
        <Animated.View entering={FadeInDown.duration(Motion.surfaceEnterMs)}>
          <GlassCard variant="hero">
            <View style={styles.sectionHeader}>
              <View style={[styles.headerBadge, { backgroundColor: colors.surfaceHigh }]}>
                <Ionicons name="eye-outline" size={16} color={colors.primary} />
              </View>
              <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>Blink cues</Text>
            </View>
            <Text style={[styles.helper, { color: colors.onSurfaceVariant }]}>
              Appears randomly during longer screen sessions — never on a rigid timer.
            </Text>

            <SegmentedControl
              options={BLINK_FREQUENCY_OPTIONS.map(({ key, label }) => ({ key, label }))}
              value={blinkFrequency}
              onChange={(val) => updateSettings({ blinkFrequency: val })}
            />

            {activeBlinkOption ? (
              <Text style={[styles.caption, { color: colors.onSurfaceVariant }]}>
                {activeBlinkOption.hint}
              </Text>
            ) : null}

            <View style={[styles.divider, { backgroundColor: colors.glassSubtleBorder }]} />

            <View style={styles.settingRow}>
              <View style={styles.flex}>
                <Text style={[styles.rowTitle, { color: colors.onSurface }]}>
                  Auto-adjust for long sessions
                </Text>
                <Text style={[styles.rowSub, { color: colors.onSurfaceVariant }]}>
                  Gently increases frequency after 20 & 45 min
                </Text>
              </View>
              <Switch
                value={autoEscalateBlink}
                onValueChange={(v) => updateSettings({ autoEscalateBlink: v })}
                trackColor={{ false: colors.track, true: colors.primary }}
              />
            </View>
          </GlassCard>
        </Animated.View>

        {/* Live Stitch Reminder Previews */}
        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs)}
        >
          <Text style={[styles.groupTitle, { color: colors.onSurfaceVariant }]}>
            Try reminder pills
          </Text>
          <View style={styles.previewRow}>
            <PressableScale
              haptic="selection"
              onPress={() => triggerPill('blink')}
              style={styles.flex}
            >
              <GlassCard contentStyle={styles.previewTile}>
                <Ionicons name="eye-outline" size={20} color={colors.primary} />
                <Text style={[styles.rowTitle, { color: colors.onSurface }]}>Blink pill</Text>
              </GlassCard>
            </PressableScale>
            <PressableScale
              haptic="selection"
              onPress={() => triggerPill('water')}
              style={styles.flex}
            >
              <GlassCard contentStyle={styles.previewTile}>
                <Ionicons name="water-outline" size={20} color={colors.primary} />
                <Text style={[styles.rowTitle, { color: colors.onSurface }]}>Water pill</Text>
              </GlassCard>
            </PressableScale>
          </View>
        </Animated.View>

        {/* Schedules (tappable to cycle!) */}
        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs * 2)}
        >
          <Text style={[styles.groupTitle, { color: colors.onSurfaceVariant }]}>
            Schedules (tap to change)
          </Text>
          <GlassCard>
            <PressableScale
              haptic="selection"
              onPress={() =>
                updateSettings({ eyeBreakIntervalMin: cycle(EYE_INTERVALS, eyeBreakIntervalMin) })
              }
              style={styles.settingRow}
            >
              <View style={styles.rowLeft}>
                <Ionicons name="eye-outline" size={18} color={colors.primary} />
                <Text style={[styles.rowTitle, { color: colors.onSurface }]}>Eye break</Text>
              </View>
              <Text style={[styles.rowValue, Typography.tabular, { color: colors.primary }]}>
                Every {eyeBreakIntervalMin} min
              </Text>
            </PressableScale>

            <View style={[styles.divider, { backgroundColor: colors.glassSubtleBorder }]} />

            <PressableScale
              haptic="selection"
              onPress={async () => {
                await ensureNotificationPermission();
                updateSettings({
                  waterReminderIntervalMin: cycle(WATER_INTERVALS, waterReminderIntervalMin),
                });
              }}
              style={styles.settingRow}
            >
              <View style={styles.rowLeft}>
                <Ionicons name="water-outline" size={18} color={colors.primary} />
                <Text style={[styles.rowTitle, { color: colors.onSurface }]}>Water reminder</Text>
              </View>
              <Text style={[styles.rowValue, Typography.tabular, { color: colors.primary }]}>
                Every {waterReminderIntervalMin} min
              </Text>
            </PressableScale>

            <View style={[styles.divider, { backgroundColor: colors.glassSubtleBorder }]} />

            <PressableScale
              haptic="selection"
              onPress={() => updateSettings({ waterGoalMl: cycle(WATER_GOALS, waterGoalMl) })}
              style={styles.settingRow}
            >
              <View style={styles.rowLeft}>
                <Ionicons name="flag-outline" size={18} color={colors.tertiary} />
                <Text style={[styles.rowTitle, { color: colors.onSurface }]}>Daily water goal</Text>
              </View>
              <Text style={[styles.rowValue, Typography.tabular, { color: colors.primary }]}>
                {formatVolume(waterGoalMl, waterUnit)}
              </Text>
            </PressableScale>

            <View style={[styles.divider, { backgroundColor: colors.glassSubtleBorder }]} />

            <PressableScale
              haptic="selection"
              onPress={() => updateSettings({ waterUnit: waterUnit === 'ml' ? 'oz' : 'ml' })}
              style={styles.settingRow}
            >
              <View style={styles.rowLeft}>
                <Ionicons name="swap-horizontal-outline" size={18} color={colors.primary} />
                <Text style={[styles.rowTitle, { color: colors.onSurface }]}>Volume unit</Text>
              </View>
              <Text style={[styles.rowValue, { color: colors.primary }]}>
                {waterUnit === 'ml' ? 'Milliliters (ml)' : 'Ounces (oz)'}
              </Text>
            </PressableScale>

            <View style={[styles.divider, { backgroundColor: colors.glassSubtleBorder }]} />

            <View style={styles.settingRow}>
              <View style={styles.rowLeft}>
                <Ionicons name="moon-outline" size={18} color={colors.secondary} />
                <Text style={[styles.rowTitle, { color: colors.onSurface }]}>Quiet hours</Text>
              </View>
              <Text
                style={[styles.rowValue, Typography.tabular, { color: colors.onSurfaceVariant }]}
              >
                {formatQuietWindow(quietHoursStart, quietHoursEnd)}
              </Text>
            </View>
          </GlassCard>
        </Animated.View>

        {/* Morning Routine (First unlock after waking up) */}
        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs * 3)}
        >
          <Text style={[styles.groupTitle, { color: colors.onSurfaceVariant }]}>
            Morning routine
          </Text>
          <GlassCard>
            <View style={styles.settingRow}>
              <View style={styles.flex}>
                <Text style={[styles.rowTitle, { color: colors.onSurface }]}>
                  Remind on first unlock
                </Text>
                <Text style={[styles.rowSub, { color: colors.onSurfaceVariant }]}>
                  {formatQuietWindow(morningStart, morningEnd)} · once per morning after sleep
                </Text>
              </View>
              <Switch
                value={morningRoutineEnabled}
                onValueChange={(val) => updateSettings({ morningRoutineEnabled: val })}
                trackColor={{ false: colors.track, true: colors.tertiary }}
              />
            </View>
            {morningRoutineEnabled ? (
              <>
                <View style={[styles.divider, { backgroundColor: colors.glassSubtleBorder }]} />
                <View style={styles.settingRow}>
                  <Text style={[styles.rowTitle, { color: colors.onSurface }]}>Wash face</Text>
                  <Switch
                    value={morningWashFace}
                    onValueChange={(val) => updateSettings({ morningWashFace: val })}
                    trackColor={{ false: colors.track, true: colors.primary }}
                  />
                </View>
                <View style={[styles.divider, { backgroundColor: colors.glassSubtleBorder }]} />
                <View style={styles.settingRow}>
                  <Text style={[styles.rowTitle, { color: colors.onSurface }]}>Brush teeth</Text>
                  <Switch
                    value={morningBrushTeeth}
                    onValueChange={(val) => updateSettings({ morningBrushTeeth: val })}
                    trackColor={{ false: colors.track, true: colors.primary }}
                  />
                </View>
              </>
            ) : null}
          </GlassCard>
        </Animated.View>

        {/* Late-Night Rest Overlay */}
        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs * 3)}
        >
          <Text style={[styles.groupTitle, { color: colors.onSurfaceVariant }]}>
            Late-night rest
          </Text>
          <GlassCard>
            <View style={styles.settingRow}>
              <View style={styles.flex}>
                <Text style={[styles.rowTitle, { color: colors.onSurface }]}>
                  1–4 AM 30s rest overlay
                </Text>
                <Text style={[styles.rowSub, { color: colors.onSurfaceVariant }]}>
                  Opt-in after 30 min continuous use. Hold 3s anywhere to exit.
                </Text>
              </View>
              <Switch
                value={lateNightRestEnabled}
                onValueChange={(val) => {
                  updateSettings({ lateNightRestEnabled: val });
                  if (val) router.push('/overlay-permission');
                }}
                trackColor={{ false: colors.track, true: colors.secondary }}
              />
            </View>
            <View style={[styles.divider, { backgroundColor: colors.glassSubtleBorder }]} />
            <PressableScale
              haptic="selection"
              onPress={() => router.push('/overlay-permission')}
              style={styles.settingRow}
            >
              <View style={styles.flex}>
                <Text style={[styles.rowTitle, { color: colors.onSurface }]}>
                  Overlay permission & previews
                </Text>
                <Text style={[styles.rowSub, { color: colors.onSurfaceVariant }]}>
                  Phase 4 enables system-wide floating pills over other apps
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.onSurfaceVariant} />
            </PressableScale>
          </GlassCard>
        </Animated.View>

        {/* Background screen-on tracking (Phase 3 Kotlin Foreground Service) */}
        <GlassCard>
          <View style={styles.settingRow}>
            <View style={styles.flex}>
              <Text style={[styles.rowTitle, { color: colors.onSurface }]}>
                Background screen-on tracking
              </Text>
              <Text style={[styles.rowSub, { color: colors.onSurfaceVariant }]}>
                {nativeAvailable
                  ? 'Android Kotlin service · counts only unlocked screen-on time'
                  : 'Expo Go preview · install the Android dev build to enable'}
              </Text>
            </View>
            <Switch
              value={monitorRunning}
              onValueChange={handleToggleMonitor}
              trackColor={{ false: colors.track, true: colors.tertiary }}
            />
          </View>
        </GlassCard>

        {/* Auto-pause */}
        <GlassCard>
          <View style={styles.settingRow}>
            <View style={styles.flex}>
              <Text style={[styles.rowTitle, { color: colors.onSurface }]}>
                Auto-pause during calls
              </Text>
              <Text style={[styles.rowSub, { color: colors.onSurfaceVariant }]}>
                Uses audio state only — active in Phase 3 Android build
              </Text>
            </View>
            <Switch
              value={pauseDuringCalls}
              onValueChange={(v) => updateSettings({ pauseDuringCalls: v })}
              trackColor={{ false: colors.track, true: colors.tertiary }}
            />
          </View>
        </GlassCard>

        {/* Reminder style */}
        <GlassCard>
          {(
            [
              { key: 'pill', label: 'Floating glass pill', icon: 'layers-outline' as const },
              {
                key: 'chime',
                label: 'Gentle chime & banner',
                icon: 'notifications-outline' as const,
              },
              {
                key: 'haptic',
                label: 'Subtle haptic only',
                icon: 'phone-portrait-outline' as const,
              },
            ] as { key: NotificationStyle; label: string; icon: React.ComponentProps<typeof Ionicons>['name'] }[]
          ).map((item, idx) => {
            const active = notificationStyle === item.key;
            return (
              <React.Fragment key={item.key}>
                {idx > 0 ? (
                  <View style={[styles.divider, { backgroundColor: colors.glassSubtleBorder }]} />
                ) : null}
                <PressableScale
                  haptic="selection"
                  onPress={() => updateSettings({ notificationStyle: item.key })}
                  style={styles.settingRow}
                >
                  <View style={styles.rowLeft}>
                    <Ionicons
                      name={item.icon}
                      size={18}
                      color={active ? colors.primary : colors.onSurfaceVariant}
                    />
                    <Text style={[styles.rowTitle, { color: colors.onSurface }]}>{item.label}</Text>
                  </View>
                  <Ionicons
                    name={active ? 'checkmark-circle' : 'ellipse-outline'}
                    size={21}
                    color={active ? colors.primary : colors.outlineVariant}
                  />
                </PressableScale>
              </React.Fragment>
            );
          })}
        </GlassCard>

        {/* Onboarding & data management */}
        <GlassCard>
          <PressableScale
            haptic="selection"
            onPress={() => router.push('/onboarding')}
            style={styles.settingRow}
          >
            <Text style={[styles.rowTitle, { color: colors.onSurface }]}>
              View welcome & permissions
            </Text>
            <Ionicons name="chevron-forward" size={18} color={colors.onSurfaceVariant} />
          </PressableScale>
          <View style={[styles.divider, { backgroundColor: colors.glassSubtleBorder }]} />
          <PressableScale
            haptic="selection"
            onPress={handleResetData}
            style={styles.settingRow}
          >
            <Text style={[styles.rowTitle, { color: colors.error }]}>Reset all local data</Text>
            <Ionicons name="trash-outline" size={18} color={colors.error} />
          </PressableScale>
        </GlassCard>

        {testUnlocked ? (
          <GlassCard>
            <Text style={[styles.groupTitle, { color: colors.tertiary, marginLeft: 0 }]}>
              Developer test mode
            </Text>
            <View style={styles.previewRow}>
              <PressableScale
                haptic="selection"
                onPress={() => triggerPill('blink')}
                style={[styles.testBtn, { backgroundColor: colors.surfaceHigh }]}
              >
                <Text style={[styles.rowValue, { color: colors.primary }]}>Fire blink pill</Text>
              </PressableScale>
              <PressableScale
                haptic="selection"
                onPress={() => triggerPill('water')}
                style={[styles.testBtn, { backgroundColor: colors.surfaceHigh }]}
              >
                <Text style={[styles.rowValue, { color: colors.primary }]}>Fire water pill</Text>
              </PressableScale>
            </View>
            <View style={[styles.previewRow, { marginTop: Spacing.sm }]}>
              <PressableScale
                haptic="selection"
                onPress={() => {
                  const ok = simulateNativeMinutes(20);
                  if (!ok) Alert.alert('Dev build only', 'Simulated +20m runs inside the Kotlin service.');
                }}
                style={[styles.testBtn, { backgroundColor: colors.surfaceLow }]}
              >
                <Text style={[styles.rowValue, { color: colors.onSurface }]}>Sim +20m</Text>
              </PressableScale>
              <PressableScale
                haptic="selection"
                onPress={() => {
                  const ok = simulateNativeMinutes(45);
                  if (!ok) Alert.alert('Dev build only', 'Simulated +45m runs inside the Kotlin service.');
                }}
                style={[styles.testBtn, { backgroundColor: colors.surfaceLow }]}
              >
                <Text style={[styles.rowValue, { color: colors.onSurface }]}>Sim +45m</Text>
              </PressableScale>
              <PressableScale
                haptic="selection"
                onPress={handleInspectSnapshot}
                style={[styles.testBtn, { backgroundColor: colors.surfaceLow }]}
              >
                <Text style={[styles.rowValue, { color: colors.onSurface }]}>Snapshot</Text>
              </PressableScale>
            </View>
            <View style={[styles.previewRow, { marginTop: Spacing.sm }]}>
              <PressableScale
                haptic="selection"
                onPress={() => {
                  const ok = previewNativeOverlay('morning');
                  if (!ok) Alert.alert('Grant overlay first', 'Enable Display over other apps to preview system-wide pills.');
                }}
                style={[styles.testBtn, { backgroundColor: colors.surfaceLow }]}
              >
                <Text style={[styles.rowValue, { color: colors.onSurface }]}>Morning pill</Text>
              </PressableScale>
              <PressableScale
                haptic="selection"
                onPress={() => {
                  const ok = previewNativeOverlay('rest5s');
                  if (!ok) Alert.alert('Grant overlay first', 'Enable Display over other apps to preview the 5s rest overlay.');
                }}
                style={[styles.testBtn, { backgroundColor: colors.surfaceLow }]}
              >
                <Text style={[styles.rowValue, { color: colors.secondary }]}>5s Rest overlay</Text>
              </PressableScale>
            </View>
          </GlassCard>
        ) : null}

        <PressableScale haptic="none" onPress={handleVersionTap} style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.onSurfaceVariant }]}>
            Koa v1.0.0 · Local-only wellness tool, not a medical device.
          </Text>
        </PressableScale>
      </ScrollView>
    </ScreenBackdrop>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: 112,
    gap: Spacing.md,
  },
  groupTitle: {
    ...Typography.labelSm,
    marginLeft: Spacing.sm,
    marginBottom: Spacing.xs + 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  headerBadge: {
    width: 30,
    height: 30,
    borderRadius: Radii.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    ...Typography.titleMd,
  },
  helper: {
    ...Typography.bodySm,
    marginTop: 6,
    marginBottom: Spacing.md - 2,
  },
  caption: {
    ...Typography.bodySm,
    marginTop: Spacing.sm,
  },
  previewRow: {
    flexDirection: 'row',
    gap: Spacing.sm + 2,
  },
  previewTile: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  testBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: Radii.lg,
    alignItems: 'center',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingVertical: 6,
    minHeight: 40,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowTitle: {
    ...Typography.bodyMd,
    fontFamily: FontFamily.semibold,
  },
  rowSub: {
    ...Typography.bodySm,
    marginTop: 2,
  },
  rowValue: {
    ...Typography.bodySm,
    fontFamily: FontFamily.semibold,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: Spacing.sm,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  footerText: {
    ...Typography.bodySm,
    textAlign: 'center',
  },
});
