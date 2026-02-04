import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, Dimensions, Platform } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withRepeat,
  withSequence,
  interpolate,
  interpolateColor,
  Easing,
  SharedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Rect, Line, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { COLORS } from '@/constants/theme';

const { width, height } = Dimensions.get('window');

interface VisualTensionEffectProps {
  intensity: SharedValue<number>; // 0-1, controlled by shake intensity
  isActive: boolean;
}

// Glitch line component
function GlitchLine({
  index,
  intensity,
  isActive,
}: {
  index: number;
  intensity: SharedValue<number>;
  isActive: boolean;
}) {
  const glitch = useSharedValue(0);
  const offsetX = useSharedValue(0);

  const lineY = useMemo(() => Math.random() * height, []);
  const lineHeight = useMemo(() => 2 + Math.random() * 8, []);

  useEffect(() => {
    if (isActive) {
      // Random glitching
      glitch.value = withRepeat(
        withSequence(
          withTiming(Math.random(), { duration: 50 + Math.random() * 100 }),
          withTiming(0, { duration: 50 + Math.random() * 100 }),
          withTiming(Math.random() * 0.5, { duration: 30 }),
          withTiming(0, { duration: 200 + Math.random() * 300 })
        ),
        -1
      );

      offsetX.value = withRepeat(
        withSequence(
          withTiming((Math.random() - 0.5) * 40, { duration: 30 }),
          withTiming(0, { duration: 50 }),
          withTiming((Math.random() - 0.5) * 20, { duration: 40 }),
          withTiming(0, { duration: 300 })
        ),
        -1
      );
    } else {
      glitch.value = withTiming(0, { duration: 200 });
      offsetX.value = withTiming(0, { duration: 200 });
    }
  }, [isActive]);

  const lineStyle = useAnimatedStyle(() => {
    const intensityValue = intensity.value;
    const glitchValue = glitch.value;

    return {
      position: 'absolute',
      left: offsetX.value,
      top: lineY,
      width: width + Math.abs(offsetX.value),
      height: lineHeight,
      opacity: glitchValue * intensityValue * 0.6,
      backgroundColor: interpolateColor(
        intensityValue,
        [0, 0.5, 1],
        ['rgba(201, 168, 124, 0.3)', 'rgba(255, 107, 157, 0.5)', 'rgba(255, 200, 180, 0.7)']
      ),
    };
  });

  return <Animated.View style={lineStyle} />;
}

// RGB split effect
function RGBSplitLayer({
  channel,
  intensity,
  isActive,
}: {
  channel: 'red' | 'green' | 'blue';
  intensity: SharedValue<number>;
  isActive: boolean;
}) {
  const offset = useSharedValue(0);

  useEffect(() => {
    if (isActive) {
      const direction = channel === 'red' ? 1 : channel === 'blue' ? -1 : 0;
      offset.value = withRepeat(
        withSequence(
          withTiming(direction * 8, { duration: 50 }),
          withTiming(direction * 2, { duration: 100 }),
          withTiming(direction * 6, { duration: 30 }),
          withTiming(0, { duration: 200 })
        ),
        -1
      );
    } else {
      offset.value = withTiming(0, { duration: 200 });
    }
  }, [isActive, channel]);

  const layerStyle = useAnimatedStyle(() => {
    const intensityValue = intensity.value;

    const channelColor = {
      red: 'rgba(255, 100, 100, 0.15)',
      green: 'rgba(100, 255, 100, 0.1)',
      blue: 'rgba(100, 100, 255, 0.15)',
    }[channel];

    return {
      ...StyleSheet.absoluteFillObject,
      transform: [{ translateX: offset.value * intensityValue }],
      backgroundColor: channelColor,
      opacity: intensityValue * 0.5,
    };
  });

  return <Animated.View style={layerStyle} pointerEvents="none" />;
}

// Screen shake effect
function ScreenShake({
  intensity,
  isActive,
  children,
}: {
  intensity: SharedValue<number>;
  isActive: boolean;
  children: React.ReactNode;
}) {
  const shakeX = useSharedValue(0);
  const shakeY = useSharedValue(0);
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (isActive) {
      shakeX.value = withRepeat(
        withSequence(
          withTiming((Math.random() - 0.5) * 10, { duration: 30 }),
          withTiming((Math.random() - 0.5) * 8, { duration: 40 }),
          withTiming(0, { duration: 50 })
        ),
        -1
      );

      shakeY.value = withRepeat(
        withSequence(
          withTiming((Math.random() - 0.5) * 6, { duration: 35 }),
          withTiming((Math.random() - 0.5) * 4, { duration: 45 }),
          withTiming(0, { duration: 40 })
        ),
        -1
      );

      rotation.value = withRepeat(
        withSequence(
          withTiming((Math.random() - 0.5) * 2, { duration: 40 }),
          withTiming(0, { duration: 60 })
        ),
        -1
      );
    } else {
      shakeX.value = withTiming(0, { duration: 100 });
      shakeY.value = withTiming(0, { duration: 100 });
      rotation.value = withTiming(0, { duration: 100 });
    }
  }, [isActive]);

  const containerStyle = useAnimatedStyle(() => {
    const intensityValue = intensity.value;

    return {
      flex: 1,
      transform: [
        { translateX: shakeX.value * intensityValue },
        { translateY: shakeY.value * intensityValue },
        { rotate: `${rotation.value * intensityValue}deg` },
      ],
    };
  });

  return <Animated.View style={containerStyle}>{children}</Animated.View>;
}

// Rose gold light burst
function LightBurst({ intensity, isActive }: { intensity: SharedValue<number>; isActive: boolean }) {
  const burst = useSharedValue(0);

  useEffect(() => {
    if (isActive) {
      burst.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 100, easing: Easing.out(Easing.ease) }),
          withTiming(0.3, { duration: 150 }),
          withTiming(0.8, { duration: 80 }),
          withTiming(0, { duration: 400 })
        ),
        -1
      );
    } else {
      burst.value = withTiming(0, { duration: 300 });
    }
  }, [isActive]);

  const burstStyle = useAnimatedStyle(() => {
    const intensityValue = intensity.value;
    const burstValue = burst.value;

    return {
      ...StyleSheet.absoluteFillObject,
      opacity: burstValue * intensityValue * 0.4,
    };
  });

  return (
    <Animated.View style={burstStyle} pointerEvents="none">
      <LinearGradient
        colors={[
          'transparent',
          'rgba(201, 168, 124, 0.3)',
          'rgba(255, 107, 157, 0.4)',
          'rgba(201, 168, 124, 0.3)',
          'transparent',
        ]}
        locations={[0, 0.2, 0.5, 0.8, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
    </Animated.View>
  );
}

// Scan lines overlay
function ScanLines({ intensity, isActive }: { intensity: SharedValue<number>; isActive: boolean }) {
  const scanOffset = useSharedValue(0);

  useEffect(() => {
    if (isActive) {
      scanOffset.value = withRepeat(
        withTiming(1, { duration: 100, easing: Easing.linear }),
        -1
      );
    }
  }, [isActive]);

  const scanStyle = useAnimatedStyle(() => {
    const intensityValue = intensity.value;

    return {
      ...StyleSheet.absoluteFillObject,
      opacity: intensityValue * 0.3,
    };
  });

  return (
    <Animated.View style={scanStyle} pointerEvents="none">
      {Array.from({ length: Math.floor(height / 4) }, (_, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            top: i * 4,
            left: 0,
            right: 0,
            height: 1,
            backgroundColor: 'rgba(0, 0, 0, 0.3)',
          }}
        />
      ))}
    </Animated.View>
  );
}

export function VisualTensionEffect({ intensity, isActive }: VisualTensionEffectProps) {
  const glitchLines = useMemo(() => Array.from({ length: 12 }, (_, i) => i), []);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(intensity.value, [0, 0.2, 1], [0, 0.3, 1]),
  }));

  return (
    <Animated.View style={[styles.container, containerStyle]} pointerEvents="none">
      {/* RGB chromatic aberration */}
      <RGBSplitLayer channel="red" intensity={intensity} isActive={isActive} />
      <RGBSplitLayer channel="blue" intensity={intensity} isActive={isActive} />

      {/* Glitch lines */}
      {glitchLines.map(index => (
        <GlitchLine
          key={index}
          index={index}
          intensity={intensity}
          isActive={isActive}
        />
      ))}

      {/* Rose gold light burst */}
      <LightBurst intensity={intensity} isActive={isActive} />

      {/* Scan lines */}
      <ScanLines intensity={intensity} isActive={isActive} />

      {/* Edge vignette intensification */}
      <Animated.View style={styles.intensifiedVignette}>
        <LinearGradient
          colors={[
            'transparent',
            'transparent',
            'rgba(139, 41, 66, 0.3)',
            'rgba(10, 5, 5, 0.6)',
          ]}
          locations={[0, 0.5, 0.8, 1]}
          style={StyleSheet.absoluteFillObject}
          start={{ x: 0.5, y: 0.5 }}
          end={{ x: 1, y: 1 }}
        />
      </Animated.View>
    </Animated.View>
  );
}

// Wrapper component that includes screen shake
export function VisualTensionContainer({
  intensity,
  isActive,
  children,
}: {
  intensity: SharedValue<number>;
  isActive: boolean;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.wrapper}>
      <ScreenShake intensity={intensity} isActive={isActive}>
        {children}
      </ScreenShake>
      <VisualTensionEffect intensity={intensity} isActive={isActive} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  intensifiedVignette: {
    ...StyleSheet.absoluteFillObject,
  },
});
