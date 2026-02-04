import React, { ReactNode } from 'react';
import { View, StyleSheet, ViewStyle, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { COLORS, BORDER_RADIUS } from '@/constants/theme';

interface GlassmorphicCardProps {
  children: ReactNode;
  style?: ViewStyle;
  intensity?: number;
  borderGlow?: boolean;
}

export function GlassmorphicCard({
  children,
  style,
  intensity = 20,
  borderGlow = false,
}: GlassmorphicCardProps) {
  return (
    <View style={[styles.container, borderGlow && styles.borderGlow, style]}>
      {Platform.OS === 'ios' ? (
        <BlurView intensity={intensity} tint="dark" style={styles.blur}>
          <View style={styles.innerContent}>{children}</View>
        </BlurView>
      ) : (
        <View style={[styles.androidFallback, styles.innerContent]}>{children}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: BORDER_RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.glassWhite,
  },
  borderGlow: {
    borderColor: COLORS.roseGold,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.roseGold,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
      },
      android: {
        elevation: 5,
      },
    }),
  },
  blur: {
    flex: 1,
  },
  androidFallback: {
    backgroundColor: 'rgba(18, 8, 8, 0.85)',
  },
  innerContent: {
    flex: 1,
    backgroundColor: COLORS.veilWhite,
  },
});
