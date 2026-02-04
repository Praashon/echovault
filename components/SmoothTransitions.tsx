import React, { useEffect, useCallback } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSequence,
  withDelay,
  interpolate,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, Stop, Rect, Path } from 'react-native-svg';
import { COLORS } from '@/constants/theme';

const { width, height } = Dimensions.get('window');

// Fade to Obsidian transition
interface FadeToObsidianProps {
  isActive: boolean;
  duration?: number;
  onComplete?: () => void;
  reverse?: boolean;
}

export function FadeToObsidian({
  isActive,
  duration = 400,
  onComplete,
  reverse = false,
}: FadeToObsidianProps) {
  const opacity = useSharedValue(reverse ? 1 : 0);
  const scale = useSharedValue(reverse ? 1.05 : 1);

  const handleComplete = useCallback(() => {
    if (onComplete) onComplete();
  }, [onComplete]);

  useEffect(() => {
    if (isActive) {
      if (reverse) {
        // Fade out
        opacity.value = withTiming(0, {
          duration,
          easing: Easing.out(Easing.ease),
        });
        scale.value = withTiming(1, { duration });
      } else {
        // Fade in
        opacity.value = withSequence(
          withTiming(1, { duration, easing: Easing.in(Easing.ease) }),
          withDelay(100, withTiming(1, { duration: 0 }))
        );
        scale.value = withTiming(1.05, { duration });
      }

      // Call onComplete after transition
      setTimeout(() => {
        runOnJS(handleComplete)();
      }, duration + 100);
    }
  }, [isActive, reverse, duration]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  if (!isActive && opacity.value === 0) return null;

  return (
    <Animated.View style={[styles.fadeContainer, containerStyle]} pointerEvents="none">
      <LinearGradient
        colors={[
          'rgba(10, 10, 10, 0.95)',
          COLORS.obsidian,
          COLORS.midnightCrimson,
          COLORS.obsidian,
        ]}
        locations={[0, 0.3, 0.7, 1]}
        style={StyleSheet.absoluteFillObject}
      />
      {/* Subtle center glow */}
      <View style={styles.centerGlow}>
        <Svg width={200} height={200}>
          <Defs>
            <RadialGradient id="fadeGlow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor={COLORS.roseGold} stopOpacity="0.15" />
              <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="200" height="200" fill="url(#fadeGlow)" />
        </Svg>
      </View>
    </Animated.View>
  );
}

// Silk Wipe transition
interface SilkWipeProps {
  isActive: boolean;
  direction?: 'left' | 'right' | 'up' | 'down';
  duration?: number;
  onComplete?: () => void;
}

export function SilkWipe({
  isActive,
  direction = 'right',
  duration = 600,
  onComplete,
}: SilkWipeProps) {
  const progress = useSharedValue(0);
  const shimmer = useSharedValue(0);

  const handleComplete = useCallback(() => {
    if (onComplete) onComplete();
  }, [onComplete]);

  useEffect(() => {
    if (isActive) {
      progress.value = withTiming(1, {
        duration,
        easing: Easing.bezier(0.4, 0, 0.2, 1),
      });

      shimmer.value = withSequence(
        withTiming(1, { duration: duration * 0.6 }),
        withTiming(0, { duration: duration * 0.4 })
      );

      setTimeout(() => {
        runOnJS(handleComplete)();
      }, duration);
    } else {
      progress.value = 0;
      shimmer.value = 0;
    }
  }, [isActive, duration]);

  const getTransform = useCallback(() => {
    'worklet';
    const prog = progress.value;

    switch (direction) {
      case 'left':
        return { translateX: interpolate(prog, [0, 1], [width, -width]) };
      case 'right':
        return { translateX: interpolate(prog, [0, 1], [-width, width]) };
      case 'up':
        return { translateY: interpolate(prog, [0, 1], [height, -height]) };
      case 'down':
        return { translateY: interpolate(prog, [0, 1], [-height, height]) };
    }
  }, [direction]);

  const containerStyle = useAnimatedStyle(() => {
    const transform = getTransform();
    return {
      transform: [transform],
    };
  });

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: shimmer.value * 0.5,
    transform: [
      { translateX: interpolate(shimmer.value, [0, 1], [-100, 100]) },
    ],
  }));

  if (!isActive && progress.value === 0) return null;

  return (
    <Animated.View style={[styles.silkWipeContainer, containerStyle]} pointerEvents="none">
      {/* Main silk layer */}
      <LinearGradient
        colors={[
          'rgba(201, 168, 124, 0.15)',
          'rgba(139, 41, 66, 0.1)',
          COLORS.obsidian,
          COLORS.obsidian,
        ]}
        locations={[0, 0.1, 0.3, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Shimmer highlight */}
      <Animated.View style={[styles.silkShimmer, shimmerStyle]}>
        <LinearGradient
          colors={[
            'transparent',
            'rgba(255, 255, 255, 0.15)',
            'transparent',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFillObject}
        />
      </Animated.View>

      {/* Fabric texture lines */}
      <View style={styles.fabricTexture}>
        {Array.from({ length: 20 }, (_, i) => (
          <View
            key={i}
            style={[
              styles.fabricLine,
              { top: i * (height / 20) },
              { opacity: 0.02 + (i % 2) * 0.02 },
            ]}
          />
        ))}
      </View>
    </Animated.View>
  );
}

// Smooth screen transition wrapper
interface ScreenTransitionProps {
  children: React.ReactNode;
  transitionType?: 'fade' | 'silk';
  isEntering?: boolean;
}

export function ScreenTransition({
  children,
  transitionType = 'fade',
  isEntering = true,
}: ScreenTransitionProps) {
  const opacity = useSharedValue(isEntering ? 0 : 1);
  const translateY = useSharedValue(isEntering ? 20 : 0);

  useEffect(() => {
    opacity.value = withTiming(isEntering ? 1 : 0, {
      duration: 300,
      easing: Easing.out(Easing.ease),
    });
    translateY.value = withTiming(isEntering ? 0 : -20, {
      duration: 300,
      easing: Easing.out(Easing.ease),
    });
  }, [isEntering]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View style={[styles.screenContainer, containerStyle]}>
      {children}
    </Animated.View>
  );
}

// Cross-fade for mood transitions
interface CrossFadeProps {
  fromChildren: React.ReactNode;
  toChildren: React.ReactNode;
  isTransitioning: boolean;
  duration?: number;
}

export function CrossFade({
  fromChildren,
  toChildren,
  isTransitioning,
  duration = 500,
}: CrossFadeProps) {
  const fromOpacity = useSharedValue(1);
  const toOpacity = useSharedValue(0);

  useEffect(() => {
    if (isTransitioning) {
      fromOpacity.value = withTiming(0, { duration, easing: Easing.inOut(Easing.ease) });
      toOpacity.value = withTiming(1, { duration, easing: Easing.inOut(Easing.ease) });
    }
  }, [isTransitioning, duration]);

  const fromStyle = useAnimatedStyle(() => ({
    opacity: fromOpacity.value,
  }));

  const toStyle = useAnimatedStyle(() => ({
    opacity: toOpacity.value,
  }));

  return (
    <View style={styles.crossFadeContainer}>
      <Animated.View style={[styles.crossFadeLayer, fromStyle]}>
        {fromChildren}
      </Animated.View>
      <Animated.View style={[styles.crossFadeLayer, toStyle]}>
        {toChildren}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fadeContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  centerGlow: {
    position: 'absolute',
    width: 200,
    height: 200,
  },
  silkWipeContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: width * 2,
    height: height,
    zIndex: 1000,
  },
  silkShimmer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 100,
    left: '20%',
  },
  fabricTexture: {
    ...StyleSheet.absoluteFillObject,
  },
  fabricLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 1)',
  },
  screenContainer: {
    flex: 1,
  },
  crossFadeContainer: {
    flex: 1,
    position: 'relative',
  },
  crossFadeLayer: {
    ...StyleSheet.absoluteFillObject,
  },
});
