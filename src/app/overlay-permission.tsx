import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { GlassCard } from '@/components/GlassCard';
import { PressableScale } from '@/components/PressableScale';
import { ScreenBackdrop, ScreenHeader } from '@/components/ScreenBackdrop';
import { StitchBlinkEyeIcon, StitchWaterDropIcon } from '@/components/StitchPills';
import { ensureNotificationPermission } from '@/services/notifications';
import { useKoaStore } from '@/store/useKoaStore';
import { useKoaTheme } from '@/theme/ThemeContext';
import { Motion, Radii, Spacing, Typography } from '@/theme/tokens';

export default function OverlayPermissionScreen() {
  const { colors, isDark } = useKoaTheme();
  const triggerPill = useKoaStore((s) => s.triggerPill);
  const updateSettings = useKoaStore((s) => s.updateSettings);

  const handleUseNotifications = async () => {
    await ensureNotificationPermission();
    updateSettings({ notificationStyle: 'chime' });
    router.back();
  };

  return (
    <ScreenBackdrop edges={['top', 'bottom']}>
      <ScreenHeader
        eyebrow="Optional permission"
        title="Floating reminders"
        leftAction={
          <PressableScale
            haptic="selection"
            onPress={() => router.back()}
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

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Live animated Stitch pill previews */}
        <Animated.View entering={FadeInDown.duration(Motion.surfaceEnterMs)}>
          <GlassCard variant="hero" contentStyle={styles.previewCard}>
            <Text style={[styles.previewLabel, { color: colors.onSurfaceVariant }]}>
              Live Stitch pill animations (tap to pop at top)
            </Text>

            <View style={styles.pillRow}>
              <PressableScale
                haptic="selection"
                onPress={() => triggerPill('blink')}
                style={[
                  styles.pillPreview,
                  {
                    backgroundColor: isDark
                      ? 'rgba(20, 38, 66, 0.78)'
                      : 'rgba(255, 255, 255, 0.78)',
                    borderColor: colors.glassBorder,
                  },
                ]}
              >
                <StitchBlinkEyeIcon width={48} height={29} color={colors.onSurface} />
              </PressableScale>

              <PressableScale
                haptic="selection"
                onPress={() => triggerPill('water')}
                style={[
                  styles.pillPreview,
                  {
                    backgroundColor: isDark
                      ? 'rgba(20, 38, 66, 0.78)'
                      : 'rgba(255, 255, 255, 0.78)',
                    borderColor: colors.glassBorder,
                  },
                ]}
              >
                <StitchWaterDropIcon width={48} height={29} color={colors.primary} />
              </PressableScale>
            </View>

            <Text style={[styles.previewHint, { color: colors.onSurfaceVariant }]}>
              Blink eye & bouncy water droplet animate silently for ~4 seconds, then drift away.
            </Text>
          </GlassCard>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs)}
        >
          <GlassCard>
            <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>
              In-app now vs. system-wide in Phase 4
            </Text>
            <View style={styles.bullets}>
              <Bullet text="Working now: both animated pills appear inside Koa during active sessions." />
              <Bullet text="Phase 4 (Kotlin Dev Build): adds Display over other apps so they float over YouTube, browsers, and feeds." />
              <Bullet text="Optional 1–4 AM 30s rest overlay (hold 3s anywhere to exit)." />
            </View>
          </GlassCard>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs * 2)}
          style={styles.ctaGroup}
        >
          <PressableScale
            haptic="light"
            onPress={() => {
              updateSettings({ notificationStyle: 'pill' });
              triggerPill('blink');
            }}
            style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.primaryBtnText, { color: colors.onPrimary }]}>
              Keep floating pills on
            </Text>
          </PressableScale>

          <PressableScale
            haptic="selection"
            onPress={handleUseNotifications}
            style={[
              styles.secondaryBtn,
              {
                backgroundColor: colors.glassHeroFill,
                borderColor: colors.glassBorder,
              },
            ]}
          >
            <Text style={[styles.secondaryBtnText, { color: colors.onSurface }]}>
              Use notifications instead
            </Text>
          </PressableScale>
        </Animated.View>
      </ScrollView>
    </ScreenBackdrop>
  );
}

function Bullet({ text }: { text: string }) {
  const { colors } = useKoaTheme();
  return (
    <View style={styles.bulletRow}>
      <Ionicons name="checkmark-circle" size={18} color={colors.tertiary} />
      <Text style={[styles.bulletText, { color: colors.onSurface }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  previewCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  previewLabel: {
    ...Typography.labelSm,
    marginBottom: Spacing.md,
  },
  pillRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  pillPreview: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    borderRadius: Radii.full,
    borderWidth: 1,
  },
  previewHint: {
    ...Typography.bodySm,
    textAlign: 'center',
    marginTop: Spacing.md,
  },
  sectionTitle: {
    ...Typography.titleMd,
    marginBottom: Spacing.sm,
  },
  bullets: {
    gap: Spacing.sm,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  bulletText: {
    ...Typography.bodyMd,
    flex: 1,
  },
  ctaGroup: {
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  primaryBtn: {
    borderRadius: Radii.full,
    minHeight: 52,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    ...Typography.labelLg,
  },
  secondaryBtn: {
    borderRadius: Radii.full,
    borderWidth: 1,
    minHeight: 50,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    ...Typography.labelLg,
  },
});
