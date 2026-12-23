import React, { createContext, useContext, useEffect, useRef, type ComponentRef } from 'react';
import { StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import { BlurTargetView, BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';

import { PressableScale } from '@/components/PressableScale';
import { useKoaTheme } from '@/theme/ThemeContext';
import { Radii, Spacing, Typography } from '@/theme/tokens';

type BlurTargetRef = React.RefObject<ComponentRef<typeof View> | null>;

const BlurTargetContext = createContext<BlurTargetRef | null>(null);

export function useBlurTarget() {
  return useContext(BlurTargetContext);
}

interface ScreenBackdropProps {
  children: React.ReactNode;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
}

const SoftGlowOrb = React.memo(function SoftGlowOrb({
  color,
  opacity,
  size,
  id,
}: {
  color: string;
  opacity: number;
  size: number;
  id: string;
}) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor={color} stopOpacity={opacity} />
          <Stop offset="48%" stopColor={color} stopOpacity={opacity * 0.48} />
          <Stop offset="100%" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width={size} height={size} fill={`url(#${id})`} />
    </Svg>
  );
});

const AmbientBackdropContent = React.memo(function AmbientBackdropContent({
  backdrop,
  orbPrimaryHex,
  orbSecondaryHex,
  orbTertiaryHex,
  orbOpacity,
}: {
  backdrop: readonly [string, string, string];
  orbPrimaryHex: string;
  orbSecondaryHex: string;
  orbTertiaryHex: string;
  orbOpacity: number;
}) {
  return (
    <>
      <LinearGradient
        colors={[...backdrop]}
        start={{ x: 0.05, y: 0 }}
        end={{ x: 0.95, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.orbTopRight}>
        <SoftGlowOrb id="orbBlue" color={orbPrimaryHex} opacity={orbOpacity} size={300} />
      </View>
      <View style={styles.orbMidLeft}>
        <SoftGlowOrb id="orbLavender" color={orbSecondaryHex} opacity={orbOpacity} size={290} />
      </View>
      <View style={styles.orbBottomRight}>
        <SoftGlowOrb
          id="orbMint"
          color={orbTertiaryHex}
          opacity={orbOpacity * 0.92}
          size={280}
        />
      </View>
    </>
  );
});

/**
 * Ambient luminous canvas wrapped in BlurTargetView (Android SDK 31+ real blur target).
 * Kept static while scrolling so Android BlurView cards stay silky 60fps instead of
 * re-blurring moving SVG gradients every single frame.
 */
export function ScreenBackdrop({ children, edges = ['top'] }: ScreenBackdropProps) {
  const { colors } = useKoaTheme();
  const blurTargetRef = useRef<ComponentRef<typeof View> | null>(null);

  return (
    <View style={styles.flex}>
      <BlurTargetView
        ref={blurTargetRef}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      >
        <AmbientBackdropContent
          backdrop={colors.backdrop}
          orbPrimaryHex={colors.orbPrimaryHex}
          orbSecondaryHex={colors.orbSecondaryHex}
          orbTertiaryHex={colors.orbTertiaryHex}
          orbOpacity={colors.orbOpacity}
        />
      </BlurTargetView>

      <BlurTargetContext.Provider value={blurTargetRef}>
        <SafeAreaView edges={edges} style={styles.flex}>
          {children}
        </SafeAreaView>
      </BlurTargetContext.Provider>
    </View>
  );
}

interface ScreenHeaderProps {
  eyebrow?: string;
  title: string;
  leftAction?: React.ReactNode;
  rightAction?: React.ReactNode;
}

export function ScreenHeader({ eyebrow, title, leftAction, rightAction }: ScreenHeaderProps) {
  const { colors, isDark, toggleMode } = useKoaTheme();
  const blurTargetRef = useBlurTarget();
  const iconRot = useSharedValue(isDark ? 1 : 0);

  useEffect(() => {
    iconRot.value = withTiming(isDark ? 1 : 0, {
      duration: 280,
      easing: Easing.out(Easing.cubic),
    });
  }, [iconRot, isDark]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${iconRot.value * 180}deg` }],
  }));

  const handleToggle = (e: GestureResponderEvent) => {
    const { pageX, pageY } = e.nativeEvent;
    toggleMode(pageX && pageY ? { x: pageX, y: pageY } : undefined);
  };

  return (
    <View style={styles.header}>
      <View style={styles.headerLeft}>
        {leftAction}
        <View>
          {eyebrow ? (
            <Text style={[styles.eyebrow, { color: colors.onSurfaceVariant }]}>{eyebrow}</Text>
          ) : null}
          <Text style={[styles.title, { color: colors.onSurface }]}>{title}</Text>
        </View>
      </View>

      <View style={styles.headerRight}>
        {rightAction}
        <PressableScale
          onPress={handleToggle}
          haptic="selection"
          activeScale={0.95}
          accessibilityRole="button"
          accessibilityLabel={`Switch to ${isDark ? 'light' : 'dark'} mode`}
          hitSlop={6}
          style={[
            styles.iconBtn,
            {
              backgroundColor: colors.glassFill,
              borderColor: colors.glassBorder,
            },
          ]}
        >
          {blurTargetRef ? (
            <BlurView
              blurTarget={blurTargetRef}
              blurMethod="dimezisBlurViewSdk31Plus"
              intensity={38}
              blurReductionFactor={6}
              tint={isDark ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          <Animated.View style={iconStyle}>
            <Ionicons
              name={isDark ? 'sunny' : 'moon'}
              size={18}
              color={isDark ? colors.tertiary : colors.primary}
            />
          </Animated.View>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  orbTopRight: {
    position: 'absolute',
    top: -60,
    right: -60,
  },
  orbMidLeft: {
    position: 'absolute',
    top: 200,
    left: -95,
  },
  orbBottomRight: {
    position: 'absolute',
    bottom: -20,
    right: -65,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.pageMargin,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  eyebrow: {
    ...Typography.labelSm,
    marginBottom: 1,
  },
  title: {
    ...Typography.headlineLg,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.full,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
