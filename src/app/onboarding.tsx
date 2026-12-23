import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { GlassCard } from '@/components/GlassCard';
import { PressableScale } from '@/components/PressableScale';
import { ScreenBackdrop, ScreenHeader } from '@/components/ScreenBackdrop';
import { useKoaTheme } from '@/theme/ThemeContext';
import { Motion, Radii, Spacing, Typography } from '@/theme/tokens';

const PERMISSIONS = [
  {
    icon: 'notifications-outline' as const,
    title: 'Notifications',
    why: 'Used for hydration nudges, 20-20-20 breaks, and fallback alerts when overlays are off.',
  },
  {
    icon: 'phone-portrait-outline' as const,
    title: 'Screen-on session timer (Android)',
    why: 'Runs a lightweight foreground service so eye breaks only count while your screen is actually on.',
  },
  {
    icon: 'layers-outline' as const,
    title: 'Display over other apps (Optional)',
    why: 'Powers the translucent floating blink pill and optional 1–4 AM rest overlay. Skip anytime to use notifications instead.',
  },
];

export default function OnboardingScreen() {
  const { colors } = useKoaTheme();

  return (
    <ScreenBackdrop edges={['top', 'bottom']}>
      <ScreenHeader
        eyebrow="Welcome"
        title="Meet Koa"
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
        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs)}
          style={styles.hero}
        >
          <View style={[styles.logoFrame, { borderColor: colors.imageOutline }]}>
            <Image
              source={require('@/assets/images/icon.png')}
              style={styles.logo}
              accessibilityLabel="Koa app icon"
            />
          </View>
          <Text style={[styles.title, { color: colors.onSurface }]}>
            Calm eyes, steady hydration.
          </Text>
          <Text style={[styles.sub, { color: colors.onSurfaceVariant }]}>
            Everything stays on your phone — no account, no cloud sync, no camera access.
          </Text>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.duration(Motion.surfaceEnterMs).delay(Motion.staggerMs)}
        >
          <Text style={[styles.groupTitle, { color: colors.onSurfaceVariant }]}>
            Why we ask for permissions
          </Text>
          <GlassCard variant="hero">
            {PERMISSIONS.map((p, idx) => (
              <View
                key={p.title}
                style={[
                  styles.item,
                  idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.glassSubtleBorder },
                ]}
              >
                <View style={[styles.iconWrap, { backgroundColor: colors.surfaceHigh }]}>
                  <Ionicons name={p.icon} size={20} color={colors.primary} />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.itemTitle, { color: colors.onSurface }]}>{p.title}</Text>
                  <Text style={[styles.itemWhy, { color: colors.onSurfaceVariant }]}>{p.why}</Text>
                </View>
              </View>
            ))}
          </GlassCard>
        </Animated.View>

        <Text style={[styles.disclaimer, { color: colors.onSurfaceVariant }]}>
          Koa is a general wellness habit tool and does not provide medical advice, diagnosis, or treatment.
        </Text>

        <PressableScale
          haptic="light"
          onPress={() => router.back()}
          style={[styles.cta, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.ctaText, { color: colors.onPrimary }]}>Continue to Koa</Text>
        </PressableScale>
      </ScrollView>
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
  content: {
    paddingHorizontal: Spacing.pageMargin,
    paddingBottom: Spacing.xl,
    gap: Spacing.md,
  },
  hero: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  logoFrame: {
    borderRadius: Radii.xl + 2,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: Spacing.md,
  },
  logo: {
    width: 84,
    height: 84,
  },
  title: {
    ...Typography.headlineMd,
    textAlign: 'center',
  },
  sub: {
    ...Typography.bodyMd,
    textAlign: 'center',
    marginTop: 6,
  },
  groupTitle: {
    ...Typography.labelSm,
    marginLeft: Spacing.sm,
    marginBottom: Spacing.xs + 2,
  },
  item: {
    flexDirection: 'row',
    gap: Spacing.md,
    paddingVertical: 12,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: {
    ...Typography.titleMd,
  },
  itemWhy: {
    ...Typography.bodySm,
    marginTop: 2,
    lineHeight: 19,
  },
  disclaimer: {
    ...Typography.bodySm,
    textAlign: 'center',
    paddingHorizontal: Spacing.md,
  },
  cta: {
    borderRadius: Radii.full,
    minHeight: 52,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  ctaText: {
    ...Typography.labelLg,
  },
});
