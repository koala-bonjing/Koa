import React, { useEffect, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { GlassCard } from '@/components/GlassCard';
import { PauseSheet, type PauseOption } from '@/components/PauseSheet';
import { PressableScale } from '@/components/PressableScale';
import { ProgressRing } from '@/components/ProgressRing';
import { ScreenBackdrop, ScreenHeader } from '@/components/ScreenBackdrop';
import {
  computeKoaStatus,
  formatCountdown,
  formatDuration,
  formatHeaderDate,
  formatVolume,
  isInQuietHours,
} from '@/services/wellness';
import { useKoaStore } from '@/store/useKoaStore';
import { useKoaTheme } from '@/theme/ThemeContext';
import { FontFamily, Motion, Radii, Spacing, Typography } from '@/theme/tokens';

export default function HomeScreen() {
  const { colors } = useKoaTheme();
  const waterLogs = useKoaStore((s) => s.waterLogs);
  const waterGoalMl = useKoaStore((s) => s.waterGoalMl);
  const waterUnit = useKoaStore((s) => s.waterUnit);
  const addWater = useKoaStore((s) => s.addWater);
  const nextEyeBreakAt = useKoaStore((s) => s.nextEyeBreakAt);
  const screenSecondsToday = useKoaStore((s) => s.screenSecondsToday);
  const continuousSessionSeconds = useKoaStore((s) => s.continuousSessionSeconds);
  const completedBreaksToday = useKoaStore((s) => s.completedBreaksToday);
  const pausedUntil = useKoaStore((s) => s.pausedUntil);
  const pauseLabel = useKoaStore((s) => s.pauseLabel);
  const setPause = useKoaStore((s) => s.setPause);
  const quietHoursStart = useKoaStore((s) => s.quietHoursStart);
  const quietHoursEnd = useKoaStore((s) => s.quietHoursEnd);
  const morningRoutineEnabled = useKoaStore((s) => s.morningRoutineEnabled);
  const morningStart = useKoaStore((s) => s.morningStart);
  const morningEnd = useKoaStore((s) => s.morningEnd);
  const morningWashFace = useKoaStore((s) => s.morningWashFace);
  const morningBrushTeeth = useKoaStore((s) => s.morningBrushTeeth);
  const morningWashDoneToday = useKoaStore((s) => s.morningWashDoneToday);
  const morningBrushDoneToday = useKoaStore((s) => s.morningBrushDoneToday);
  const toggleMorningTask = useKoaStore((s) => s.toggleMorningTask);

  const [justAdded, setJustAdded] = useState(false);
  const [pauseVisible, setPauseVisible] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync display clock for live countdown every second
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(t);
      if (flashTimer.current) clearTimeout(flashTimer.current);
    };
  }, []);

  const waterMl = waterLogs.reduce((sum, item) => sum + item.amountMl, 0);
  const waterProgress = waterGoalMl > 0 ? Math.min(1, waterMl / waterGoalMl) : 0;
  const remainingMl = Math.max(0, waterGoalMl - waterMl);
  const isPaused = Boolean(pausedUntil && now < pausedUntil);
  const quiet = isInQuietHours(new Date(now), quietHoursStart, quietHoursEnd);
  const inMorningWindow = isInQuietHours(new Date(now), morningStart, morningEnd);
  const hasPendingMorning =
    morningRoutineEnabled &&
    inMorningWindow &&
    ((morningWashFace && !morningWashDoneToday) || (morningBrushTeeth && !morningBrushDoneToday));

  const koaStatus = computeKoaStatus({
    isPaused,
    pauseLabel,
    inQuietHours: quiet,
    waterMl,
    waterGoalMl,
    continuousMinutes: continuousSessionSeconds / 60,
    completedBreaks: completedBreaksToday,
  });

  const handleQuickAddWater = () => {
    addWater(250);
    setJustAdded(true);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setJustAdded(false), 1100);
  };

  const handleSelectPause = (option: PauseOption) => {
    setPause(option.minutes, option.minutes === null ? null : option.label);
    setPauseVisible(false);
  };

  return (
    <ScreenBackdrop>
      <ScreenHeader eyebrow={formatHeaderDate(new Date(now))} title="Today" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Koa Companion Status Strip */}
        <Animated.View entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(0)}>
          <GlassCard variant="subtle" radius={Radii.xxl} contentStyle={styles.koaCard}>
            <View style={styles.koaRow}>
              <View style={[styles.avatarRing, { borderColor: colors.imageOutline }]}>
                <Image
                  source={require('@/assets/images/icon.png')}
                  style={styles.koaAvatar}
                  accessibilityLabel="Koa mascot icon"
                />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.koaTitle, { color: colors.onSurface }]}>
                  {koaStatus.headline}
                </Text>
                <Text style={[styles.koaSub, { color: colors.onSurfaceVariant }]}>
                  {koaStatus.subtitle}
                </Text>
              </View>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor:
                      koaStatus.tone === 'rest'
                        ? colors.secondary
                        : koaStatus.tone === 'nudge'
                          ? colors.primary
                          : colors.tertiary,
                  },
                ]}
              />
            </View>
          </GlassCard>
        </Animated.View>

        {/* Morning Check-In Card (auto-hides once completed or outside morning window) */}
        {hasPendingMorning ? (
          <Animated.View entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(35)}>
            <GlassCard variant="default">
              <View style={styles.inlineHeader}>
                <Ionicons name="sunny-outline" size={17} color={colors.tertiary} />
                <Text style={[styles.cardTitle, { color: colors.onSurface }]}>
                  Good morning check-in
                </Text>
              </View>
              <View style={styles.morningRow}>
                {morningWashFace ? (
                  <PressableScale
                    haptic="selection"
                    onPress={() => toggleMorningTask('wash')}
                    style={[
                      styles.morningChip,
                      {
                        backgroundColor: morningWashDoneToday
                          ? colors.tertiary
                          : colors.surfaceLow,
                      },
                    ]}
                  >
                    <Ionicons
                      name={morningWashDoneToday ? 'checkmark-circle' : 'ellipse-outline'}
                      size={18}
                      color={morningWashDoneToday ? colors.onTertiary : colors.onSurfaceVariant}
                    />
                    <Text
                      style={[
                        styles.morningText,
                        {
                          color: morningWashDoneToday ? colors.onTertiary : colors.onSurface,
                        },
                      ]}
                    >
                      Wash face
                    </Text>
                  </PressableScale>
                ) : null}

                {morningBrushTeeth ? (
                  <PressableScale
                    haptic="selection"
                    onPress={() => toggleMorningTask('brush')}
                    style={[
                      styles.morningChip,
                      {
                        backgroundColor: morningBrushDoneToday
                          ? colors.tertiary
                          : colors.surfaceLow,
                      },
                    ]}
                  >
                    <Ionicons
                      name={morningBrushDoneToday ? 'checkmark-circle' : 'ellipse-outline'}
                      size={18}
                      color={morningBrushDoneToday ? colors.onTertiary : colors.onSurfaceVariant}
                    />
                    <Text
                      style={[
                        styles.morningText,
                        {
                          color: morningBrushDoneToday ? colors.onTertiary : colors.onSurface,
                        },
                      ]}
                    >
                      Brush teeth
                    </Text>
                  </PressableScale>
                ) : null}
              </View>
            </GlassCard>
          </Animated.View>
        ) : null}

        {/* Hero Focus Card: Next Eye Break */}
        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs)}
        >
          <PressableScale
            haptic="light"
            onPress={() => router.push('/eye-break')}
            accessibilityRole="button"
            accessibilityLabel="Start 20-20-20 eye break now"
          >
            <GlassCard variant="hero">
              <View style={styles.rowBetween}>
                <View style={styles.iconTitleRow}>
                  <View style={[styles.badgeIcon, { backgroundColor: colors.surfaceHigh }]}>
                    <Ionicons name="eye-outline" size={22} color={colors.primary} />
                  </View>
                  <View>
                    <Text style={[styles.cardLabel, { color: colors.onSurfaceVariant }]}>
                      Next eye break
                    </Text>
                    <Text
                      style={[
                        styles.heroMetric,
                        Typography.tabular,
                        { color: colors.onSurface },
                      ]}
                    >
                      {isPaused ? 'Paused' : formatCountdown(nextEyeBreakAt - now)}
                    </Text>
                    <Text style={[styles.cardHint, { color: colors.onSurfaceVariant }]}>
                      {completedBreaksToday} done today · tap to start
                    </Text>
                  </View>
                </View>

                <View style={[styles.playBtn, { backgroundColor: colors.primary }]}>
                  <Ionicons
                    name="play"
                    size={20}
                    color={colors.onPrimary}
                    style={styles.playOptical}
                  />
                </View>
              </View>
            </GlassCard>
          </PressableScale>
        </Animated.View>

        {/* Water Intake Card */}
        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs * 2)}
        >
          <GlassCard variant="default">
            <View style={styles.rowBetween}>
              <View style={styles.flex}>
                <View style={styles.inlineHeader}>
                  <Ionicons name="water" size={17} color={colors.primary} />
                  <Text style={[styles.cardTitle, { color: colors.onSurface }]}>
                    Water intake
                  </Text>
                </View>
                <Text
                  style={[
                    styles.waterAmount,
                    Typography.tabular,
                    { color: colors.onSurface },
                  ]}
                >
                  {formatVolume(waterMl, waterUnit)}{' '}
                  <Text style={[styles.waterGoal, { color: colors.onSurfaceVariant }]}>
                    / {formatVolume(waterGoalMl, waterUnit)}
                  </Text>
                </Text>
                <Text style={[styles.cardHint, { color: colors.onSurfaceVariant }]}>
                  {remainingMl > 0
                    ? `${formatVolume(remainingMl, waterUnit)} remaining today`
                    : 'Daily goal reached'}
                </Text>
              </View>

              <ProgressRing
                size={84}
                strokeWidth={8}
                progress={waterProgress}
                color={waterProgress >= 1 ? colors.tertiary : colors.primary}
                glowColor={waterProgress >= 1 ? colors.glowEye : colors.glowWater}
              >
                <Text
                  style={[
                    styles.ringPct,
                    Typography.tabular,
                    { color: colors.onSurface },
                  ]}
                >
                  {Math.round(waterProgress * 100)}%
                </Text>
              </ProgressRing>
            </View>

            <View style={styles.waterActions}>
              <PressableScale
                haptic="selection"
                onPress={() => router.push('/(tabs)/water')}
                style={[styles.secondaryPill, { backgroundColor: colors.surfaceLow }]}
              >
                <Text style={[styles.secondaryPillText, { color: colors.onSurface }]}>
                  View log
                </Text>
              </PressableScale>

              <PressableScale
                haptic="light"
                onPress={handleQuickAddWater}
                style={[
                  styles.primaryPill,
                  { backgroundColor: justAdded ? colors.tertiary : colors.primary },
                ]}
              >
                <Ionicons
                  name={justAdded ? 'checkmark' : 'add'}
                  size={18}
                  color={justAdded ? colors.onTertiary : colors.onPrimary}
                />
                <Text
                  style={[
                    styles.primaryPillText,
                    { color: justAdded ? colors.onTertiary : colors.onPrimary },
                  ]}
                >
                  {justAdded ? 'Added' : `+${formatVolume(250, waterUnit)}`}
                </Text>
              </PressableScale>
            </View>
          </GlassCard>
        </Animated.View>

        {/* Bottom 2-Column Bento Row */}
        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs * 3)}
          style={styles.bentoRow}
        >
          <GlassCard style={styles.bentoCard} contentStyle={styles.bentoInner}>
            <View style={styles.inlineHeader}>
              <Ionicons name="phone-portrait-outline" size={16} color={colors.secondary} />
              <Text style={[styles.cardLabel, { color: colors.onSurfaceVariant }]}>
                Active time
              </Text>
            </View>
            <Text
              style={[
                styles.bentoMetric,
                Typography.tabular,
                { color: colors.onSurface },
              ]}
            >
              {formatDuration(screenSecondsToday)}
            </Text>
            <Text style={[styles.bentoHint, { color: colors.onSurfaceVariant }]}>
              In-app session
            </Text>
          </GlassCard>

          <PressableScale
            style={styles.flex}
            haptic="selection"
            onPress={() => setPauseVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="Pause reminders"
          >
            <GlassCard style={styles.bentoCard} contentStyle={styles.bentoInner}>
              <View style={styles.inlineHeader}>
                <Ionicons
                  name={isPaused ? 'pause-circle' : 'pause-circle-outline'}
                  size={16}
                  color={isPaused ? colors.secondary : colors.onSurfaceVariant}
                />
                <Text style={[styles.cardLabel, { color: colors.onSurfaceVariant }]}>
                  Reminders
                </Text>
              </View>
              <Text style={[styles.bentoMetric, { color: colors.onSurface }]}>
                {isPaused ? (pauseLabel ?? 'Paused') : 'Active'}
              </Text>
              <Text style={[styles.bentoHint, { color: colors.onSurfaceVariant }]}>
                {isPaused ? 'Tap to resume' : 'Tap to pause'}
              </Text>
            </GlassCard>
          </PressableScale>
        </Animated.View>
      </ScrollView>

      <PauseSheet
        visible={pauseVisible}
        activeLabel={isPaused ? (pauseLabel ?? 'Paused') : null}
        onSelect={handleSelectPause}
        onClose={() => setPauseVisible(false)}
      />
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
  koaCard: {
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  koaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 4,
  },
  avatarRing: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  koaAvatar: {
    width: 46,
    height: 46,
  },
  koaTitle: {
    ...Typography.titleMd,
  },
  koaSub: {
    ...Typography.bodySm,
    marginTop: 1,
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: Radii.full,
    marginRight: 4,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  iconTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  badgeIcon: {
    width: 46,
    height: 46,
    borderRadius: Radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardLabel: {
    ...Typography.labelSm,
  },
  cardTitle: {
    ...Typography.titleMd,
  },
  heroMetric: {
    ...Typography.displayLgMobile,
    marginTop: 2,
  },
  cardHint: {
    ...Typography.bodySm,
    marginTop: 2,
  },
  playBtn: {
    width: 50,
    height: 50,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playOptical: {
    marginLeft: 2,
  },
  inlineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  waterAmount: {
    ...Typography.headlineLg,
    marginTop: Spacing.xs + 2,
  },
  waterGoal: {
    ...Typography.titleMd,
    fontFamily: FontFamily.medium,
  },
  ringPct: {
    ...Typography.titleMd,
    fontFamily: FontFamily.bold,
  },
  waterActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  secondaryPill: {
    flex: 1,
    minHeight: 44,
    paddingVertical: 11,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryPillText: {
    ...Typography.labelLg,
  },
  primaryPill: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 11,
    borderRadius: Radii.full,
  },
  primaryPillText: {
    ...Typography.labelLg,
  },
  bentoRow: {
    flexDirection: 'row',
    gap: Spacing.sm + 4,
  },
  bentoCard: {
    flex: 1,
  },
  bentoInner: {
    minHeight: 116,
    justifyContent: 'space-between',
  },
  bentoMetric: {
    ...Typography.headlineMd,
    marginTop: Spacing.xs,
  },
  bentoHint: {
    ...Typography.bodySm,
  },
  morningRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm + 2,
  },
  morningChip: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: Radii.full,
    paddingHorizontal: 12,
  },
  morningText: {
    ...Typography.labelSm,
  },
});
