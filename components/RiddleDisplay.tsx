import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
  FadeIn,
} from 'react-native-reanimated';
import { COLORS, TIMING } from '@/constants/theme';

interface RiddleDisplayProps {
  riddle: string;
  isDecrypting: boolean;
  onDecryptionComplete?: () => void;
  isNSFWMode?: boolean;
}

export function RiddleDisplay({
  riddle,
  isDecrypting,
  onDecryptionComplete,
  isNSFWMode = false,
}: RiddleDisplayProps) {
  const [displayedText, setDisplayedText] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const containerScale = useSharedValue(1);
  const glowOpacity = useSharedValue(0.5);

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
      // Gentle pulse for SFW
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
    if (!isDecrypting || currentIndex >= riddle.length) {
      if (currentIndex >= riddle.length && onDecryptionComplete) {
        onDecryptionComplete();
      }
      return;
    }

    const timer = setTimeout(() => {
      setDisplayedText(prev => prev + riddle[currentIndex]);
      setCurrentIndex(prev => prev + 1);
    }, TIMING.letterRevealDelay);

    return () => clearTimeout(timer);
  }, [isDecrypting, currentIndex, riddle, onDecryptionComplete]);

  // Reset when riddle changes
  useEffect(() => {
    if (isDecrypting) {
      setDisplayedText('');
      setCurrentIndex(0);
    }
  }, [riddle, isDecrypting]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: containerScale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  return (
    <Animated.View
      entering={FadeIn.duration(500)}
      style={[styles.container, containerStyle]}
    >
      {/* Glow background */}
      <Animated.View style={[styles.glowBackground, glowStyle]} />

      <View style={styles.textContainer}>
        <Text style={styles.riddleText}>
          {displayedText}
          {currentIndex < riddle.length && isDecrypting && (
            <AnimatedBlinkingCursor />
          )}
        </Text>
      </View>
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
    padding: 24,
    maxWidth: 340,
    position: 'relative',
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
  textContainer: {
    backgroundColor: 'rgba(10, 10, 10, 0.8)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(201, 168, 124, 0.3)',
  },
  riddleText: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 18,
    lineHeight: 28,
    color: COLORS.textPrimary,
    textAlign: 'center',
    fontStyle: 'italic',
    letterSpacing: 0.3,
  },
  cursor: {
    color: COLORS.roseGold,
    fontWeight: '300',
  },
});
