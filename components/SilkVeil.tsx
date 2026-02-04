import React, { useEffect } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

interface SilkVeilProps {
  tiltX?: number;
  tiltY?: number;
  opacity?: number;
}

export function SilkVeil({ tiltX = 0, tiltY = 0, opacity = 1 }: SilkVeilProps) {
  const wave1 = useSharedValue(0);
  const wave2 = useSharedValue(0);
  const shimmer = useSharedValue(0);

  useEffect(() => {
    // Silk wave animations
    wave1.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 4000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    wave2.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    shimmer.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, []);

  const veilStyle1 = useAnimatedStyle(() => {
    const translateX = interpolate(wave1.value, [0, 1], [-20, 20]) + tiltX * 30;
    const translateY = interpolate(wave1.value, [0, 1], [-10, 10]) + tiltY * 20;
    const skewX = interpolate(wave1.value, [0, 1], [-3, 3]);

    return {
      transform: [
        { translateX },
        { translateY },
        { skewX: `${skewX}deg` },
        { scale: interpolate(wave1.value, [0, 1], [1, 1.05]) },
      ],
      opacity: interpolate(shimmer.value, [0, 1], [0.15, 0.25]),
    };
  });

  const veilStyle2 = useAnimatedStyle(() => {
    const translateX = interpolate(wave2.value, [0, 1], [15, -15]) - tiltX * 25;
    const translateY = interpolate(wave2.value, [0, 1], [8, -8]) - tiltY * 15;
    const skewY = interpolate(wave2.value, [0, 1], [-2, 2]);

    return {
      transform: [
        { translateX },
        { translateY },
        { skewY: `${skewY}deg` },
        { scale: interpolate(wave2.value, [0, 1], [1.02, 0.98]) },
      ],
      opacity: interpolate(shimmer.value, [0, 1], [0.1, 0.2]),
    };
  });

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(shimmer.value, [0, 0.5, 1], [0.05, 0.15, 0.05]),
    transform: [
      { translateX: interpolate(shimmer.value, [0, 1], [-width, width]) },
    ],
  }));

  return (
    <Animated.View style={[styles.container, { opacity }]}>
      {/* Base silk layer */}
      <Animated.View style={[styles.veilLayer, veilStyle1]}>
        <LinearGradient
          colors={[
            'rgba(201, 168, 124, 0.1)',
            'rgba(139, 41, 66, 0.05)',
            'rgba(18, 8, 8, 0.1)',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFillObject}
        />
      </Animated.View>

      {/* Second silk layer */}
      <Animated.View style={[styles.veilLayer, veilStyle2]}>
        <LinearGradient
          colors={[
            'rgba(232, 180, 184, 0.08)',
            'rgba(201, 168, 124, 0.05)',
            'rgba(10, 10, 10, 0.08)',
          ]}
          start={{ x: 1, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFillObject}
        />
      </Animated.View>

      {/* Shimmer highlight */}
      <Animated.View style={[styles.shimmer, shimmerStyle]}>
        <LinearGradient
          colors={[
            'transparent',
            'rgba(255, 255, 255, 0.08)',
            'transparent',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFillObject}
        />
      </Animated.View>

      {/* Texture overlay */}
      <View style={styles.texture} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  veilLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: width * 0.5,
  },
  texture: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.02)',
  },
});
