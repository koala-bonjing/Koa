import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';

import { BarChart } from '@/components/BarChart';
import { GlassCard } from '@/components/GlassCard';
import { ScreenBackdrop, ScreenHeader } from '@/components/ScreenBackdrop';
import {
  buildWeeklyStats,
  computeStreaks,
  formatVolume,
  type DailyRecord,
} from '@/services/wellness';
import { useKoaStore } from '@/store/useKoaStore';
import { useKoaTheme } from '@/theme/ThemeContext';
import { Motion, Radii, Spacing, Typography } from '@/theme/tokens';

export default function StatsScreen() {
  const { colors } = useKoaTheme();
  const history = useKoaStore((s) => s.history);
  const todayKey = useKoaStore((s) => s.todayKey);
  const waterLogs = useKoaStore((s) => s.waterLogs);
  const waterGoalMl = useKoaStore((s) => s.waterGoalMl);
  const waterUnit = useKoaStore((s) => s.waterUnit);
  const completedBreaksToday = useKoaStore((s) => s.completedBreaksToday);
  const skippedBreaksToday = useKoaStore((s) => s.skippedBreaksToday);
  const screenSecondsToday = useKoaStore((s) => s.screenSecondsToday);

  const todayRecord: DailyRecord = useMemo(
    () => ({
      dateKey: todayKey,
      waterMl: waterLogs.reduce((sum, x) => sum + x.amountMl, 0),
      completedBreaks: completedBreaksToday,
      skippedBreaks: skippedBreaksToday,
      screenSeconds: screenSecondsToday,
    }),
    [completedBreaksToday, screenSecondsToday, skippedBreaksToday, todayKey, waterLogs]
  );

  const weekly = useMemo(() => buildWeeklyStats(history, todayRecord), [history, todayRecord]);
  const streaks = useMemo(
    () => computeStreaks(history, todayRecord, waterGoalMl),
    [history, todayRecord, waterGoalMl]
  );

  const labels = weekly.map((d) => d.label);
  const avgScreenMin = Math.round(weekly.reduce((s, d) => s + d.screenMinutes, 0) / weekly.length);
  const avgBreaks = Math.round(weekly.reduce((s, d) => s + d.eyeBreaks, 0) / weekly.length);
  const avgWater = Math.round(weekly.reduce((s, d) => s + d.waterMl, 0) / weekly.length);

  return (
    <ScreenBackdrop>
      <ScreenHeader eyebrow="Last 7 days · live data" title="Stats" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Hero streak card */}
        <Animated.View entering={FadeInDown.duration(Motion.surfaceEnterMs)}>
          <GlassCard variant="hero">
            <View style={styles.rowBetween}>
              <View>
                <Text style={[styles.label, { color: colors.onSurfaceVariant }]}>
                  Current streak
                </Text>
                <Text
                  style={[styles.streakNum, Typography.tabular, { color: colors.onSurface }]}
                >
                  {streaks.currentDays} {streaks.currentDays === 1 ? 'day' : 'days'}
                </Text>
                <Text style={[styles.sub, { color: colors.onSurfaceVariant }]}>
                  Best streak: {streaks.bestDays} {streaks.bestDays === 1 ? 'day' : 'days'}
                </Text>
              </View>
              <View style={[styles.flameCircle, { backgroundColor: colors.surfaceHigh }]}>
                <Ionicons name="flame" size={30} color={colors.secondary} />
              </View>
            </View>

            <View style={[styles.ratePill, { backgroundColor: colors.surfaceLow }]}>
              <Ionicons name="checkmark-circle" size={16} color={colors.tertiary} />
              <Text style={[styles.rateText, Typography.tabular, { color: colors.onSurface }]}>
                {streaks.completionRatePct === null
                  ? 'Goal: hit water target or complete 4 eye breaks'
                  : `Break completion rate · ${streaks.completionRatePct}%`}
              </Text>
            </View>
          </GlassCard>
        </Animated.View>

        {/* Active time chart */}
        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs)}
        >
          <GlassCard>
            <View style={styles.chartHeader}>
              <View>
                <Text style={[styles.chartTitle, { color: colors.onSurface }]}>Active time</Text>
                <Text style={[styles.sub, Typography.tabular, { color: colors.onSurfaceVariant }]}>
                  Daily avg · {Math.floor(avgScreenMin / 60)}h {avgScreenMin % 60}m
                </Text>
              </View>
              <View style={[styles.chartIcon, { backgroundColor: colors.surfaceHigh }]}>
                <Ionicons name="phone-portrait-outline" size={18} color={colors.secondary} />
              </View>
            </View>
            <BarChart
              labels={labels}
              values={weekly.map((d) => d.screenMinutes)}
              color={colors.secondary}
              activeIndex={6}
              formatValue={(min) => `${Math.floor(min / 60)}h ${min % 60}m`}
            />
          </GlassCard>
        </Animated.View>

        {/* Eye breaks chart */}
        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs * 2)}
        >
          <GlassCard>
            <View style={styles.chartHeader}>
              <View>
                <Text style={[styles.chartTitle, { color: colors.onSurface }]}>Eye breaks</Text>
                <Text style={[styles.sub, Typography.tabular, { color: colors.onSurfaceVariant }]}>
                  Daily avg · {avgBreaks} breaks
                </Text>
              </View>
              <View style={[styles.chartIcon, { backgroundColor: colors.surfaceHigh }]}>
                <Ionicons name="eye-outline" size={18} color={colors.tertiary} />
              </View>
            </View>
            <BarChart
              labels={labels}
              values={weekly.map((d) => d.eyeBreaks)}
              color={colors.tertiary}
              activeIndex={6}
              formatValue={(n) => `${n} ${n === 1 ? 'break' : 'breaks'}`}
            />
          </GlassCard>
        </Animated.View>

        {/* Water intake chart */}
        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs * 3)}
        >
          <GlassCard>
            <View style={styles.chartHeader}>
              <View>
                <Text style={[styles.chartTitle, { color: colors.onSurface }]}>Water intake</Text>
                <Text style={[styles.sub, Typography.tabular, { color: colors.onSurfaceVariant }]}>
                  Daily avg · {formatVolume(avgWater, waterUnit)}
                </Text>
              </View>
              <View style={[styles.chartIcon, { backgroundColor: colors.surfaceHigh }]}>
                <Ionicons name="water-outline" size={18} color={colors.primary} />
              </View>
            </View>
            <BarChart
              labels={labels}
              values={weekly.map((d) => d.waterMl)}
              color={colors.primary}
              activeIndex={6}
              formatValue={(ml) => formatVolume(ml, waterUnit)}
            />
          </GlassCard>
        </Animated.View>
      </ScrollView>
    </ScreenBackdrop>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: 112,
    gap: Spacing.md,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    ...Typography.labelSm,
  },
  streakNum: {
    ...Typography.displayLgMobile,
    marginTop: 2,
  },
  sub: {
    ...Typography.bodySm,
    marginTop: 2,
  },
  flameCircle: {
    width: 60,
    height: 60,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: Radii.lg,
    marginTop: Spacing.md,
  },
  rateText: {
    ...Typography.labelSm,
    flex: 1,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chartTitle: {
    ...Typography.titleMd,
  },
  chartIcon: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
