import React, { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useKoaTheme } from '@/theme/ThemeContext';
import { Motion } from '@/theme/tokens';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface ProgressRingProps {
  size: number;
  strokeWidth: number;
  /** Progress from 0 to 1. */
  progress: number;
  color?: string;
  trackColor?: string;
  glowColor?: string;
  durationMs?: number;
  children?: React.ReactNode;
}

export function ProgressRing({
  size,
  strokeWidth,
  progress,
  color,
  trackColor,
  glowColor,
  durationMs = Motion.ringDurationMs,
  children,
}: ProgressRingProps) {
  const { colors } = useKoaTheme();
  const clamped = Math.max(0, Math.min(1, progress));
  const animatedProgress = useSharedValue(clamped);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (!active) return;
      if (reduceMotion) {
        animatedProgress.value = clamped;
      } else {
        animatedProgress.value = withTiming(clamped, {
          duration: durationMs,
          easing: Easing.out(Easing.cubic),
        });
      }
    });
    return () => {
      active = false;
    };
  }, [animatedProgress, clamped, durationMs]);

  // Account for the outer glow stroke + safety margin so the circle NEVER clips on any edge.
  const glowPadding = glowColor ? 8 : 0;
  const maxStroke = strokeWidth + glowPadding;
  const radius = Math.max(1, (size - maxStroke) / 2 - 1);
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - animatedProgress.value),
  }));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={StyleSheet.absoluteFill}>
        {glowColor ? (
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={glowColor}
            strokeWidth={strokeWidth + glowPadding}
            fill="none"
          />
        ) : null}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={trackColor ?? colors.track}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <AnimatedCircle
          cx={center}
          cy={center}
          r={radius}
          stroke={color ?? colors.primary}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={animatedProps}
          strokeLinecap="round"
          rotation={-90}
          origin={`${center}, ${center}`}
          fill="none"
        />
      </Svg>
      <View style={styles.center}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
