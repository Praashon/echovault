import React, { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions, Platform } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import Svg, { Rect, Defs, RadialGradient, Stop } from 'react-native-svg';

const { width, height } = Dimensions.get('window');

interface CinematicOverlayProps {
  showFilmGrain?: boolean;
  showVignette?: boolean;
  showTechData?: boolean;
  encryptionStatus?: string;
  coordinates?: string;
  timestamp?: string;
  isRecording?: boolean;
}

// Film grain effect using animated noise
function FilmGrain() {
  const grainPhase = useSharedValue(0);
  const intensity = useSharedValue(0.03);

  useEffect(() => {
    grainPhase.value = withRepeat(
      withTiming(1, { duration: 100, easing: Easing.linear }),
      -1
    );

    intensity.value = withRepeat(
      withSequence(
        withTiming(0.05, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.02, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, []);

  const grainStyle = useAnimatedStyle(() => ({
    opacity: intensity.value,
  }));

  // Create a grid of animated grain dots
  const grainDots = useMemo(() => {
    const dots = [];
    const gridSize = 8;
    for (let i = 0; i < gridSize * gridSize; i++) {
      dots.push(
        <GrainDot key={i} index={i} />
      );
    }
    return dots;
  }, []);

  return (
    <Animated.View style={[styles.filmGrain, grainStyle]} pointerEvents="none">
      <View style={styles.grainGrid}>
        {grainDots}
      </View>
    </Animated.View>
  );
}

function GrainDot({ index }: { index: number }) {
  const opacity = useSharedValue(Math.random());

  useEffect(() => {
    const delay = index * 10;
    opacity.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(Math.random() * 0.8, { duration: 50 + Math.random() * 100 }),
          withTiming(Math.random() * 0.3, { duration: 50 + Math.random() * 100 })
        ),
        -1
      )
    );
  }, []);

  const dotStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return <Animated.View style={[styles.grainDot, dotStyle]} />;
}

// Vignette effect
function Vignette({ intensity = 0.6 }: { intensity?: number }) {
  return (
    <View style={styles.vignetteContainer} pointerEvents="none">
      <Svg width={width} height={height}>
        <Defs>
          <RadialGradient id="vignetteGrad" cx="50%" cy="50%" rx="60%" ry="55%">
            <Stop offset="0%" stopColor="transparent" stopOpacity="0" />
            <Stop offset="50%" stopColor="transparent" stopOpacity="0" />
            <Stop offset="75%" stopColor="#000000" stopOpacity={intensity * 0.3} />
            <Stop offset="100%" stopColor="#000000" stopOpacity={intensity} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width={width} height={height} fill="url(#vignetteGrad)" />
      </Svg>
    </View>
  );
}

// Technical micro-typography overlay
function TechDataOverlay({
  encryptionStatus = 'AES-256',
  coordinates = '40.7128°N 74.0060°W',
  timestamp,
  isRecording = false,
}: {
  encryptionStatus?: string;
  coordinates?: string;
  timestamp?: string;
  isRecording?: boolean;
}) {
  const blink = useSharedValue(1);
  const scanLine = useSharedValue(0);

  useEffect(() => {
    blink.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 500 }),
        withTiming(0.3, { duration: 500 })
      ),
      -1,
      true
    );

    scanLine.value = withRepeat(
      withTiming(1, { duration: 3000, easing: Easing.linear }),
      -1
    );
  }, []);

  const blinkStyle = useAnimatedStyle(() => ({
    opacity: blink.value,
  }));

  const scanStyle = useAnimatedStyle(() => ({
    top: interpolate(scanLine.value, [0, 1], [0, height]),
    opacity: interpolate(scanLine.value, [0, 0.1, 0.9, 1], [0, 0.3, 0.3, 0]),
  }));

  const displayTime = timestamp || new Date().toISOString().split('T')[1].slice(0, 8);

  return (
    <View style={styles.techDataContainer} pointerEvents="none">
      {/* Top-left corner */}
      <View style={styles.cornerTL}>
        <View style={styles.cornerBracket}>
          <View style={[styles.bracketLine, styles.bracketH]} />
          <View style={[styles.bracketLine, styles.bracketV]} />
        </View>
        <View style={styles.techTextGroup}>
          <Text style={styles.techLabel}>ENC</Text>
          <Animated.View style={blinkStyle}>
            <Text style={styles.techValue}>{encryptionStatus}</Text>
          </Animated.View>
        </View>
      </View>

      {/* Top-right corner */}
      <View style={styles.cornerTR}>
        <View style={[styles.cornerBracket, styles.bracketFlipH]}>
          <View style={[styles.bracketLine, styles.bracketH]} />
          <View style={[styles.bracketLine, styles.bracketV]} />
        </View>
        <View style={[styles.techTextGroup, styles.alignRight]}>
          <Text style={styles.techLabel}>REC</Text>
          {isRecording && (
            <Animated.View style={[styles.recDot, blinkStyle]} />
          )}
        </View>
      </View>

      {/* Bottom-left corner */}
      <View style={styles.cornerBL}>
        <View style={[styles.cornerBracket, styles.bracketFlipV]}>
          <View style={[styles.bracketLine, styles.bracketH]} />
          <View style={[styles.bracketLine, styles.bracketV]} />
        </View>
        <View style={styles.techTextGroup}>
          <Text style={styles.techLabel}>LOC</Text>
          <Text style={styles.techValueSmall}>{coordinates}</Text>
        </View>
      </View>

      {/* Bottom-right corner */}
      <View style={styles.cornerBR}>
        <View style={[styles.cornerBracket, styles.bracketFlipH, styles.bracketFlipV]}>
          <View style={[styles.bracketLine, styles.bracketH]} />
          <View style={[styles.bracketLine, styles.bracketV]} />
        </View>
        <View style={[styles.techTextGroup, styles.alignRight]}>
          <Text style={styles.techLabel}>TIME</Text>
          <Text style={styles.techValue}>{displayTime}</Text>
        </View>
      </View>

      {/* Scan line */}
      <Animated.View style={[styles.scanLine, scanStyle]} />

      {/* Cross-hair guides */}
      <View style={styles.crosshairContainer}>
        <View style={styles.crosshairH} />
        <View style={styles.crosshairV} />
      </View>
    </View>
  );
}

export function CinematicOverlay({
  showFilmGrain = true,
  showVignette = true,
  showTechData = true,
  encryptionStatus,
  coordinates,
  timestamp,
  isRecording = false,
}: CinematicOverlayProps) {
  return (
    <View style={styles.container} pointerEvents="none">
      {showFilmGrain && <FilmGrain />}
      {showVignette && <Vignette intensity={0.5} />}
      {showTechData && (
        <TechDataOverlay
          encryptionStatus={encryptionStatus}
          coordinates={coordinates}
          timestamp={timestamp}
          isRecording={isRecording}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  filmGrain: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  grainGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  grainDot: {
    width: width / 8,
    height: height / 8,
    backgroundColor: 'rgba(200, 200, 200, 0.1)',
  },
  vignetteContainer: {
    ...StyleSheet.absoluteFillObject,
  },
  techDataContainer: {
    ...StyleSheet.absoluteFillObject,
    padding: 16,
  },
  cornerTL: {
    position: 'absolute',
    top: 16,
    left: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  cornerTR: {
    position: 'absolute',
    top: 16,
    right: 16,
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
  },
  cornerBL: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  cornerBR: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    flexDirection: 'row-reverse',
    alignItems: 'flex-end',
  },
  cornerBracket: {
    width: 20,
    height: 20,
    position: 'relative',
  },
  bracketLine: {
    position: 'absolute',
    backgroundColor: 'rgba(201, 168, 124, 0.5)',
  },
  bracketH: {
    top: 0,
    left: 0,
    width: 20,
    height: 1,
  },
  bracketV: {
    top: 0,
    left: 0,
    width: 1,
    height: 20,
  },
  bracketFlipH: {
    transform: [{ scaleX: -1 }],
  },
  bracketFlipV: {
    transform: [{ scaleY: -1 }],
  },
  techTextGroup: {
    marginHorizontal: 8,
  },
  alignRight: {
    alignItems: 'flex-end',
  },
  techLabel: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 8,
    color: 'rgba(201, 168, 124, 0.6)',
    letterSpacing: 1,
  },
  techValue: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 10,
    color: 'rgba(201, 168, 124, 0.8)',
    letterSpacing: 0.5,
  },
  techValueSmall: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 8,
    color: 'rgba(201, 168, 124, 0.7)',
    letterSpacing: 0.5,
  },
  recDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FF3B30',
    marginTop: 2,
  },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: 'rgba(201, 168, 124, 0.15)',
  },
  crosshairContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  crosshairH: {
    position: 'absolute',
    width: 40,
    height: 1,
    backgroundColor: 'rgba(201, 168, 124, 0.2)',
  },
  crosshairV: {
    position: 'absolute',
    width: 1,
    height: 40,
    backgroundColor: 'rgba(201, 168, 124, 0.2)',
  },
});
