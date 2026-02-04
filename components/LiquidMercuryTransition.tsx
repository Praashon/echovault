import React, { useEffect, useMemo, useCallback } from 'react';
import { View, StyleSheet, Dimensions, Platform } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSequence,
  withDelay,
  withSpring,
  interpolate,
  Easing,
  runOnJS,
  SharedValue,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import Svg, { Circle, Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import { COLORS } from '@/constants/theme';

const { width, height } = Dimensions.get('window');
const CENTER_X = width / 2;
const CENTER_Y = height / 2;

interface LiquidMercuryTransitionProps {
  imageUri: string;
  isActive: boolean;
  onTransitionComplete?: () => void;
}

const AnimatedView = Animated.createAnimatedComponent(View);
const AnimatedImage = Animated.createAnimatedComponent(Image);

// Individual mercury droplet with weightless physics and edge clinging
function MercuryDroplet({
  index,
  totalDroplets,
  imageUri,
  isActive,
  progress,
}: {
  index: number;
  totalDroplets: number;
  imageUri: string;
  isActive: boolean;
  progress: SharedValue<number>;
}) {
  // Spawn from screen edges with some randomness
  const edgeType = index % 4;
  const edgePosition = (index / totalDroplets) % 1;
  let startX: number, startY: number;

  // Position droplets along screen edges
  switch (edgeType) {
    case 0: // Top edge
      startX = edgePosition * width;
      startY = -15 - Math.random() * 30;
      break;
    case 1: // Right edge
      startX = width + 15 + Math.random() * 30;
      startY = edgePosition * height;
      break;
    case 2: // Bottom edge
      startX = (1 - edgePosition) * width;
      startY = height + 15 + Math.random() * 30;
      break;
    default: // Left edge
      startX = -15 - Math.random() * 30;
      startY = (1 - edgePosition) * height;
      break;
  }

  const size = 18 + Math.random() * 32;
  const baseDelay = Math.random() * 180;

  // Physics values
  const dropletProgress = useSharedValue(0);
  const wobble = useSharedValue(0);
  const edgeCling = useSharedValue(0);
  const drift = useSharedValue(0);
  const edgeStretch = useSharedValue(0);

  useEffect(() => {
    if (isActive) {
      // Phase 1: Enhanced edge cling - droplets "stick" to edges with surface tension
      // Longer, more dramatic cling phase
      const clingDuration = 280 + Math.random() * 320;

      // Surface tension stretch effect - droplet elongates as it's pulled
      edgeStretch.value = withDelay(
        baseDelay,
        withSequence(
          // Build up stretch tension (droplet stretches toward center while clinging)
          withTiming(1, { duration: clingDuration * 0.7, easing: Easing.out(Easing.quad) }),
          // Hold at peak tension briefly
          withTiming(1.2, { duration: clingDuration * 0.15, easing: Easing.in(Easing.ease) }),
          // Snap release (surface tension breaks)
          withSpring(0, { damping: 4, stiffness: 35, mass: 0.3 })
        )
      );

      edgeCling.value = withDelay(
        baseDelay,
        withSequence(
          // Build up cling tension - stronger hold
          withTiming(1, { duration: clingDuration * 0.5, easing: Easing.out(Easing.ease) }),
          // Hold at edge longer before release
          withTiming(1.05, { duration: clingDuration * 0.25, easing: Easing.linear }),
          // Release with spring (weightless feel) - more dramatic
          withSpring(0, { damping: 5, stiffness: 20, mass: 0.5 })
        )
      );

      // Phase 2: Main movement starts after cling releases
      dropletProgress.value = withDelay(
        baseDelay + clingDuration * 0.7,
        withTiming(1, {
          duration: 900,
          easing: Easing.bezier(0.2, 0.1, 0.3, 1), // Weightless ease curve
        })
      );

      // Wobble effect during flight (weightless jelly-like feel)
      wobble.value = withDelay(
        baseDelay + clingDuration * 0.5,
        withSequence(
          withTiming(1, { duration: 120, easing: Easing.out(Easing.ease) }),
          withSpring(0, { damping: 5, stiffness: 60, mass: 0.25 })
        )
      );

      // Subtle perpendicular drift (floating feel)
      drift.value = withDelay(
        baseDelay + clingDuration,
        withSequence(
          withTiming(1, { duration: 250, easing: Easing.inOut(Easing.ease) }),
          withTiming(-0.6, { duration: 350, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: 300, easing: Easing.out(Easing.ease) })
        )
      );
    } else {
      dropletProgress.value = 0;
      wobble.value = 0;
      edgeCling.value = 0;
      drift.value = 0;
    }
  }, [isActive]);

  const dropletStyle = useAnimatedStyle(() => {
    const prog = dropletProgress.value;
    const cling = edgeCling.value;
    const stretch = edgeStretch.value;

    // Enhanced clinging position - droplet stretches more dramatically toward center while attached
    const clingStretch = cling * 18;
    const stretchBoost = stretch * 12;
    const clingX = edgeType === 1 ? -clingStretch - stretchBoost : (edgeType === 3 ? clingStretch + stretchBoost : 0);
    const clingY = edgeType === 0 ? clingStretch + stretchBoost : (edgeType === 2 ? -clingStretch - stretchBoost : 0);

    // Curved path with drift (not direct line - more organic)
    const driftOffset = drift.value * 25;
    const perpX = edgeType % 2 === 0 ? driftOffset : 0;
    const perpY = edgeType % 2 === 1 ? driftOffset : 0;

    // Bezier-like path: start -> curve -> center
    const midX = (startX + CENTER_X) / 2 + perpX;
    const midY = (startY + CENTER_Y) / 2 + perpY;

    const currentX = interpolate(
      prog,
      [0, 0.5, 1],
      [startX + clingX, midX, CENTER_X]
    );
    const currentY = interpolate(
      prog,
      [0, 0.5, 1],
      [startY + clingY, midY, CENTER_Y]
    );

    // Scale: start normal, slightly grow mid-flight (weightless expansion), shrink at center
    const scale = interpolate(prog, [0, 0.35, 0.75, 1], [1, 1.18, 1.08, 0]);

    // Wobble deformation (more pronounced for weightless feel)
    const wobbleX = 1 + wobble.value * 0.28;
    const wobbleY = 1 - wobble.value * 0.18;

    // Gentle rotation adds to floating feel
    const rotation = interpolate(prog, [0, 1], [0, 120 + index * 15]);

    return {
      position: 'absolute',
      left: currentX - size / 2,
      top: currentY - size / 2,
      width: size,
      height: size,
      borderRadius: size / 2,
      opacity: interpolate(prog, [0, 0.08, 0.88, 1], [0.4, 1, 1, 0]),
      transform: [
        { scale },
        { scaleX: wobbleX },
        { scaleY: wobbleY },
        { rotate: `${rotation}deg` },
      ],
    };
  });

  const mercuryColor = 'rgba(205, 205, 220, 0.93)';

  return (
    <AnimatedView style={[styles.droplet, dropletStyle]}>
      <View style={[styles.dropletInner, { backgroundColor: mercuryColor }]}>
        {/* Main reflection highlight */}
        <View style={styles.dropletHighlight} />
        {/* Secondary smaller highlight for depth */}
        <View style={styles.dropletHighlightSmall} />
      </View>
    </AnimatedView>
  );
}

// Glow rune that emerges from the center
function GlowRune({
  index,
  totalRunes,
  isActive,
  delay,
}: {
  index: number;
  totalRunes: number;
  isActive: boolean;
  delay: number;
}) {
  const runeProgress = useSharedValue(0);
  const glow = useSharedValue(0);

  const angle = (index / totalRunes) * Math.PI * 2;
  const finalDistance = 80 + Math.random() * 40;
  const finalX = CENTER_X + Math.cos(angle) * finalDistance;
  const finalY = CENTER_Y + Math.sin(angle) * finalDistance;

  const runeChars = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ'];
  const runeChar = runeChars[index % runeChars.length];

  useEffect(() => {
    if (isActive) {
      runeProgress.value = withDelay(
        delay,
        withSpring(1, { damping: 12, stiffness: 80 })
      );

      glow.value = withDelay(
        delay + 200,
        withSequence(
          withTiming(1, { duration: 300 }),
          withTiming(0.5, { duration: 500 })
        )
      );
    } else {
      runeProgress.value = 0;
      glow.value = 0;
    }
  }, [isActive]);

  const runeStyle = useAnimatedStyle(() => {
    const prog = runeProgress.value;

    return {
      position: 'absolute',
      left: interpolate(prog, [0, 1], [CENTER_X - 15, finalX - 15]),
      top: interpolate(prog, [0, 1], [CENTER_Y - 15, finalY - 15]),
      opacity: interpolate(prog, [0, 0.3, 1], [0, 1, 1]),
      transform: [
        { scale: interpolate(prog, [0, 0.5, 1], [0, 1.2, 1]) },
        { rotate: `${interpolate(prog, [0, 1], [180, 0])}deg` },
      ],
    };
  });

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
  }));

  return (
    <AnimatedView style={runeStyle}>
      <Animated.Text style={[styles.runeText, glowStyle]}>
        {runeChar}
      </Animated.Text>
    </AnimatedView>
  );
}

export function LiquidMercuryTransition({
  imageUri,
  isActive,
  onTransitionComplete,
}: LiquidMercuryTransitionProps) {
  const progress = useSharedValue(0);
  const imageOpacity = useSharedValue(1);
  const mercuryPoolScale = useSharedValue(0);
  const runesVisible = useSharedValue(0);
  const poolRipple = useSharedValue(0);

  const droplets = useMemo(() => Array.from({ length: 32 }, (_, i) => i), []);
  const runes = useMemo(() => Array.from({ length: 8 }, (_, i) => i), []);

  const handleComplete = useCallback(() => {
    if (onTransitionComplete) {
      onTransitionComplete();
    }
  }, [onTransitionComplete]);

  useEffect(() => {
    if (isActive) {
      // Phase 1: Image starts to melt (0-0.3)
      imageOpacity.value = withTiming(0.3, {
        duration: 400,
        easing: Easing.out(Easing.ease),
      });

      // Phase 2: Mercury pool forms at center with spring physics
      mercuryPoolScale.value = withDelay(
        450,
        withSpring(1, { damping: 10, stiffness: 50, mass: 0.8 })
      );

      // Pool ripple effect when droplets arrive
      poolRipple.value = withDelay(
        550,
        withSequence(
          withTiming(1, { duration: 250, easing: Easing.out(Easing.ease) }),
          withTiming(0, { duration: 350, easing: Easing.in(Easing.ease) })
        )
      );

      // Phase 3: Pool hardens into runes (0.7-1.0)
      runesVisible.value = withDelay(
        950,
        withTiming(1, { duration: 400 })
      );

      // Phase 4: Image fully fades, pool contracts
      setTimeout(() => {
        imageOpacity.value = withTiming(0, { duration: 300 });
        mercuryPoolScale.value = withTiming(0, {
          duration: 400,
          easing: Easing.in(Easing.ease),
        });
      }, 1350);

      // Transition complete
      setTimeout(() => {
        runOnJS(handleComplete)();
      }, 1950);
    } else {
      imageOpacity.value = 1;
      mercuryPoolScale.value = 0;
      runesVisible.value = 0;
      poolRipple.value = 0;
    }
  }, [isActive]);

  const imageStyle = useAnimatedStyle(() => ({
    opacity: imageOpacity.value,
    transform: [
      { scale: interpolate(imageOpacity.value, [1, 0.3, 0], [1, 0.95, 0.9]) },
    ],
  }));

  const poolStyle = useAnimatedStyle(() => ({
    transform: [{ scale: mercuryPoolScale.value }],
    opacity: mercuryPoolScale.value,
  }));

  const runesContainerStyle = useAnimatedStyle(() => ({
    opacity: runesVisible.value,
  }));

  const poolRippleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + poolRipple.value * 0.6 }],
    opacity: interpolate(poolRipple.value, [0, 0.5, 1], [0, 0.7, 0]),
  }));

  if (!isActive && imageOpacity.value === 1) {
    return null;
  }

  return (
    <View style={styles.container} pointerEvents="none">
      {/* Original image melting */}
      <AnimatedImage
        source={{ uri: imageUri }}
        style={[styles.meltingImage, imageStyle]}
        contentFit="cover"
      />

      {/* Mercury droplets flowing to center */}
      {droplets.map(index => (
        <MercuryDroplet
          key={index}
          index={index}
          totalDroplets={droplets.length}
          imageUri={imageUri}
          isActive={isActive}
          progress={progress}
        />
      ))}

      {/* Pool ripple effect */}
      <AnimatedView style={[styles.poolRipple, poolRippleStyle]}>
        <Svg width={180} height={180}>
          <Defs>
            <RadialGradient id="rippleGrad" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="70%" stopColor="transparent" stopOpacity="0" />
              <Stop offset="85%" stopColor="rgba(205, 205, 220, 0.5)" stopOpacity="0.5" />
              <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="90" cy="90" r="85" fill="url(#rippleGrad)" />
        </Svg>
      </AnimatedView>

      {/* Central mercury pool */}
      <AnimatedView style={[styles.mercuryPool, poolStyle]}>
        <Svg width={120} height={120}>
          <Defs>
            <RadialGradient id="mercuryGrad" cx="50%" cy="40%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor="rgba(228, 228, 242, 1)" />
              <Stop offset="50%" stopColor="rgba(195, 195, 215, 0.95)" />
              <Stop offset="100%" stopColor="rgba(155, 155, 175, 0.85)" />
            </RadialGradient>
          </Defs>
          <Ellipse
            cx="60"
            cy="60"
            rx="55"
            ry="50"
            fill="url(#mercuryGrad)"
          />
          {/* Main reflection */}
          <Ellipse
            cx="45"
            cy="40"
            rx="20"
            ry="15"
            fill="rgba(255, 255, 255, 0.48)"
          />
          {/* Secondary reflection */}
          <Ellipse
            cx="72"
            cy="75"
            rx="10"
            ry="8"
            fill="rgba(255, 255, 255, 0.28)"
          />
        </Svg>
      </AnimatedView>

      {/* Emerging glow runes */}
      <AnimatedView style={[styles.runesContainer, runesContainerStyle]}>
        {runes.map(index => (
          <GlowRune
            key={index}
            index={index}
            totalRunes={runes.length}
            isActive={isActive && runesVisible.value > 0}
            delay={800 + index * 50}
          />
        ))}
      </AnimatedView>

      {/* Ambient glow effect */}
      <AnimatedView style={[styles.ambientGlow, poolStyle]}>
        <Svg width={200} height={200}>
          <Defs>
            <RadialGradient id="ambientGlow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor={COLORS.roseGold} stopOpacity="0.3" />
              <Stop offset="70%" stopColor={COLORS.crimsonGlow} stopOpacity="0.1" />
              <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="100" cy="100" r="100" fill="url(#ambientGlow)" />
        </Svg>
      </AnimatedView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(10, 10, 10, 0.9)',
  },
  meltingImage: {
    position: 'absolute',
    width: width * 0.7,
    height: height * 0.5,
    borderRadius: 16,
  },
  droplet: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropletInner: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
    ...Platform.select({
      ios: {
        shadowColor: '#fff',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 8,
      },
    }),
  },
  dropletHighlight: {
    position: 'absolute',
    top: '15%',
    left: '20%',
    width: '30%',
    height: '25%',
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
  },
  dropletHighlightSmall: {
    position: 'absolute',
    bottom: '22%',
    right: '18%',
    width: '15%',
    height: '12%',
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  poolRipple: {
    position: 'absolute',
    width: 180,
    height: 180,
    left: CENTER_X - 90,
    top: CENTER_Y - 90,
  },
  mercuryPool: {
    position: 'absolute',
    width: 120,
    height: 120,
    left: CENTER_X - 60,
    top: CENTER_Y - 60,
  },
  ambientGlow: {
    position: 'absolute',
    width: 200,
    height: 200,
    left: CENTER_X - 100,
    top: CENTER_Y - 100,
  },
  runesContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  runeText: {
    fontSize: 28,
    color: COLORS.glowRune,
    textShadowColor: COLORS.roseGold,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
  },
});
