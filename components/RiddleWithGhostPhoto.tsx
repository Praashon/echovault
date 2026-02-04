import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Platform, Dimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  interpolate,
  Easing,
  FadeIn,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, Stop, Rect, Circle } from 'react-native-svg';
import { COLORS, TIMING } from '@/constants/theme';

const { width } = Dimensions.get('window');

interface RiddleWithGhostPhotoProps {
  riddle: string;
  imageUri: string;
  isDecrypting: boolean;
  onDecryptionComplete?: () => void;
  onTypewriterComplete?: () => void; // Callback for audio sync
  isNSFWMode?: boolean;
}

// Animated letter component for typewriter effect
function AnimatedLetter({
  char,
  index,
  isRevealed,
}: {
  char: string;
  index: number;
  isRevealed: boolean;
}) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(10);
  const glow = useSharedValue(0);

  useEffect(() => {
    if (isRevealed) {
      opacity.value = withDelay(
        index * TIMING.letterRevealDelay,
        withTiming(1, { duration: 150, easing: Easing.out(Easing.ease) })
      );
      translateY.value = withDelay(
        index * TIMING.letterRevealDelay,
        withTiming(0, { duration: 200, easing: Easing.out(Easing.cubic) })
      );
      glow.value = withDelay(
        index * TIMING.letterRevealDelay,
        withSequence(
          withTiming(1, { duration: 100 }),
          withTiming(0, { duration: 300 })
        )
      );
    }
  }, [isRevealed, index]);

  const letterStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
    textShadowRadius: interpolate(glow.value, [0, 1], [0, 15]),
  }));

  return (
    <Animated.Text
      style={[
        styles.riddleLetter,
        letterStyle,
        { textShadowColor: COLORS.roseGold },
      ]}
    >
      {char}
    </Animated.Text>
  );
}

export function RiddleWithGhostPhoto({
  riddle,
  imageUri,
  isDecrypting,
  onDecryptionComplete,
  onTypewriterComplete,
  isNSFWMode = false,
}: RiddleWithGhostPhotoProps) {
  const [displayedCount, setDisplayedCount] = useState(0);
  const [typewriterDone, setTypewriterDone] = useState(false);
  const containerScale = useSharedValue(1);
  const glowOpacity = useSharedValue(0.5);
  const ghostOpacity = useSharedValue(0);
  const outerGlow = useSharedValue(0);
  const breathingGlow = useSharedValue(0);
  const textBreathingOpacity = useSharedValue(1);

  // Ghost photo fade in
  useEffect(() => {
    ghostOpacity.value = withTiming(0.05, {
      duration: 1000,
      easing: Easing.out(Easing.ease),
    });
  }, []);

  // Outer glow pulsing
  useEffect(() => {
    outerGlow.value = withRepeat(
      withSequence(
        withTiming(0.8, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.4, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, []);

  // Heartbeat effect for NSFW mode
  useEffect(() => {
    if (isNSFWMode && isDecrypting) {
      containerScale.value = withRepeat(
        withSequence(
          withTiming(1.02, { duration: 100 }),
          withTiming(1, { duration: 100 }),
          withTiming(1.015, { duration: 100 }),
          withTiming(1, { duration: 700 })
        ),
        -1,
        false
      );

      glowOpacity.value = withRepeat(
        withSequence(
          withTiming(0.8, { duration: 100 }),
          withTiming(0.5, { duration: 100 }),
          withTiming(0.7, { duration: 100 }),
          withTiming(0.5, { duration: 700 })
        ),
        -1,
        false
      );
    } else {
      glowOpacity.value = withRepeat(
        withSequence(
          withTiming(0.7, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.4, { duration: 1500, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    }
  }, [isNSFWMode, isDecrypting]);

  // Letter-by-letter reveal
  useEffect(() => {
    if (!isDecrypting || displayedCount >= riddle.length) {
      if (displayedCount >= riddle.length && !typewriterDone) {
        // Typewriter reveal complete - trigger audio sync callback
        setTypewriterDone(true);
        onTypewriterComplete?.();

        // Start the breathing glow effect on the revealed text
        breathingGlow.value = withRepeat(
          withSequence(
            withTiming(1, { duration: 2500, easing: Easing.inOut(Easing.sin) }),
            withTiming(0.4, { duration: 2500, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          true
        );

        // Soft rhythmic text opacity breathing
        textBreathingOpacity.value = withRepeat(
          withSequence(
            withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
            withTiming(0.85, { duration: 3000, easing: Easing.inOut(Easing.sin) })
          ),
          -1,
          true
        );

        // Delayed completion callback (after visual effect starts)
        setTimeout(() => {
          onDecryptionComplete?.();
        }, 500);
      }
      return;
    }

    const timer = setTimeout(() => {
      setDisplayedCount(prev => prev + 1);
    }, TIMING.letterRevealDelay);

    return () => clearTimeout(timer);
  }, [isDecrypting, displayedCount, riddle, onDecryptionComplete, onTypewriterComplete, typewriterDone]);

  // Reset when riddle changes
  useEffect(() => {
    if (isDecrypting) {
      setDisplayedCount(0);
    }
  }, [riddle, isDecrypting]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: containerScale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const ghostStyle = useAnimatedStyle(() => ({
    opacity: ghostOpacity.value,
  }));

  const outerGlowStyle = useAnimatedStyle(() => ({
    opacity: outerGlow.value,
  }));

  // Breathing glow style for completed riddle
  const breathingGlowStyle = useAnimatedStyle(() => ({
    opacity: breathingGlow.value,
  }));

  // Text breathing effect for revealed riddle
  const textBreathingStyle = useAnimatedStyle(() => ({
    opacity: textBreathingOpacity.value,
  }));

  const isComplete = displayedCount >= riddle.length;

  return (
    <Animated.View
      entering={FadeIn.duration(500)}
      style={[styles.container, containerStyle]}
    >
      {/* Outer glow effect */}
      <Animated.View style={[styles.outerGlowContainer, outerGlowStyle]}>
        <Svg width={width * 0.95} height={300}>
          <Defs>
            <RadialGradient id="outerGlow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor={COLORS.roseGold} stopOpacity="0.4" />
              <Stop offset="50%" stopColor={COLORS.crimsonGlow} stopOpacity="0.2" />
              <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width={width * 0.95} height={300} fill="url(#outerGlow)" />
        </Svg>
      </Animated.View>

      {/* Ghost photo background - memory optimized */}
      <Animated.View style={[styles.ghostPhotoContainer, ghostStyle]}>
        <Image
          source={{ uri: imageUri }}
          style={styles.ghostPhoto}
          contentFit="cover"
          blurRadius={3}
          cachePolicy="memory-disk"
          priority="low"
          recyclingKey={imageUri}
          transition={300}
        />
        <LinearGradient
          colors={[
            'rgba(10, 10, 10, 0.85)',
            'rgba(10, 10, 10, 0.9)',
            'rgba(10, 10, 10, 0.85)',
          ]}
          style={StyleSheet.absoluteFillObject}
        />
      </Animated.View>

      {/* Inner glow background */}
      <Animated.View style={[styles.glowBackground, glowStyle]} />

      {/* Breathing glow overlay for completed riddle */}
      {isComplete && (
        <Animated.View style={[styles.breathingGlowOverlay, breathingGlowStyle]}>
          <Svg width={width * 0.85} height={200}>
            <Defs>
              <RadialGradient id="breathingGlow" cx="50%" cy="50%" rx="60%" ry="50%">
                <Stop offset="0%" stopColor={COLORS.roseGold} stopOpacity="0.3" />
                <Stop offset="60%" stopColor={COLORS.crimsonGlow} stopOpacity="0.15" />
                <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width={width * 0.85} height={200} fill="url(#breathingGlow)" />
          </Svg>
        </Animated.View>
      )}

      {/* Main content */}
      <Animated.View style={[styles.textContainer, isComplete && textBreathingStyle]}>
        {/* Riddle text with letter animation */}
        <View style={styles.riddleTextContainer}>
          {riddle.split('').map((char, index) => (
            <AnimatedLetter
              key={index}
              char={char}
              index={index}
              isRevealed={index < displayedCount}
            />
          ))}
          {!isComplete && isDecrypting && <AnimatedBlinkingCursor />}
        </View>
      </Animated.View>

      {/* Decorative corner elements */}
      <View style={[styles.cornerDecoration, styles.cornerTL]} />
      <View style={[styles.cornerDecoration, styles.cornerTR]} />
      <View style={[styles.cornerDecoration, styles.cornerBL]} />
      <View style={[styles.cornerDecoration, styles.cornerBR]} />
    </Animated.View>
  );
}

function AnimatedBlinkingCursor() {
  const opacity = useSharedValue(1);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 300 }),
        withTiming(1, { duration: 300 })
      ),
      -1,
      true
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.Text style={[styles.cursor, style]}>│</Animated.Text>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
    maxWidth: width * 0.9,
    position: 'relative',
    borderRadius: 20,
    overflow: 'hidden',
  },
  outerGlowContainer: {
    position: 'absolute',
    top: -50,
    left: -50,
    right: -50,
    bottom: -50,
  },
  ghostPhotoContainer: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 20,
    overflow: 'hidden',
  },
  ghostPhoto: {
    width: '100%',
    height: '100%',
  },
  glowBackground: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 20,
    backgroundColor: COLORS.crimsonGlow,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.roseGold,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 30,
      },
      android: {
        elevation: 20,
      },
    }),
  },
  breathingGlowOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none',
  },
  textContainer: {
    backgroundColor: 'rgba(10, 10, 10, 0.85)',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(201, 168, 124, 0.3)',
    minHeight: 120,
    justifyContent: 'center',
  },
  riddleTextContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  riddleLetter: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 18,
    lineHeight: 30,
    color: COLORS.textPrimary,
    fontStyle: 'italic',
    letterSpacing: 0.3,
  },
  cursor: {
    color: COLORS.roseGold,
    fontWeight: '300',
    fontSize: 18,
  },
  cornerDecoration: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderColor: 'rgba(201, 168, 124, 0.4)',
  },
  cornerTL: {
    top: 8,
    left: 8,
    borderTopWidth: 2,
    borderLeftWidth: 2,
  },
  cornerTR: {
    top: 8,
    right: 8,
    borderTopWidth: 2,
    borderRightWidth: 2,
  },
  cornerBL: {
    bottom: 8,
    left: 8,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
  },
  cornerBR: {
    bottom: 8,
    right: 8,
    borderBottomWidth: 2,
    borderRightWidth: 2,
  },
});
