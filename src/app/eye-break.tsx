import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { BlinkingEye } from '@/components/BlinkingEye';
import { GlassCard } from '@/components/GlassCard';
import { PressableScale } from '@/components/PressableScale';
import { ProgressRing } from '@/components/ProgressRing';
import { ScreenBackdrop, ScreenHeader } from '@/components/ScreenBackdrop';
import { useKoaStore } from '@/store/useKoaStore';
import { useKoaTheme } from '@/theme/ThemeContext';
import { Motion, Radii, Spacing, Typography } from '@/theme/tokens';

const BREAK_SECONDS = 20;

export default function EyeBreakScreen() {
  const { colors } = useKoaTheme();
  const recordCompleted = useKoaStore((s) => s.recordEyeBreakCompleted);
  const recordSkipped = useKoaStore((s) => s.recordEyeBreakSkipped);
  const snoozeEyeBreak = useKoaStore((s) => s.snoozeEyeBreak);

  const [secondsLeft, setSecondsLeft] = useState(BREAK_SECONDS);
  const recordedRef = useRef(false);
  const completed = secondsLeft <= 0;

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  useEffect(() => {
    if (secondsLeft <= 0) {
      if (!recordedRef.current) {
        recordedRef.current = true;
        recordCompleted();
      }
      return;
    }

    const timer = setTimeout(() => {
      const next = secondsLeft - 1;
      setSecondsLeft(next);
      if (next <= 0) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [recordCompleted, secondsLeft]);

  const progress = (BREAK_SECONDS - secondsLeft) / BREAK_SECONDS;

  const handleSkip = () => {
    if (!recordedRef.current) {
      recordedRef.current = true;
      recordSkipped();
    }
    router.back();
  };

  const handleSnooze = () => {
    snoozeEyeBreak(5);
    router.back();
  };

  return (
    <ScreenBackdrop edges={['top', 'bottom']}>
      <ScreenHeader
        title="20-20-20 Break"
        leftAction={
          <PressableScale
            haptic="selection"
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Close eye break"
            style={[
              styles.closeBtn,
              {
                backgroundColor: colors.glassHeroFill,
                borderColor: colors.glassBorder,
              },
            ]}
          >
            <Ionicons name="close" size={22} color={colors.onSurface} />
          </PressableScale>
        }
      />

      <View style={styles.body}>
        <Animated.View entering={FadeInDown.duration(Motion.surfaceEnterMs)}>
          <GlassCard variant="hero" contentStyle={styles.centerCard}>
            <View style={styles.eyeSlot}>
              <BlinkingEye
                width={132}
                height={78}
                color={colors.onSurface}
                irisColor={colors.tertiary}
                showHalo
              />
            </View>

            <Text style={[styles.cueLabel, { color: colors.tertiary }]}>
              {completed ? 'Nice rest!' : 'Blink slowly'}
            </Text>

            <View style={styles.ringWrap}>
              <ProgressRing
                size={196}
                strokeWidth={13}
                progress={completed ? 1 : progress}
                color={completed ? colors.tertiary : colors.primary}
                glowColor={completed ? colors.glowEye : colors.glowWater}
                durationMs={850}
              >
                <Text
                  style={[styles.countdown, Typography.tabular, { color: colors.onSurface }]}
                >
                  {completed ? 'Done' : `${secondsLeft}s`}
                </Text>
                <Text style={[styles.remainingLabel, { color: colors.onSurfaceVariant }]}>
                  {completed ? 'Saved to stats' : 'remaining'}
                </Text>
              </ProgressRing>
            </View>

            <Text style={[styles.headline, { color: colors.onSurface }]}>
              {completed ? 'Welcome back' : 'Look 20 feet away'}
            </Text>
            <Text style={[styles.description, { color: colors.onSurfaceVariant }]}>
              {completed
                ? 'Break logged. Your next 20-20-20 timer has been reset.'
                : 'Soften your gaze on a distant object and let your eyes blink naturally.'}
            </Text>
          </GlassCard>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs)}
        >
          {completed ? (
            <PressableScale
              haptic="light"
              onPress={() => router.back()}
              style={[styles.primaryBtn, { backgroundColor: colors.tertiary }]}
            >
              <Text style={[styles.primaryBtnText, { color: colors.onTertiary }]}>
                Back to Koa
              </Text>
            </PressableScale>
          ) : (
            <View style={styles.actions}>
              <PressableScale
                haptic="selection"
                onPress={handleSkip}
                style={[
                  styles.secondaryBtn,
                  {
                    backgroundColor: colors.glassHeroFill,
                    borderColor: colors.glassBorder,
                  },
                ]}
              >
                <Text style={[styles.secondaryBtnText, { color: colors.onSurface }]}>Skip</Text>
              </PressableScale>

              <PressableScale
                haptic="light"
                onPress={handleSnooze}
                style={[styles.primaryBtn, styles.flex, { backgroundColor: colors.primary }]}
              >
                <Text style={[styles.primaryBtnText, { color: colors.onPrimary }]}>
                  Snooze 5 min
                </Text>
              </PressableScale>
            </View>
          )}
        </Animated.View>
      </View>
    </ScreenBackdrop>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: Spacing.xl,
    justifyContent: 'space-between',
  },
  centerCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.lg,
    marginTop: Spacing.md,
  },
  eyeSlot: {
    marginBottom: Spacing.sm,
  },
  cueLabel: {
    ...Typography.labelLg,
    marginBottom: Spacing.lg,
  },
  ringWrap: {
    marginBottom: Spacing.lg,
  },
  countdown: {
    ...Typography.displayLg,
  },
  remainingLabel: {
    ...Typography.bodySm,
    marginTop: 2,
  },
  headline: {
    ...Typography.headlineMd,
    textAlign: 'center',
  },
  description: {
    ...Typography.bodyMd,
    textAlign: 'center',
    marginTop: Spacing.sm,
    lineHeight: 22,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm + 4,
  },
  secondaryBtn: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 15,
    minHeight: 52,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    ...Typography.labelLg,
  },
  primaryBtn: {
    paddingVertical: 15,
    minHeight: 52,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    ...Typography.labelLg,
  },
});
