/**
 * Koa Wellness — Single Source of Truth Design Tokens
 * Derived from Stitch project: Mindful Koa Wellness App (11087917526197544789)
 * Uses Inter font family, soft feathered ambient gradients, and clean translucent glass.
 */

export const FontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const Palette = {
  accent: '#3B82F6',
  backdropBlue: '#DCEBFF',
  backdropLavender: '#EAE4FF',
  backdropMint: '#DDF9EE',
  backdropDarkBlue: '#08182E',
  backdropDarkLavender: '#151633',
  backdropDarkMint: '#092226',
} as const;

export const Colors = {
  light: {
    primary: '#0058BE',
    onPrimary: '#FFFFFF',
    primaryContainer: '#2170E4',
    onPrimaryContainer: '#FEFCFF',
    secondary: '#6B38D4',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#8455EF',
    onSecondaryContainer: '#FFFBFF',
    tertiary: '#006949',
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#00855D',
    onTertiaryContainer: '#F5FFF7',
    error: '#BA1A1A',
    onError: '#FFFFFF',
    errorContainer: '#FFDAD6',
    onErrorContainer: '#93000A',
    background: '#ECF2FF',
    onBackground: '#0B1C30',
    surface: '#F4F8FF',
    surfaceDim: '#CBDBF5',
    surfaceLowest: '#FFFFFF',
    surfaceLow: 'rgba(11, 28, 48, 0.05)',
    surfaceContainer: '#E5EEFF',
    surfaceHigh: 'rgba(0, 88, 190, 0.10)',
    surfaceHighest: '#D3E4FE',
    onSurface: '#0B1C30',
    onSurfaceVariant: '#4B5568',
    outline: '#727785',
    outlineVariant: 'rgba(11, 28, 48, 0.12)',
    // Slightly richer glows so frosted blur visibly refracts color behind glass cards
    backdrop: ['#E2EDFF', '#ECE5FF', '#DEF6EE'] as const,
    orbPrimaryHex: '#3B82F6',
    orbSecondaryHex: '#8B5CF6',
    orbTertiaryHex: '#10B981',
    orbOpacity: 0.36,
    // True frosted glass tint (let BlurView refraction shine through!)
    glassFill: 'rgba(255, 255, 255, 0.30)',
    glassHeroFill: 'rgba(255, 255, 255, 0.42)',
    glassSubtleFill: 'rgba(255, 255, 255, 0.22)',
    glassSolidFallback: 'rgba(255, 255, 255, 0.82)',
    glassBorder: 'rgba(255, 255, 255, 0.72)',
    glassInnerBorder: 'rgba(255, 255, 255, 0.35)',
    glassRimTop: 'rgba(255, 255, 255, 0.38)',
    glassRimBottom: 'rgba(255, 255, 255, 0.00)',
    glassSubtleBorder: 'rgba(11, 28, 48, 0.08)',
    tabBarFill: 'rgba(255, 255, 255, 0.72)',
    tabBarSolidFallback: 'rgba(255, 255, 255, 0.88)',
    shadowColor: '#0F2A56',
    track: 'rgba(11, 28, 48, 0.09)',
    imageOutline: 'rgba(0, 0, 0, 0.08)',
    glowEye: 'rgba(0, 165, 116, 0.16)',
    glowWater: 'rgba(0, 88, 190, 0.14)',
    segmentActiveBg: '#FFFFFF',
    segmentActiveText: '#0B1C30',
  },
  dark: {
    primary: '#7AB0FF',
    onPrimary: '#002252',
    primaryContainer: '#2170E4',
    onPrimaryContainer: '#EAF2FF',
    secondary: '#C9B3FF',
    onSecondary: '#2F0074',
    secondaryContainer: '#571BC1',
    onSecondaryContainer: '#E2D6FF',
    tertiary: '#45DFA4',
    onTertiary: '#003825',
    tertiaryContainer: '#00A574',
    onTertiaryContainer: '#002316',
    error: '#FFB4AB',
    onError: '#690005',
    errorContainer: '#93000A',
    onErrorContainer: '#FFDAD6',
    background: '#031224',
    onBackground: '#DCE9FF',
    surface: '#031224',
    surfaceDim: '#031224',
    surfaceLowest: '#08182C',
    surfaceLow: 'rgba(255, 255, 255, 0.07)',
    surfaceContainer: '#102034',
    surfaceHigh: 'rgba(122, 176, 255, 0.16)',
    surfaceHighest: '#26364A',
    onSurface: '#EAF2FF',
    onSurfaceVariant: '#9EB0CC',
    outline: '#8C909F',
    outlineVariant: 'rgba(255, 255, 255, 0.12)',
    // Deep luminous midnight backdrop + soft radial glows
    backdrop: ['#041326', '#0D1430', '#051F24'] as const,
    orbPrimaryHex: '#2563EB',
    orbSecondaryHex: '#7C3AED',
    orbTertiaryHex: '#10B981',
    orbOpacity: 0.34,
    // Dark Liquid Glass (lets blurred ambient glow show cleanly)
    glassFill: 'rgba(18, 36, 62, 0.36)',
    glassHeroFill: 'rgba(26, 48, 82, 0.46)',
    glassSubtleFill: 'rgba(12, 24, 44, 0.28)',
    glassSolidFallback: 'rgba(14, 28, 48, 0.86)',
    glassBorder: 'rgba(211, 228, 254, 0.18)',
    glassInnerBorder: 'rgba(255, 255, 255, 0.08)',
    glassRimTop: 'rgba(255, 255, 255, 0.16)',
    glassRimBottom: 'rgba(255, 255, 255, 0.00)',
    glassSubtleBorder: 'rgba(211, 228, 254, 0.10)',
    tabBarFill: 'rgba(10, 24, 44, 0.72)',
    tabBarSolidFallback: 'rgba(10, 24, 44, 0.92)',
    shadowColor: '#000000',
    track: 'rgba(211, 228, 254, 0.12)',
    imageOutline: 'rgba(255, 255, 255, 0.12)',
    glowEye: 'rgba(69, 223, 164, 0.18)',
    glowWater: 'rgba(122, 176, 255, 0.20)',
    segmentActiveBg: 'rgba(211, 228, 254, 0.20)',
    segmentActiveText: '#FFFFFF',
  },
} as const;

export type ThemeMode = 'light' | 'dark';
export type ThemeColors = (typeof Colors)['light'] | (typeof Colors)['dark'];

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  section: 40,
  pageMargin: 16,
} as const;

/** Concentric radii: innerRadius = outerRadius - padding */
export const Radii = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  xxl: 28,
  hero: 30,
  full: 9999,
} as const;

export const Typography = {
  displayLg: {
    fontFamily: FontFamily.bold,
    fontSize: 42,
    lineHeight: 46,
    letterSpacing: -1.2,
  },
  displayLgMobile: {
    fontFamily: FontFamily.bold,
    fontSize: 33,
    lineHeight: 38,
    letterSpacing: -0.8,
  },
  headlineLg: {
    fontFamily: FontFamily.bold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.6,
  },
  headlineMd: {
    fontFamily: FontFamily.semibold,
    fontSize: 21,
    lineHeight: 27,
    letterSpacing: -0.35,
  },
  titleMd: {
    fontFamily: FontFamily.semibold,
    fontSize: 16,
    lineHeight: 21,
    letterSpacing: -0.2,
  },
  bodyMd: {
    fontFamily: FontFamily.regular,
    fontSize: 15,
    lineHeight: 21,
    letterSpacing: -0.05,
  },
  bodySm: {
    fontFamily: FontFamily.regular,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0,
  },
  labelLg: {
    fontFamily: FontFamily.semibold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.1,
  },
  labelSm: {
    fontFamily: FontFamily.medium,
    fontSize: 12,
    lineHeight: 15,
    letterSpacing: 0.05,
  },
  tabular: {
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
  },
} as const;

export const Motion = {
  pressScale: 0.96,
  stateChangeMs: 140,
  surfaceEnterMs: 320,
  staggerMs: 65,
  blinkCycleMs: 3600,
  pressSpring: { damping: 22, stiffness: 420, mass: 0.6 },
  controlSpring: { damping: 24, stiffness: 320, mass: 0.7 },
  ringDurationMs: 560,
} as const;
