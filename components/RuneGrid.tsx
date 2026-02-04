import React, { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { COLORS, RUNE_CHARS } from '@/constants/theme';

const { width, height } = Dimensions.get('window');

interface RuneGridProps {
  isRevealing: boolean;
  shatterProgress: number;
}

const AnimatedText = Animated.createAnimatedComponent(Text);

interface RuneProps {
  char: string;
  index: number;
  row: number;
  col: number;
  totalRunes: number;
  isRevealing: boolean;
  shatterProgress: number;
}

function Rune({ char, index, row, col, totalRunes, isRevealing, shatterProgress }: RuneProps) {
  const glowPhase = useSharedValue(0);
  const floatY = useSharedValue(0);
  const floatX = useSharedValue(0);
  const scale = useSharedValue(1);
  const rotation = useSharedValue(0);

  useEffect(() => {
    // Staggered glow animation
    const delay = (index % 10) * 100;

    glowPhase.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );

    // Gentle floating
    floatY.value = withDelay(
      delay * 0.5,
      withRepeat(
        withSequence(
          withTiming(8, { duration: 2000 + Math.random() * 1000, easing: Easing.inOut(Easing.ease) }),
          withTiming(-8, { duration: 2000 + Math.random() * 1000, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );

    floatX.value = withDelay(
      delay * 0.3,
      withRepeat(
        withSequence(
          withTiming(4, { duration: 3000 + Math.random() * 1000, easing: Easing.inOut(Easing.ease) }),
          withTiming(-4, { duration: 3000 + Math.random() * 1000, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );
  }, []);

  // Shatter effect when revealing
  useEffect(() => {
    if (isRevealing && shatterProgress > 0) {
      const centerX = width / 2;
      const centerY = height / 2;
      const runeX = (col - 5) * 35;
      const runeY = (row - 8) * 40;

      const dirX = runeX - centerX;
      const dirY = runeY - centerY;
      const distance = Math.sqrt(dirX * dirX + dirY * dirY);

      const targetX = (dirX / distance) * 300 * (1 + Math.random() * 0.5);
      const targetY = (dirY / distance) * 300 * (1 + Math.random() * 0.5);

      floatX.value = withTiming(targetX, {
        duration: 800,
        easing: Easing.out(Easing.exp),
      });
      floatY.value = withTiming(targetY, {
        duration: 800,
        easing: Easing.out(Easing.exp),
      });
      scale.value = withTiming(0, {
        duration: 600,
        easing: Easing.in(Easing.ease),
      });
      rotation.value = withTiming(Math.random() * 720 - 360, {
        duration: 800,
      });
    }
  }, [isRevealing, shatterProgress]);

  const animatedStyle = useAnimatedStyle(() => {
    const glowColor = interpolate(
      glowPhase.value,
      [0, 0.5, 1],
      [0.3, 0.9, 0.3]
    );

    return {
      transform: [
        { translateX: floatX.value },
        { translateY: floatY.value },
        { scale: scale.value },
        { rotate: `${rotation.value}deg` },
      ],
      opacity: glowColor,
      textShadowColor: COLORS.glowRune,
      textShadowOffset: { width: 0, height: 0 },
      textShadowRadius: interpolate(glowPhase.value, [0, 1], [5, 15]),
    };
  });

  return (
    <AnimatedText style={[styles.rune, animatedStyle]}>
      {char}
    </AnimatedText>
  );
}

export function RuneGrid({ isRevealing, shatterProgress }: RuneGridProps) {
  const runes = useMemo(() => {
    const grid: { char: string; row: number; col: number }[] = [];
    const rows = 16;
    const cols = 10;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        // Create some gaps for visual interest
        if (Math.random() > 0.3) {
          grid.push({
            char: RUNE_CHARS[Math.floor(Math.random() * RUNE_CHARS.length)],
            row,
            col,
          });
        }
      }
    }

    return grid;
  }, []);

  return (
    <View style={styles.container}>
      {runes.map((rune, index) => (
        <View
          key={index}
          style={[
            styles.runeContainer,
            {
              left: rune.col * 35 + 15,
              top: rune.row * 40 + 80,
            },
          ]}
        >
          <Rune
            char={rune.char}
            index={index}
            row={rune.row}
            col={rune.col}
            totalRunes={runes.length}
            isRevealing={isRevealing}
            shatterProgress={shatterProgress}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  runeContainer: {
    position: 'absolute',
    width: 30,
    height: 35,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rune: {
    fontSize: 24,
    fontWeight: '300',
    color: COLORS.glowRune,
  },
});
