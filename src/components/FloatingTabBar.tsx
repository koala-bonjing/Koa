import React, { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { useKoaTheme } from '@/theme/ThemeContext';
import { FontFamily, Radii } from '@/theme/tokens';

export interface FloatingTabBarProps {
  state: {
    index: number;
    routes: { key: string; name: string }[];
  };
  emitter: {
    emit: (event: {
      type: 'tabPress';
      target: string;
      canPreventDefault: true;
    }) => { defaultPrevented: boolean };
  };
  navigateToTab: (routeKey: string) => void;
}

const TAB_META: Record<
  string,
  {
    label: string;
    icon: React.ComponentProps<typeof Ionicons>['name'];
    iconActive: React.ComponentProps<typeof Ionicons>['name'];
  }
> = {
  index: { label: 'Home', icon: 'home-outline', iconActive: 'home' },
  water: { label: 'Water', icon: 'water-outline', iconActive: 'water' },
  stats: { label: 'Stats', icon: 'bar-chart-outline', iconActive: 'bar-chart' },
  settings: { label: 'Settings', icon: 'settings-outline', iconActive: 'settings' },
};

const PILL_SPRING = { damping: 14, stiffness: 250, mass: 0.78 };
const BAR_PADDING = 6;

function TabIcon({
  name,
  color,
  focused,
}: {
  name: React.ComponentProps<typeof Ionicons>['name'];
  color: string;
  focused: boolean;
}) {
  const scale = useSharedValue(1);

  useEffect(() => {
    if (focused) {
      scale.set(
        withSequence(
          withTiming(0.88, { duration: 70 }),
          withSpring(1.12, { damping: 10, stiffness: 320, mass: 0.55 }),
          withSpring(1, { damping: 14, stiffness: 260, mass: 0.6 })
        )
      );
    } else {
      scale.set(withTiming(1, { duration: 120 }));
    }
  }, [focused, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animStyle}>
      <Ionicons name={name} size={21} color={color} />
    </Animated.View>
  );
}

/**
 * Custom centered floating glass tab bar with a bouncy spring-sliding active pill
 * and zero Android elevation shadow bleed.
 */
export function FloatingTabBar({ state, emitter, navigateToTab }: FloatingTabBarProps) {
  const { colors, isDark } = useKoaTheme();
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(0);

  const count = state.routes.length;
  const tabWidth = barWidth > 0 ? (barWidth - BAR_PADDING * 2) / count : 0;
  const indicatorX = useSharedValue(0);

  useEffect(() => {
    if (tabWidth > 0) {
      indicatorX.set(withSpring(state.index * tabWidth, PILL_SPRING));
    }
  }, [indicatorX, state.index, tabWidth]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

  const handleLayout = (e: LayoutChangeEvent) => {
    setBarWidth(e.nativeEvent.layout.width);
  };

  const bottomOffset = Math.max(insets.bottom, Platform.OS === 'ios' ? 16 : 12);

  return (
    <View pointerEvents="box-none" style={[styles.host, { bottom: bottomOffset }]}>
      <View
        onLayout={handleLayout}
        style={[
          styles.bar,
          {
            backgroundColor: isDark ? 'rgba(12, 26, 48, 0.88)' : 'rgba(255, 255, 255, 0.88)',
            borderColor: colors.glassBorder,
            shadowColor: colors.shadowColor,
          },
        ]}
      >
        {/* Bouncy sliding active highlight pill */}
        {tabWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.activePill,
              {
                width: tabWidth,
                left: BAR_PADDING,
                top: BAR_PADDING,
                bottom: BAR_PADDING,
                backgroundColor: isDark
                  ? 'rgba(122, 176, 255, 0.20)'
                  : 'rgba(0, 88, 190, 0.11)',
              },
              pillStyle,
            ]}
          />
        ) : null}

        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const meta = TAB_META[route.name] ?? {
            label: route.name,
            icon: 'ellipse-outline' as const,
            iconActive: 'ellipse' as const,
          };
          const color = isFocused ? colors.primary : colors.onSurfaceVariant;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              Haptics.selectionAsync();
              navigateToTab(route.key);
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={meta.label}
              onPress={onPress}
              style={styles.tabItem}
            >
              <TabIcon
                name={isFocused ? meta.iconActive : meta.icon}
                color={color}
                focused={isFocused}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.label,
                  {
                    color,
                    fontFamily: isFocused ? FontFamily.semibold : FontFamily.medium,
                  },
                ]}
              >
                {meta.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  bar: {
    width: '100%',
    height: 66,
    padding: BAR_PADDING,
    borderRadius: Radii.full,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.14,
        shadowRadius: 22,
      },
      android: {
        elevation: 0,
      },
    }),
  },
  activePill: {
    position: 'absolute',
    borderRadius: Radii.full,
  },
  tabItem: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  label: {
    fontSize: 11,
    lineHeight: 13,
    letterSpacing: 0.05,
  },
});
