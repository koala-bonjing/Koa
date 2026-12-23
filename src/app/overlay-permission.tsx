import React, { useEffect, useState } from 'react';
import { Alert, AppState, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { GlassCard } from '@/components/GlassCard';
import { PressableScale } from '@/components/PressableScale';
import { ScreenBackdrop, ScreenHeader } from '@/components/ScreenBackdrop';
import { StitchBlinkEyeIcon, StitchWaterDropIcon } from '@/components/StitchPills';
import {
  canDrawOverlays,
  canShowNativeOverlay,
  previewNativeOverlay,
  requestOverlayPermission,
} from '@/services/nativeEngine';
import { ensureNotificationPermission } from '@/services/notifications';
import { useKoaStore } from '@/store/useKoaStore';
import { useKoaTheme } from '@/theme/ThemeContext';
import { Motion, Radii, Spacing, Typography } from '@/theme/tokens';

export default function OverlayPermissionScreen() {
  const { colors, isDark } = useKoaTheme();
  const triggerPill = useKoaStore((s) => s.triggerPill);
  const updateSettings = useKoaStore((s) => s.updateSettings);

  const overlaySupported = canShowNativeOverlay();
  const [overlayGranted, setOverlayGranted] = useState(() => canDrawOverlays());

  // Re-check permission automatically when returning from Android Settings
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setOverlayGranted(canDrawOverlays());
      }
    });
    return () => sub.remove();
  }, []);

  const handleGrantOverlay = () => {
    if (!overlaySupported) {
      Alert.alert(
        'Requires Android Dev Build',
        'Cross-app floating overlays require Koa’s Kotlin module (`eas build --profile development`). You can still preview both animated pills inside Koa above!'
      );
      return;
    }
    requestOverlayPermission();
  };

  const handlePreview = (kind: 'blink' | 'water' | 'morning' | 'rest5s') => {
    if (overlayGranted) {
      previewNativeOverlay(kind);
    } else if (kind === 'blink' || kind === 'water') {
      triggerPill(kind);
    } else {
      Alert.alert(
        'Overlay permission needed',
        'Grant “Display over other apps” first to preview the system-wide morning pill or 5s rest overlay.'
      );
    }
  };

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
        {/* Status badge */}
        <Animated.View entering={FadeInDown.duration(Motion.surfaceEnterMs)}>
          <GlassCard variant="hero" contentStyle={styles.previewCard}>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: overlayGranted ? colors.surfaceHigh : colors.surfaceLow,
                },
              ]}
            >
              <Ionicons
                name={overlayGranted ? 'checkmark-circle' : 'information-circle-outline'}
                size={16}
                color={overlayGranted ? colors.tertiary : colors.onSurfaceVariant}
              />
              <Text style={[styles.statusText, { color: colors.onSurface }]}>
                {overlayGranted
                  ? 'Overlay permission granted'
                  : overlaySupported
                    ? 'Not granted — using notifications fallback'
                    : 'Android Dev Build feature (in-app preview active)'}
              </Text>
            </View>

            <View style={styles.pillRow}>
              <PressableScale
                haptic="selection"
                onPress={() => handlePreview('blink')}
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
                onPress={() => handlePreview('water')}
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
              Tap either pill to preview. When granted, they float softly on top of other apps for ~4 seconds without blocking taps.
            </Text>

            {overlayGranted ? (
              <View style={styles.extraPreviewRow}>
                <PressableScale
                  haptic="selection"
                  onPress={() => handlePreview('morning')}
                  style={[styles.miniBtn, { backgroundColor: colors.surfaceLow }]}
                >
                  <Text style={[styles.miniBtnText, { color: colors.onSurface }]}>
                    Preview morning
                  </Text>
                </PressableScale>
                <PressableScale
                  haptic="selection"
                  onPress={() => handlePreview('rest5s')}
                  style={[styles.miniBtn, { backgroundColor: colors.surfaceLow }]}
                >
                  <Text style={[styles.miniBtnText, { color: colors.secondary }]}>
                    Preview 5s rest
                  </Text>
                </PressableScale>
              </View>
            ) : null}
          </GlassCard>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs)}
        >
          <GlassCard>
            <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>
              What Display over other apps enables
            </Text>
            <View style={styles.bullets}>
              <Bullet text="Silent blinking eye pill over YouTube, Chrome, and feeds." />
              <Bullet text="Bouncy water droplet pill without leaving your current app." />
              <Bullet text="Morning wash-face & brush-teeth banner on first phone unlock." />
              <Bullet text="Optional 1–4 AM 30s rest overlay (hold 3s anywhere to exit, auto-cancels on calls/screen-off)." />
            </View>
          </GlassCard>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs * 2)}
          style={styles.ctaGroup}
        >
          <PressableScale
            haptic="light"
            onPress={overlayGranted ? () => router.back() : handleGrantOverlay}
            style={[
              styles.primaryBtn,
              { backgroundColor: overlayGranted ? colors.tertiary : colors.primary },
            ]}
          >
            <Text
              style={[
                styles.primaryBtnText,
                { color: overlayGranted ? colors.onTertiary : colors.onPrimary },
              ]}
            >
              {overlayGranted ? 'Overlay ready — Done' : 'Allow floating overlay'}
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
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.full,
    marginBottom: Spacing.md,
  },
  statusText: {
    ...Typography.labelSm,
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
  extraPreviewRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  miniBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.full,
  },
  miniBtnText: {
    ...Typography.labelSm,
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
