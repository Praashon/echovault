import React from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { COLORS } from '@/constants/theme';
import { useApp } from '@/context/AppContext';

interface NSFWToggleProps {
  onPress: () => void;
  compact?: boolean;
}

const AnimatedView = Animated.createAnimatedComponent(View);

function FlameIcon() {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2C8.5 6 4 9 4 14C4 18.4183 7.58172 22 12 22C16.4183 22 20 18.4183 20 14C20 9 15.5 6 12 2Z"
        fill={COLORS.crimsonGlow}
        stroke={COLORS.roseGold}
        strokeWidth={1.5}
      />
      <Path
        d="M12 12C10.5 14 9 15 9 17C9 18.6569 10.3431 20 12 20C13.6569 20 15 18.6569 15 17C15 15 13.5 14 12 12Z"
        fill={COLORS.roseGold}
      />
    </Svg>
  );
}

export function NSFWToggle({ onPress, compact = false }: NSFWToggleProps) {
  const { settings } = useApp();
  const isOn = settings.nsfwMode && settings.ageVerified;

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: withTiming(
      isOn ? COLORS.crimsonGlow : 'rgba(255, 255, 255, 0.1)',
      { duration: 200 }
    ),
  }));

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: withSpring(isOn ? 22 : 2, {
          damping: 15,
          stiffness: 200,
        }),
      },
    ],
    backgroundColor: withTiming(isOn ? COLORS.roseGold : COLORS.textSecondary, {
      duration: 200,
    }),
  }));

  const handlePress = () => {
    if (settings.hapticFeedback > 0 && Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    onPress();
  };

  if (compact) {
    return (
      <Pressable onPress={handlePress} style={styles.compactContainer}>
        <FlameIcon />
        <AnimatedView style={[styles.trackSmall, trackStyle]}>
          <AnimatedView style={[styles.thumbSmall, thumbStyle]} />
        </AnimatedView>
      </Pressable>
    );
  }

  return (
    <Pressable onPress={handlePress} style={styles.container}>
      <Text style={styles.label}>NSFW Mode</Text>
      <View style={styles.toggleRow}>
        <FlameIcon />
        <AnimatedView style={[styles.track, trackStyle]}>
          <AnimatedView style={[styles.thumb, thumbStyle]} />
        </AnimatedView>
        <Text style={[styles.status, isOn && styles.statusActive]}>
          {isOn ? 'ON' : 'OFF'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.glassWhite,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(201, 168, 124, 0.2)',
  },
  compactContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(10, 10, 10, 0.7)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(201, 168, 124, 0.3)',
  },
  label: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  track: {
    width: 48,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
  },
  trackSmall: {
    width: 40,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
  },
  thumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  thumbSmall: {
    width: 18,
    height: 18,
    borderRadius: 9,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 3,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  status: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    width: 24,
  },
  statusActive: {
    color: COLORS.roseGold,
  },
});
