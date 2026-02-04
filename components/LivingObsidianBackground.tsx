import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, Dimensions, Platform } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  interpolate,
  Easing,
  SharedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Ellipse, Defs, RadialGradient, Stop, Rect } from 'react-native-svg';
import { COLORS } from '@/constants/theme';

const { width, height } = Dimensions.get('window');

interface LivingObsidianBackgroundProps {
  tiltX?: SharedValue<number>;
  tiltY?: SharedValue<number>;
  isNSFWMode?: boolean;
  intensity?: number;
}

// Individual aurora wave component
function AuroraWave({
  index,
  tiltX,
  tiltY,
  isNSFWMode,
}: {
  index: number;
  tiltX?: SharedValue<number>;
  tiltY?: SharedValue<number>;
  isNSFWMode: boolean;
}) {
  const wave = useSharedValue(0);
  const drift = useSharedValue(0);
  const pulse = useSharedValue(0);

  const baseDelay = index * 800;
  const duration = 6000 + index * 1000;

  useEffect(() => {
    wave.value = withDelay(
      baseDelay,
      withRepeat(
        withSequence(
          withTiming(1, { duration, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );

    drift.value = withDelay(
      baseDelay + 200,
      withRepeat(
        withSequence(
          withTiming(1, { duration: duration * 1.3, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: duration * 1.3, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );

    pulse.value = withDelay(
      baseDelay + 400,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.5, { duration: 3000, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    const tiltOffsetX = tiltX ? tiltX.value * 50 : 0;
    const tiltOffsetY = tiltY ? tiltY.value * 30 : 0;

    const baseX = width / 2 + (index - 1.5) * 80;
    const baseY = height * 0.3 + index * 60;

    const translateX = interpolate(wave.value, [0, 1], [-40, 40]) + tiltOffsetX;
    const translateY = interpolate(drift.value, [0, 1], [-30, 30]) + tiltOffsetY;

    return {
      transform: [
        { translateX: baseX + translateX - width / 2 },
        { translateY: baseY + translateY - height / 2 },
        { scale: interpolate(pulse.value, [0.5, 1], [0.9, 1.1]) },
        { rotate: `${interpolate(drift.value, [0, 1], [-15, 15])}deg` },
      ],
      opacity: interpolate(pulse.value, [0.5, 1], [0.15, 0.35]),
    };
  });

  const color = useMemo(() => {
    if (isNSFWMode) {
      return index % 2 === 0 ? COLORS.crimsonGlow : '#4A1025'; // Deep crimson
    }
    return index % 2 === 0 ? '#2D1B4E' : '#1A0A2E'; // Deep violet
  }, [isNSFWMode, index]);

  return (
    <Animated.View style={[styles.auroraWave, animatedStyle]}>
      <Svg width={width * 1.5} height={height * 0.6}>
        <Defs>
          <RadialGradient id={`auroraGrad${index}`} cx="50%" cy="50%" rx="50%" ry="40%">
            <Stop offset="0%" stopColor={color} stopOpacity="0.8" />
            <Stop offset="50%" stopColor={color} stopOpacity="0.3" />
            <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Ellipse
          cx={width * 0.75}
          cy={height * 0.3}
          rx={width * 0.6}
          ry={height * 0.25}
          fill={`url(#auroraGrad${index})`}
        />
      </Svg>
    </Animated.View>
  );
}

// Light leak flare component
function LightLeak({
  index,
  tiltX,
  tiltY,
}: {
  index: number;
  tiltX?: SharedValue<number>;
  tiltY?: SharedValue<number>;
}) {
  const flare = useSharedValue(0);
  const shimmer = useSharedValue(0);

  useEffect(() => {
    const delay = index * 2000;

    flare.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(0, { duration: 0 }),
          withTiming(1, { duration: 4000, easing: Easing.out(Easing.ease) }),
          withTiming(0, { duration: 3000, easing: Easing.in(Easing.ease) }),
          withTiming(0, { duration: 5000 }) // Pause
        ),
        -1
      )
    );

    shimmer.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, []);

  const positions = useMemo(() => [
    { x: -50, y: height * 0.2, rotation: 45 },
    { x: width - 100, y: height * 0.15, rotation: -30 },
    { x: width * 0.3, y: -30, rotation: 60 },
  ], []);

  const pos = positions[index % positions.length];

  const animatedStyle = useAnimatedStyle(() => {
    const tiltOffsetX = tiltX ? tiltX.value * 30 : 0;
    const tiltOffsetY = tiltY ? tiltY.value * 20 : 0;

    return {
      transform: [
        { translateX: pos.x + tiltOffsetX },
        { translateY: pos.y + tiltOffsetY },
        { rotate: `${pos.rotation + interpolate(shimmer.value, [0, 1], [-5, 5])}deg` },
        { scale: interpolate(flare.value, [0, 0.5, 1], [0.5, 1.2, 1]) },
      ],
      opacity: interpolate(flare.value, [0, 0.3, 0.7, 1], [0, 0.6, 0.4, 0]),
    };
  });

  return (
    <Animated.View style={[styles.lightLeak, animatedStyle]}>
      <LinearGradient
        colors={['rgba(212, 175, 55, 0.4)', 'rgba(201, 168, 124, 0.2)', 'transparent']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.lightLeakGradient}
      />
    </Animated.View>
  );
}

// Dust particle component
function DustParticle({
  index,
  tiltX,
  tiltY,
}: {
  index: number;
  tiltX?: SharedValue<number>;
  tiltY?: SharedValue<number>;
}) {
  const drift = useSharedValue(0);
  const twinkle = useSharedValue(0);

  const startX = useMemo(() => Math.random() * width, []);
  const startY = useMemo(() => Math.random() * height, []);
  const size = useMemo(() => 1 + Math.random() * 2, []);
  const speed = useMemo(() => 8000 + Math.random() * 8000, []);

  useEffect(() => {
    drift.value = withDelay(
      index * 200,
      withRepeat(
        withSequence(
          withTiming(1, { duration: speed, easing: Easing.linear }),
          withTiming(0, { duration: 0 })
        ),
        -1
      )
    );

    twinkle.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1000 + Math.random() * 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.2, { duration: 1000 + Math.random() * 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    const tiltOffsetX = tiltX ? tiltX.value * 15 : 0;
    const tiltOffsetY = tiltY ? tiltY.value * 10 : 0;

    const driftX = interpolate(drift.value, [0, 1], [0, 60]) + tiltOffsetX;
    const driftY = interpolate(drift.value, [0, 1], [height * 0.2, -height * 0.3]) + tiltOffsetY;

    return {
      left: startX + driftX,
      top: startY + driftY,
      width: size,
      height: size,
      opacity: interpolate(twinkle.value, [0.2, 1], [0.1, 0.5]),
      transform: [{ scale: interpolate(twinkle.value, [0.2, 1], [0.8, 1.2]) }],
    };
  });

  return (
    <Animated.View style={[styles.dustParticle, animatedStyle]} />
  );
}

export function LivingObsidianBackground({
  tiltX,
  tiltY,
  isNSFWMode = false,
  intensity = 1,
}: LivingObsidianBackgroundProps) {
  const dustParticles = useMemo(() => Array.from({ length: 25 }, (_, i) => i), []);
  const auroraWaves = useMemo(() => Array.from({ length: 4 }, (_, i) => i), []);
  const lightLeaks = useMemo(() => Array.from({ length: 3 }, (_, i) => i), []);

  // Base gradient colors based on mode
  const gradientColors = useMemo(() => {
    if (isNSFWMode) {
      return [COLORS.obsidian, '#1A0808', COLORS.midnightCrimson, '#0A0505'] as const;
    }
    return [COLORS.obsidian, '#0A0812', '#120818', '#0A0A0A'] as const;
  }, [isNSFWMode]);

  return (
    <View style={styles.container} pointerEvents="none">
      {/* Base gradient */}
      <LinearGradient
        colors={gradientColors}
        locations={[0, 0.3, 0.7, 1]}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Aurora waves */}
      {auroraWaves.map(index => (
        <AuroraWave
          key={`aurora-${index}`}
          index={index}
          tiltX={tiltX}
          tiltY={tiltY}
          isNSFWMode={isNSFWMode}
        />
      ))}

      {/* Light leaks (rose gold flares) */}
      {lightLeaks.map(index => (
        <LightLeak
          key={`leak-${index}`}
          index={index}
          tiltX={tiltX}
          tiltY={tiltY}
        />
      ))}

      {/* Dust particles */}
      {dustParticles.map(index => (
        <DustParticle
          key={`dust-${index}`}
          index={index}
          tiltX={tiltX}
          tiltY={tiltY}
        />
      ))}

      {/* Vignette overlay */}
      <View style={styles.vignetteContainer}>
        <Svg width={width} height={height}>
          <Defs>
            <RadialGradient id="vignette" cx="50%" cy="50%" rx="70%" ry="60%">
              <Stop offset="0%" stopColor="transparent" stopOpacity="0" />
              <Stop offset="60%" stopColor="transparent" stopOpacity="0" />
              <Stop offset="100%" stopColor="#000000" stopOpacity="0.7" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width={width} height={height} fill="url(#vignette)" />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  auroraWave: {
    position: 'absolute',
    width: width * 1.5,
    height: height * 0.6,
  },
  lightLeak: {
    position: 'absolute',
    width: width * 0.8,
    height: 200,
  },
  lightLeakGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 100,
  },
  dustParticle: {
    position: 'absolute',
    borderRadius: 50,
    backgroundColor: 'rgba(212, 175, 55, 0.6)',
    ...Platform.select({
      ios: {
        shadowColor: COLORS.roseGold,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.8,
        shadowRadius: 3,
      },
    }),
  },
  vignetteContainer: {
    ...StyleSheet.absoluteFillObject,
    pointerEvents: 'none',
  },
});
