import React, { useEffect } from 'react';
import { View, Pressable, StyleSheet, Platform } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { COLORS } from '@/constants/theme';
import { useApp } from '@/context/AppContext';

interface GlowingSnapButtonProps {
  onPress: () => void;
  isFocusing?: boolean;
  isCapturing?: boolean;
  disabled?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function GlowingSnapButton({
  onPress,
  isFocusing = false,
  isCapturing = false,
  disabled = false,
}: GlowingSnapButtonProps) {
  const { settings } = useApp();
  const pulseScale = useSharedValue(1);
  const glowOpacity = useSharedValue(0.5);
  const ringScale = useSharedValue(1);
  const innerScale = useSharedValue(1);

  // Throbbing pulse animation
  useEffect(() => {
    const duration = isFocusing ? 300 : 800;

    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.15, { duration, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    glowOpacity.value = withRepeat(
      withSequence(
        withTiming(0.8, { duration, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.4, { duration, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    ringScale.value = withRepeat(
      withSequence(
        withTiming(1.1, { duration: duration * 1.2, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: duration * 1.2, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [isFocusing]);

  // Capture animation
  useEffect(() => {
    if (isCapturing) {
      innerScale.value = withSequence(
        withTiming(0.8, { duration: 100 }),
        withSpring(1, { damping: 10, stiffness: 100 })
      );
    }
  }, [isCapturing]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: glowOpacity.value,
  }));

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
  }));

  const innerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: innerScale.value }],
  }));

  const handlePress = () => {
    if (disabled) return;

    if (settings.hapticFeedback > 0 && Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }
    onPress();
  };

  return (
    <View style={styles.container}>
      {/* Outer glow pulse */}
      <Animated.View style={[styles.glowOuter, pulseStyle]}>
        <Svg width={120} height={120} viewBox="0 0 120 120">
          <Defs>
            <RadialGradient id="glowGrad" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor={COLORS.roseGold} stopOpacity="0.4" />
              <Stop offset="50%" stopColor={COLORS.glowPink} stopOpacity="0.2" />
              <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="60" cy="60" r="60" fill="url(#glowGrad)" />
        </Svg>
      </Animated.View>

      {/* Ring */}
      <Animated.View style={[styles.ring, ringStyle]}>
        <View style={styles.ringInner} />
      </Animated.View>

      {/* Button */}
      <AnimatedPressable
        onPress={handlePress}
        disabled={disabled}
        style={[styles.button, innerStyle]}
      >
        <View style={styles.buttonInner}>
          <View style={styles.buttonCore} />
        </View>
      </AnimatedPressable>

      {/* Center dot */}
      <View style={styles.centerDot} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 100,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowOuter: {
    position: 'absolute',
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: 85,
    height: 85,
    borderRadius: 42.5,
    borderWidth: 2,
    borderColor: COLORS.roseGold,
    opacity: 0.6,
  },
  ringInner: {
    flex: 1,
    borderRadius: 40,
    borderWidth: 1,
    borderColor: 'rgba(201, 168, 124, 0.3)',
    margin: 4,
  },
  button: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: COLORS.obsidian,
    borderWidth: 3,
    borderColor: COLORS.roseGold,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: COLORS.roseGold,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 15,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  buttonInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonCore: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: `linear-gradient(135deg, ${COLORS.roseGold}, ${COLORS.glowPink})`,
    opacity: 0.9,
  },
  centerDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.textPrimary,
    opacity: 0.9,
  },
});
