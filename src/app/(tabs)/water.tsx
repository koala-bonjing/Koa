import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp, FadeOutDown } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';

import { GlassCard } from '@/components/GlassCard';
import { PressableScale } from '@/components/PressableScale';
import { ProgressRing } from '@/components/ProgressRing';
import { ScreenBackdrop, ScreenHeader } from '@/components/ScreenBackdrop';
import { StitchWaterDropIcon } from '@/components/StitchPills';
import {
  formatTimeLabel,
  formatVolume,
  getExpectedHydrationProgress,
  type WaterLogItem,
} from '@/services/wellness';
import { useKoaStore } from '@/store/useKoaStore';
import { useKoaTheme } from '@/theme/ThemeContext';
import { FontFamily, Motion, Radii, Spacing, Typography } from '@/theme/tokens';

const QUICK_ICONS = ['water-outline', 'cafe-outline', 'flask-outline'] as const;
const QUICK_LABELS = ['Sip', 'Glass', 'Bottle'] as const;

export default function WaterScreen() {
  const { colors } = useKoaTheme();
  const logs = useKoaStore((s) => s.waterLogs);
  const goalMl = useKoaStore((s) => s.waterGoalMl);
  const unit = useKoaStore((s) => s.waterUnit);
  const quickAddMl = useKoaStore((s) => s.quickAddMl);
  const addWater = useKoaStore((s) => s.addWater);
  const removeWater = useKoaStore((s) => s.removeWater);
  const restoreWater = useKoaStore((s) => s.restoreWater);
  const triggerPill = useKoaStore((s) => s.triggerPill);

  const [lastRemoved, setLastRemoved] = useState<WaterLogItem | null>(null);

  const totalMl = logs.reduce((sum, item) => sum + item.amountMl, 0);
  const progress = goalMl > 0 ? Math.min(1, totalMl / goalMl) : 0;
  const remainingMl = Math.max(0, goalMl - totalMl);
  const expected = getExpectedHydrationProgress();
  const onPace = progress >= Math.max(0, expected - 0.12) || progress >= 1;

  const handleRemove = (id: string) => {
    const removed = removeWater(id);
    if (removed) setLastRemoved(removed);
  };

  const handleUndo = () => {
    if (!lastRemoved) return;
    restoreWater(lastRemoved);
    setLastRemoved(null);
  };

  return (
    <ScreenBackdrop>
      <ScreenHeader
        eyebrow={`Daily goal · ${formatVolume(goalMl, unit)}`}
        title="Hydration"
        rightAction={
          <PressableScale
            haptic="selection"
            onPress={() => triggerPill('water')}
            accessibilityRole="button"
            accessibilityLabel="Preview animated water reminder pill"
            style={[
              styles.previewBtn,
              {
                backgroundColor: colors.glassFill,
                borderColor: colors.glassBorder,
              },
            ]}
          >
            <StitchWaterDropIcon width={28} height={20} color={colors.primary} animate={false} />
          </PressableScale>
        }
      />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View entering={FadeInDown.duration(Motion.surfaceEnterMs)}>
          <GlassCard variant="hero" contentStyle={styles.heroCenter}>
            <ProgressRing
              size={212}
              strokeWidth={16}
              progress={progress}
              color={progress >= 1 ? colors.tertiary : colors.primary}
              glowColor={progress >= 1 ? colors.glowEye : colors.glowWater}
            >
              <StitchWaterDropIcon
                width={40}
                height={28}
                color={progress >= 1 ? colors.tertiary : colors.primary}
              />
              <Text
                style={[styles.totalText, Typography.tabular, { color: colors.onSurface }]}
              >
                {formatVolume(totalMl, unit)}
              </Text>
              <Text style={[styles.goalText, { color: colors.onSurfaceVariant }]}>
                of {formatVolume(goalMl, unit)}
              </Text>
            </ProgressRing>

            <Text style={[styles.remainingText, { color: colors.onSurfaceVariant }]}>
              {remainingMl > 0
                ? `${formatVolume(remainingMl, unit)} left for today`
                : 'Daily goal reached'}
            </Text>
            <View style={[styles.paceChip, { backgroundColor: colors.surfaceHigh }]}>
              <Ionicons
                name={onPace ? 'sparkles' : 'time-outline'}
                size={13}
                color={onPace ? colors.tertiary : colors.primary}
              />
              <Text style={[styles.paceText, { color: colors.onSurface }]}>
                {progress >= 1
                  ? 'Goal complete'
                  : totalMl === 0
                    ? 'Ready for your first sip'
                    : onPace
                      ? 'On pace for today'
                      : 'Slightly behind pace'}
              </Text>
            </View>
          </GlassCard>
        </Animated.View>

        {/* Quick add buttons */}
        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs)}
          style={styles.quickRow}
        >
          {quickAddMl.map((amount, idx) => (
            <PressableScale
              key={`${amount}-${idx}`}
              haptic="light"
              onPress={() => {
                addWater(amount);
                setLastRemoved(null);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Add ${formatVolume(amount, unit)}`}
              style={styles.flex}
            >
              <GlassCard radius={Radii.xl} contentStyle={styles.quickCard}>
                <View style={[styles.quickIconWrap, { backgroundColor: colors.surfaceHigh }]}>
                  <Ionicons name={QUICK_ICONS[idx]} size={20} color={colors.primary} />
                </View>
                <Text
                  style={[styles.quickLabel, Typography.tabular, { color: colors.onSurface }]}
                >
                  +{formatVolume(amount, unit)}
                </Text>
                <Text style={[styles.quickSub, { color: colors.onSurfaceVariant }]}>
                  {QUICK_LABELS[idx]}
                </Text>
              </GlassCard>
            </PressableScale>
          ))}
        </Animated.View>

        {lastRemoved ? (
          <Animated.View
            entering={FadeInUp.duration(220)}
            exiting={FadeOutDown.duration(180)}
            style={[styles.undoBar, { backgroundColor: colors.onSurface }]}
          >
            <Text style={[styles.undoText, { color: colors.surfaceLowest }]}>
              Removed {formatVolume(lastRemoved.amountMl, unit)}
            </Text>
            <PressableScale haptic="selection" onPress={handleUndo} hitSlop={8}>
              <Text style={[styles.undoBtn, { color: colors.tertiary }]}>Undo</Text>
            </PressableScale>
          </Animated.View>
        ) : null}

        {/* Today's log */}
        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs * 2)}
        >
          <GlassCard>
            <View style={styles.logHeader}>
              <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>
                Today&apos;s log
              </Text>
              <Text style={[styles.hint, { color: colors.onSurfaceVariant }]}>
                {logs.length} {logs.length === 1 ? 'entry' : 'entries'}
              </Text>
            </View>

            {logs.length === 0 ? (
              <Text style={[styles.empty, { color: colors.onSurfaceVariant }]}>
                No drinks logged yet today. Tap a quick-add button above to start.
              </Text>
            ) : (
              <View>
                {logs.map((item, idx) => (
                  <View
                    key={item.id}
                    style={[
                      styles.logRow,
                      idx > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: colors.glassSubtleBorder,
                      },
                    ]}
                  >
                    <View style={styles.logLeft}>
                      <View style={[styles.dropDot, { backgroundColor: colors.surfaceHigh }]}>
                        <Ionicons name="water" size={16} color={colors.primary} />
                      </View>
                      <View>
                        <Text
                          style={[styles.logAmt, Typography.tabular, { color: colors.onSurface }]}
                        >
                          {formatVolume(item.amountMl, unit)}
                        </Text>
                        <Text style={[styles.logTime, { color: colors.onSurfaceVariant }]}>
                          {formatTimeLabel(item.timestamp)}
                        </Text>
                      </View>
                    </View>
                    <PressableScale
                      haptic="selection"
                      onPress={() => handleRemove(item.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Delete ${formatVolume(item.amountMl, unit)} entry`}
                      hitSlop={10}
                      style={[styles.trashBtn, { backgroundColor: colors.surfaceLow }]}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.onSurfaceVariant} />
                    </PressableScale>
                  </View>
                ))}
              </View>
            )}
          </GlassCard>
        </Animated.View>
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
  previewBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCenter: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  totalText: {
    ...Typography.headlineLg,
    marginTop: 4,
  },
  goalText: {
    ...Typography.bodySm,
    marginTop: 2,
  },
  remainingText: {
    ...Typography.bodyMd,
    marginTop: Spacing.md,
  },
  paceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: Radii.full,
    marginTop: Spacing.sm,
  },
  paceText: {
    ...Typography.labelSm,
  },
  quickRow: {
    flexDirection: 'row',
    gap: Spacing.sm + 2,
  },
  quickCard: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xs,
  },
  quickIconWrap: {
    width: 38,
    height: 38,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  quickLabel: {
    ...Typography.labelLg,
  },
  quickSub: {
    ...Typography.labelSm,
    fontFamily: FontFamily.regular,
  },
  undoBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 13,
    borderRadius: Radii.lg,
  },
  undoText: {
    ...Typography.bodyMd,
  },
  undoBtn: {
    ...Typography.labelLg,
  },
  logHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  sectionTitle: {
    ...Typography.titleMd,
  },
  hint: {
    ...Typography.bodySm,
  },
  empty: {
    ...Typography.bodyMd,
    paddingVertical: Spacing.md,
    textAlign: 'center',
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  logLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 4,
  },
  dropDot: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logAmt: {
    ...Typography.titleMd,
  },
  logTime: {
    ...Typography.bodySm,
  },
  trashBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
