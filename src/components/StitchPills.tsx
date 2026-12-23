import React, { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  SlideInUp,
  SlideOutUp,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Mask, Path, Rect } from 'react-native-svg';

import { useKoaTheme } from '@/theme/ThemeContext';
import { Radii } from '@/theme/tokens';

/**
 * Exact Stitch port: Floating Blink Reminder Pill eye SVG
 * Almond outline + clipped iris ring + notched pupil, slow blinking lid + drifting iris.
 */
export function StitchBlinkEyeIcon({
  width = 48,
  height = 29,
  color,
  animate = true,
}: {
  width?: number;
  height?: number;
  color?: string;
  animate?: boolean;
}) {
  const { colors } = useKoaTheme();
  const stroke = color ?? colors.onSurface;
  const lidScaleY = useSharedValue(1);
  const irisX = useSharedValue(0);

  useEffect(() => {
    if (!animate) return;
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (!active || reduceMotion) return;

      // Matches Stitch @keyframes glassEyeBlink (3.8s cycle)
      lidScaleY.set(
        withRepeat(
          withSequence(
            withDelay(1550, withTiming(0.06, { duration: 190, easing: Easing.inOut(Easing.ease) })),
            withTiming(1, { duration: 220, easing: Easing.inOut(Easing.ease) }),
            withDelay(1800, withTiming(1, { duration: 40 }))
          ),
          -1,
          false
        )
      );

      // Gentle gaze drift mirroring @keyframes glassEyeMove
      irisX.set(
        withRepeat(
          withSequence(
            withDelay(800, withTiming(-3.2, { duration: 550, easing: Easing.inOut(Easing.ease) })),
            withDelay(600, withTiming(3.2, { duration: 750, easing: Easing.inOut(Easing.ease) })),
            withDelay(600, withTiming(0, { duration: 550, easing: Easing.inOut(Easing.ease) }))
          ),
          -1,
          false
        )
      );
    });
    return () => {
      active = false;
    };
  }, [animate, irisX, lidScaleY]);

  const lidStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: lidScaleY.value }],
  }));

  return (
    <Animated.View style={[{ width, height }, styles.center, lidStyle]}>
      <Svg width={width} height={height} viewBox="0 0 40 24" fill="none">
        <Defs>
          <ClipPath id="stitch-eye-clip">
            <Path d="M20 4C11.5 4 4.8 8.6 2.5 12C4.8 15.4 11.5 20 20 20C28.5 20 35.2 15.4 37.5 12C35.2 8.6 28.5 4 20 4Z" />
          </ClipPath>
          <Mask id="stitch-pupil-mask">
            <Rect x="0" y="0" width="40" height="24" fill="white" />
            <Circle cx="18.2" cy="10.2" r="1.45" fill="black" />
          </Mask>
        </Defs>
        <Path
          d="M20 4C11.5 4 4.8 8.6 2.5 12C4.8 15.4 11.5 20 20 20C28.5 20 35.2 15.4 37.5 12C35.2 8.6 28.5 4 20 4Z"
          stroke={stroke}
          strokeWidth={2.1}
          strokeLinejoin="round"
        />
        <G clipPath="url(#stitch-eye-clip)">
          <Circle cx="20" cy="12" r="7.4" stroke={stroke} strokeWidth={2.1} />
          <Circle cx="20" cy="12" r="4.1" fill={stroke} mask="url(#stitch-pupil-mask)" />
        </G>
      </Svg>
    </Animated.View>
  );
}

/**
 * Exact Stitch port: Floating Water Reminder Pill animated droplet
 * Squash-and-stretch spring bounce + rising/sloshing wave fill + landing ripple ring.
 */
export function StitchWaterDropIcon({
  width = 48,
  height = 29,
  color,
  animate = true,
}: {
  width?: number;
  height?: number;
  color?: string;
  animate?: boolean;
}) {
  const { colors, isDark } = useKoaTheme();
  const stroke = color ?? colors.onSurface;
  const specColor = isDark ? colors.background : '#FFFFFF';

  const dropY = useSharedValue(0);
  const dropScaleX = useSharedValue(1);
  const dropScaleY = useSharedValue(1);
  const rippleScale = useSharedValue(0.6);
  const rippleOpacity = useSharedValue(0);
  const pillY = useSharedValue(0);

  useEffect(() => {
    if (!animate) return;
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (!active || reduceMotion) return;

      // Exact squash-and-stretch bounce rhythm (2.8s loop from Stitch @keyframes dropSpringBounce)
      dropY.set(
        withRepeat(
          withSequence(
            withTiming(-3.5, { duration: 330, easing: Easing.out(Easing.cubic) }),
            withTiming(1.5, { duration: 330, easing: Easing.inOut(Easing.ease) }),
            withTiming(-1.8, { duration: 330, easing: Easing.inOut(Easing.ease) }),
            withTiming(0.6, { duration: 330, easing: Easing.inOut(Easing.ease) }),
            withTiming(0, { duration: 320, easing: Easing.out(Easing.ease) }),
            withDelay(1160, withTiming(0, { duration: 10 }))
          ),
          -1,
          false
        )
      );

      dropScaleX.set(
        withRepeat(
          withSequence(
            withTiming(0.93, { duration: 330 }),
            withTiming(1.12, { duration: 330 }),
            withTiming(0.96, { duration: 330 }),
            withTiming(1.03, { duration: 330 }),
            withTiming(1, { duration: 320 }),
            withDelay(1160, withTiming(1, { duration: 10 }))
          ),
          -1,
          false
        )
      );

      dropScaleY.set(
        withRepeat(
          withSequence(
            withTiming(1.09, { duration: 330 }),
            withTiming(0.87, { duration: 330 }),
            withTiming(1.05, { duration: 330 }),
            withTiming(0.97, { duration: 330 }),
            withTiming(1, { duration: 320 }),
            withDelay(1160, withTiming(1, { duration: 10 }))
          ),
          -1,
          false
        )
      );

      rippleScale.set(
        withRepeat(
          withSequence(
            withDelay(560, withTiming(0.85, { duration: 160 })),
            withTiming(1.45, { duration: 820, easing: Easing.out(Easing.ease) }),
            withDelay(1260, withTiming(0.6, { duration: 10 }))
          ),
          -1,
          false
        )
      );

      rippleOpacity.set(
        withRepeat(
          withSequence(
            withDelay(560, withTiming(0.65, { duration: 160 })),
            withTiming(0, { duration: 820, easing: Easing.out(Easing.ease) }),
            withDelay(1260, withTiming(0, { duration: 10 }))
          ),
          -1,
          false
        )
      );

      pillY.set(
        withRepeat(
          withSequence(
            withTiming(1.2, { duration: 670, easing: Easing.inOut(Easing.sin) }),
            withTiming(-0.8, { duration: 670, easing: Easing.inOut(Easing.sin) }),
            withTiming(0, { duration: 1460, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          false
        )
      );
    });
    return () => {
      active = false;
    };
  }, [animate, dropScaleX, dropScaleY, dropY, pillY, rippleOpacity, rippleScale]);

  const dropStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: dropY.value },
      { scaleX: dropScaleX.value },
      { scaleY: dropScaleY.value },
    ],
  }));

  const rippleStyle = useAnimatedStyle(() => ({
    opacity: rippleOpacity.value,
    transform: [{ scale: rippleScale.value }],
  }));

  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pillY.value }],
  }));

  return (
    <Animated.View style={[{ width, height }, styles.center, floatStyle]}>
      {/* Landing ripple ring underneath the droplet */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.center, rippleStyle]}>
        <Svg width={width} height={height} viewBox="0 0 40 24" fill="none">
          <Ellipse cx="20" cy="21" rx="6.5" ry="1.9" stroke={stroke} strokeWidth={1.25} />
        </Svg>
      </Animated.View>

      <Animated.View style={dropStyle}>
        <Svg width={width} height={height} viewBox="0 0 40 24" fill="none">
          <Defs>
            <ClipPath id="stitch-water-clip">
              <Path d="M20 3C20 3 13 10.4 13 14.8C13 18.7 16.1 21.5 20 21.5C23.9 21.5 27 18.7 27 14.8C27 10.4 20 3 20 3Z" />
            </ClipPath>
          </Defs>
          <G clipPath="url(#stitch-water-clip)">
            <Path
              d="M4 13.5C7.5 11.8 11 11.8 14.5 13.5C18 15.2 21.5 15.2 25 13.5C28.5 11.8 32 11.8 35.5 13.5V26H4V13.5Z"
              fill={stroke}
            />
          </G>
          <Path
            d="M20 3C20 3 13 10.4 13 14.8C13 18.7 16.1 21.5 20 21.5C23.9 21.5 27 18.7 27 14.8C27 10.4 20 3 20 3Z"
            stroke={stroke}
            strokeWidth={2.1}
            strokeLinejoin="round"
          />
          <Path
            d="M16.2 15.2C16.2 16.8 17.2 18.1 18.6 18.6"
            stroke={specColor}
            strokeWidth={1.5}
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

/**
 * In-app floating glass reminder pill matching the Stitch prototypes.
 * Auto-dismisses after ~4s. (Phase 4 moves this to Android WindowManager over other apps.)
 */
export function FloatingReminderPill({
  kind,
  onPress,
  onDismiss,
}: {
  kind: 'blink' | 'water' | null;
  onPress?: () => void;
  onDismiss: () => void;
}) {
  const { colors, isDark } = useKoaTheme();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!kind) return;
    const t = setTimeout(onDismiss, 4200);
    return () => clearTimeout(t);
  }, [kind, onDismiss]);

  if (!kind) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.overlayHost, { top: Math.max(insets.top + 8, 16) }]}
    >
      <Animated.View entering={SlideInUp.duration(260)} exiting={SlideOutUp.duration(200)}>
        <Pressable
          accessibilityRole="button"
          accessibilityLiveRegion="polite"
          accessibilityLabel={kind === 'blink' ? 'Blink reminder' : 'Drink water reminder'}
          onPress={onPress ?? onDismiss}
          style={[
            styles.pill,
            {
              backgroundColor: isDark ? 'rgba(20, 38, 66, 0.88)' : 'rgba(255, 255, 255, 0.88)',
              borderColor: colors.glassBorder,
            },
          ]}
        >
          {kind === 'blink' ? (
            <StitchBlinkEyeIcon width={46} height={28} color={colors.onSurface} />
          ) : (
            <StitchWaterDropIcon width={46} height={28} color={colors.primary} />
          )}
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayHost: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 1000,
  },
  pill: {
    borderRadius: Radii.full,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
