// EchoVault Luxury Theme - Velvet Box Aesthetic
export const COLORS = {
  // Primary gradients
  obsidian: '#0A0A0A',
  midnightCrimson: '#1A0505',
  deepVelvet: '#120808',

  // Accent colors
  roseGold: '#C9A87C',
  crimsonGlow: '#8B2942',
  goldenSilk: '#D4AF37',

  // UI colors
  veilWhite: 'rgba(255, 255, 255, 0.08)',
  glassWhite: 'rgba(255, 255, 255, 0.12)',
  textPrimary: '#F5F0E8',
  textSecondary: 'rgba(245, 240, 232, 0.6)',
  textMuted: 'rgba(245, 240, 232, 0.4)',

  // Glow effects
  glowPink: '#FF6B9D',
  glowGold: '#FFD700',
  glowRune: '#E8B4B8',

  // Status
  success: '#4CAF50',
  warning: '#FF9800',
  error: '#F44336',
};

export const GRADIENTS = {
  velvetBox: [COLORS.obsidian, COLORS.midnightCrimson, COLORS.deepVelvet],
  silkVeil: ['rgba(201, 168, 124, 0.1)', 'rgba(139, 41, 66, 0.1)', 'rgba(18, 8, 8, 0.3)'],
  glowOrb: ['#FF6B9D', '#C9A87C', '#FFD700'],
  runeGlow: ['#E8B4B8', '#C9A87C', '#8B2942'],
};

export const FONTS = {
  // Serif for riddles (elegant, mysterious)
  riddleFamily: 'PlayfairDisplay_400Regular',
  riddleFamilyBold: 'PlayfairDisplay_700Bold',
  // Sans-serif for UI controls
  uiFamily: 'PlusJakartaSans_400Regular',
  uiFamilyMedium: 'PlusJakartaSans_500Medium',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BORDER_RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const SHADOWS = {
  glow: {
    shadowColor: COLORS.roseGold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
    elevation: 10,
  },
  crimsonGlow: {
    shadowColor: COLORS.crimsonGlow,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 15,
  },
};

// Animation timings
export const TIMING = {
  heartbeatBPM: 60,
  heartbeatInterval: 1000, // 60 BPM = 1 beat per second
  pulseSpeed: 800,
  revealSpeed: 2000,
  letterRevealDelay: 50,
};

// Rune characters for encryption effect
export const RUNE_CHARS = [
  'ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ',
  'ᛁ', 'ᛃ', 'ᛇ', 'ᛈ', 'ᛉ', 'ᛊ', 'ᛏ', 'ᛒ', 'ᛖ', 'ᛗ',
  'ᛚ', 'ᛜ', 'ᛞ', 'ᛟ', 'ᚪ', 'ᚫ', 'ᚣ', 'ᛠ', 'ᛡ', 'ᛢ'
];
