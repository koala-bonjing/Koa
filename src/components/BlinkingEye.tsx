import React, { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, G, Path } from 'react-native-svg';

import { useKoaTheme } from '@/theme/ThemeContext';

interface BlinkingEyeProps {
  width?: number;
  height?: number;
  color?: string;
  irisColor?: string;
  animate?: boolean;
  /** Optional soft breathing halo for the Eye Break focus screen. */
  showHalo?: boolean;
}

export function BlinkingEye({
  width = 120,
  height = 72,
  color,
  irisColor,
  animate = true,
  showHalo = false,
}: BlinkingEyeProps) {
  const { colors } = useKoaTheme();
  const lidScaleY = useSharedValue(1);
  const haloScale = useSharedValue(0.92);
  const haloOpacity = useSharedValue(0.45);

  const stroke = color ?? colors.onSurface;
  const accent = irisColor ?? colors.tertiary;

  useEffect(() => {
    if (!animate) return;
    let active = true;

    AccessibilityInfo.isReduceMotionEnabled().then((reduceMotion) => {
      if (!active || reduceMotion) return;

      // Natural calm blink cycle matching the Stitch Floating Blink Reminder Pill
      lidScaleY.value = withRepeat(
        withSequence(
          withDelay(1900, withTiming(0.08, { duration: 170, easing: Easing.inOut(Easing.ease) })),
          withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) }),
          withDelay(1300, withTiming(1, { duration: 100 }))
        ),
        -1,
        false
      );

      if (showHalo) {
        haloScale.value = withRepeat(
          withSequence(
            withTiming(1.16, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
            withTiming(0.92, { duration: 2600, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          false
        );
        haloOpacity.value = withRepeat(
          withSequence(
            withTiming(0.85, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
            withTiming(0.35, { duration: 2600, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          false
        );
      }
    });

    return () => {
      active = false;
    };
  }, [animate, haloOpacity, haloScale, lidScaleY, showHalo]);

  const lidStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: lidScaleY.value }],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    transform: [{ scale: haloScale.value }],
    opacity: haloOpacity.value,
  }));

  return (
    <View style={[styles.wrap, { width, height }]}>
      {showHalo ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.halo,
            {
              width: width * 1.35,
              height: width * 0.9,
              backgroundColor: colors.glowEye,
            },
            haloStyle,
          ]}
        />
      ) : null}

      <Animated.View style={lidStyle}>
        <Svg width={width} height={height} viewBox="0 0 80 48" fill="none">
          <Defs>
            <ClipPath id="koaEyeClip">
              <Path d="M40 8C23 8 9.6 17.2 5 24C9.6 30.8 23 40 40 40C57 40 70.4 30.8 75 24C70.4 17.2 57 8 40 8Z" />
            </ClipPath>
          </Defs>
          <Path
            d="M40 8C23 8 9.6 17.2 5 24C9.6 30.8 23 40 40 40C57 40 70.4 30.8 75 24C70.4 17.2 57 8 40 8Z"
            stroke={stroke}
            strokeWidth={3.6}
            strokeLinejoin="round"
          />
          <G clipPath="url(#koaEyeClip)">
            <Circle cx={40} cy={24} r={13} stroke={stroke} strokeWidth={3.2} />
            <Circle cx={40} cy={24} r={6.5} fill={accent} />
            <Circle cx={37} cy={20.5} r={2.2} fill={colors.surfaceLowest} />
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    borderRadius: 9999,
  },
});
