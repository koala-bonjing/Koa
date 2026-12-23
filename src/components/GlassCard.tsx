import React from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

import { useBlurTarget } from '@/components/ScreenBackdrop';
import { useKoaTheme } from '@/theme/ThemeContext';
import { Radii, Spacing } from '@/theme/tokens';

export type GlassVariant = 'default' | 'hero' | 'subtle';

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  variant?: GlassVariant;
  /** Force solid translucent fallback (e.g., for performance or accessibility). */
  solid?: boolean;
  intensity?: number;
  radius?: number;
}

/**
 * True cross-platform frosted Liquid Glass:
 * - iOS: native UIVisualEffectView via BlurView.
 * - Android 12+ (SDK 31+): real GPU Dimezis BlurView targeting ScreenBackdrop's BlurTargetView.
 * - Android < 31 (or solid={true}): clean translucent frost fallback.
 * Note: elevation stays 0 on Android so shadow planes never bleed through rgba glass.
 */
export function GlassCard({
  children,
  style,
  contentStyle,
  variant = 'default',
  solid = false,
  intensity,
  radius,
}: GlassCardProps) {
  const { colors, isDark } = useKoaTheme();
  const blurTargetRef = useBlurTarget();

  const canAndroidBlur = Platform.OS === 'android' && Platform.Version >= 31 && Boolean(blurTargetRef);
  const canBlur = !solid && (Platform.OS === 'ios' || Platform.OS === 'web' || canAndroidBlur);

  const resolvedRadius = radius ?? (variant === 'hero' ? Radii.hero : Radii.xl);
  const resolvedIntensity =
    intensity ??
    (Platform.OS === 'android'
      ? variant === 'hero'
        ? 52
        : 40
      : variant === 'hero'
        ? 62
        : 46);

  const bgFill = canBlur
    ? variant === 'hero'
      ? colors.glassHeroFill
      : variant === 'subtle'
        ? colors.glassSubtleFill
        : colors.glassFill
    : colors.glassSolidFallback;

  return (
    <View
      style={[
        styles.outer,
        variant === 'hero' && styles.heroShadow,
        variant === 'subtle' && styles.subtleShadow,
        {
          borderRadius: resolvedRadius,
          borderColor: colors.glassBorder,
          shadowColor: colors.shadowColor,
          backgroundColor: bgFill,
        },
        style,
      ]}
    >
      {canBlur ? (
        <BlurView
          blurTarget={Platform.OS === 'android' && blurTargetRef ? blurTargetRef : undefined}
          blurMethod={Platform.OS === 'android' ? 'dimezisBlurViewSdk31Plus' : undefined}
          intensity={resolvedIntensity}
          blurReductionFactor={Platform.OS === 'android' ? 6 : undefined}
          tint={isDark ? 'dark' : 'light'}
          style={[StyleSheet.absoluteFill, { borderRadius: resolvedRadius }]}
        />
      ) : null}

      {/* Delicate top glass specular highlight */}
      <LinearGradient
        pointerEvents="none"
        colors={[colors.glassRimTop, 'rgba(255,255,255,0)', colors.glassRimBottom]}
        locations={[0, 0.3, 1]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: resolvedRadius }]}
      />

      {/* Crisp hairline inner border */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.innerRim,
          {
            borderRadius: resolvedRadius,
            borderColor: colors.glassInnerBorder,
          },
        ]}
      />

      <View style={[styles.inner, contentStyle]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    overflow: 'hidden',
    borderWidth: 1,
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.08,
        shadowRadius: 20,
      },
      android: {
        elevation: 0,
      },
    }),
  },
  heroShadow: {
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.12,
        shadowRadius: 24,
      },
      android: {
        elevation: 0,
      },
    }),
  },
  subtleShadow: {
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
      },
      android: {
        elevation: 0,
      },
    }),
  },
  innerRim: {
    borderWidth: StyleSheet.hairlineWidth,
  },
  inner: {
    padding: Spacing.md,
  },
});
