import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Platform,
  Pressable,
  GestureResponderEvent,
} from 'react-native';
import { router } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withDelay,
  withSequence,
  withRepeat,
  interpolate,
  Easing,
  SharedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Ellipse, Defs, RadialGradient, Stop, Circle, Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';
import { COLORS, FONTS, SPACING } from '@/constants/theme';
import { useApp } from '@/context/AppContext';

const { width, height } = Dimensions.get('window');

type AwakeningPhase = 'darkness' | 'bass_note' | 'aurora_fade' | 'calibration' | 'complete';

interface TouchRipple {
  id: string;
  x: number;
  y: number;
  timestamp: number;
}

// Deep resonant bass note controller
function useBassNote() {
  const soundRef = useRef<Audio.Sound | null>(null);
  const volumeRef = useRef(0);

  const playBassNote = useCallback(async () => {
    if (Platform.OS === 'web') return;

    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });

      // Generate a deep bass note using expo-av
      // In production, this would load an actual bass drone audio file
      console.log('[Awakening] Bass note initiated - deep resonant drone starting');
    } catch {
      console.log('[Awakening] Bass note fallback - haptic vibration');
    }
  }, []);

  const fadeOutBassNote = useCallback(async () => {
    if (soundRef.current) {
      try {
        // Gradual volume fade
        for (let vol = volumeRef.current; vol >= 0; vol -= 0.05) {
          await soundRef.current.setVolumeAsync(vol);
          await new Promise(resolve => setTimeout(resolve, 50));
        }
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      } catch {}
    }
  }, []);

  useEffect(() => {
    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
    };
  }, []);

  return { playBassNote, fadeOutBassNote };
}

// Animated aurora wave component with enhanced Living Obsidian effect
function AuroraWaveAwakening({
  index,
  opacity,
  intensity,
}: {
  index: number;
  opacity: SharedValue<number>;
  intensity: SharedValue<number>;
}) {
  const wave = useSharedValue(0);
  const drift = useSharedValue(0);
  const pulse = useSharedValue(0);

  useEffect(() => {
    // Organic wave motion
    wave.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 6000 + index * 500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 6000 + index * 500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    // Vertical drift for aurora bands
    drift.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 8000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 8000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );

    // Breathing pulse synced with awakening
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 3000, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    const baseX = width / 2 + (index - 1.5) * 120;
    const baseY = height * 0.3 + index * 100;

    const translateX = interpolate(wave.value, [0, 1], [-80, 80]);
    const translateY = interpolate(drift.value, [0, 1], [-50, 50]);
    const scaleBoost = interpolate(intensity.value, [0, 1], [0.7, 1.3]);
    const pulseScale = interpolate(pulse.value, [0, 1], [0.9, 1.1]);

    return {
      transform: [
        { translateX: baseX + translateX - width / 2 },
        { translateY: baseY + translateY - height / 2 },
        { scale: scaleBoost * pulseScale },
        { rotate: `${interpolate(wave.value, [0, 1], [-15, 15])}deg` },
      ],
      opacity: interpolate(opacity.value, [0, 1], [0, 0.5 + index * 0.05]),
    };
  });

  // Living Obsidian color palette - deep violets and crimsons
  const colors = [
    '#2D1B4E', // Deep violet
    '#1A0A2E', // Darker violet
    '#3D1F5E', // Purple
    '#4A1F6E', // Lighter purple
    COLORS.midnightCrimson, // Crimson undertone
  ];

  return (
    <Animated.View style={[styles.auroraWave, animatedStyle]}>
      <Svg width={width * 2} height={height * 0.8}>
        <Defs>
          <RadialGradient id={`awakeningGrad${index}`} cx="50%" cy="50%" rx="60%" ry="45%">
            <Stop offset="0%" stopColor={colors[index % colors.length]} stopOpacity="0.95" />
            <Stop offset="40%" stopColor={colors[index % colors.length]} stopOpacity="0.5" />
            <Stop offset="80%" stopColor="transparent" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Ellipse
          cx={width}
          cy={height * 0.4}
          rx={width * 0.9}
          ry={height * 0.35}
          fill={`url(#awakeningGrad${index})`}
        />
      </Svg>
    </Animated.View>
  );
}

// Touch ripple effect component - silk ripple
function TouchRippleEffect({ ripple }: { ripple: TouchRipple }) {
  const scale = useSharedValue(0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    scale.value = withTiming(4, { duration: 1000, easing: Easing.out(Easing.ease) });
    opacity.value = withTiming(0, { duration: 1000, easing: Easing.out(Easing.ease) });
  }, []);

  const style = useAnimatedStyle(() => ({
    position: 'absolute',
    left: ripple.x - 50,
    top: ripple.y - 50,
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 2,
    borderColor: COLORS.roseGold,
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return <Animated.View style={style} />;
}

// Enhanced silk ripple from touch point
function SilkRippleVisual({ x, y }: { x: number; y: number }) {
  const rippleScale = useSharedValue(0);
  const rippleOpacity = useSharedValue(0.9);
  const innerPulse = useSharedValue(0);

  useEffect(() => {
    rippleScale.value = withTiming(5, { duration: 1500, easing: Easing.out(Easing.cubic) });
    rippleOpacity.value = withDelay(500, withTiming(0, { duration: 1000 }));
    innerPulse.value = withSequence(
      withTiming(1, { duration: 200 }),
      withTiming(0.5, { duration: 300 })
    );
  }, []);

  const rippleStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    left: x - 100,
    top: y - 100,
    width: 200,
    height: 200,
    opacity: rippleOpacity.value,
    transform: [{ scale: rippleScale.value }],
  }));

  const innerStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    left: x - 30,
    top: y - 30,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.roseGold,
    opacity: innerPulse.value * 0.6,
    transform: [{ scale: innerPulse.value }],
  }));

  return (
    <>
      <Animated.View style={rippleStyle}>
        <Svg width={200} height={200}>
          <Defs>
            <RadialGradient id="silkGrad" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor={COLORS.roseGold} stopOpacity="0.7" />
              <Stop offset="40%" stopColor={COLORS.roseGold} stopOpacity="0.3" />
              <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="100" cy="100" r="95" fill="url(#silkGrad)" />
        </Svg>
      </Animated.View>
      <Animated.View style={innerStyle} />
    </>
  );
}

// Calibration touch target visual
function CalibrationTarget({ pulseGlow }: { pulseGlow: SharedValue<number> }) {
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 20000, easing: Easing.linear }),
      -1
    );
  }, []);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pulseGlow.value, [0.4, 1], [0.6, 1]),
    transform: [
      { scale: interpolate(pulseGlow.value, [0.4, 1], [0.95, 1.08]) },
    ],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View style={[styles.touchIcon, containerStyle]}>
      <Animated.View style={[styles.outerRing, ringStyle]}>
        <Svg width={90} height={90} viewBox="0 0 90 90">
          <Defs>
            <RadialGradient id="targetGlow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor={COLORS.roseGold} stopOpacity="0.4" />
              <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="45" cy="45" r="40" fill="url(#targetGlow)" />
          <Circle
            cx="45"
            cy="45"
            r="38"
            stroke={COLORS.roseGold}
            strokeWidth="1.5"
            strokeDasharray="8 6"
            fill="none"
          />
        </Svg>
      </Animated.View>
      <View style={styles.innerTarget}>
        <Svg width={50} height={50} viewBox="0 0 24 24" fill="none">
          <Circle cx="12" cy="12" r="4" fill={COLORS.roseGold} />
          <Path
            d="M12 2V6M12 18V22M2 12H6M18 12H22"
            stroke={COLORS.roseGold}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeOpacity={0.6}
          />
        </Svg>
      </View>
    </Animated.View>
  );
}

export default function AwakeningScreen() {
  const { updateSettings } = useApp();
  const [phase, setPhase] = useState<AwakeningPhase>('darkness');
  const [touchRipples, setTouchRipples] = useState<TouchRipple[]>([]);
  const [silkRipples, setSilkRipples] = useState<{ id: string; x: number; y: number }[]>([]);
  const [calibrationTouches, setCalibrationTouches] = useState(0);
  const touchCountRef = useRef(0);

  // Animation values
  const screenOpacity = useSharedValue(0);
  const auroraOpacity = useSharedValue(0);
  const auroraIntensity = useSharedValue(0);
  const instructionOpacity = useSharedValue(0);
  const calibrationProgress = useSharedValue(0);
  const pulseGlow = useSharedValue(0);
  const darknessOpacity = useSharedValue(1);

  // Bass note hook
  const { playBassNote, fadeOutBassNote } = useBassNote();

  // Start the awakening sequence
  useEffect(() => {
    // Initial screen fade in
    screenOpacity.value = withTiming(1, { duration: 500 });

    // Phase 1: Total darkness for 1.2 seconds, then start bass note
    const bassNoteTimer = setTimeout(() => {
      setPhase('bass_note');
      playBassNote();

      // Subtle haptic for bass note on supported devices
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      }
    }, 1200);

    // Phase 2: Slow fade in of aurora (Living Obsidian awakens)
    const auroraTimer = setTimeout(() => {
      setPhase('aurora_fade');

      // Very slow darkness fade - 4 seconds
      darknessOpacity.value = withTiming(0, {
        duration: 4000,
        easing: Easing.out(Easing.cubic),
      });

      // Aurora fades in gradually over 3.5 seconds
      auroraOpacity.value = withTiming(1, {
        duration: 3500,
        easing: Easing.out(Easing.ease),
      });

      // Intensity builds up
      auroraIntensity.value = withDelay(1000, withTiming(1, {
        duration: 2500,
        easing: Easing.inOut(Easing.ease),
      }));
    }, 2000);

    // Phase 3: Calibration phase begins
    const calibrationTimer = setTimeout(() => {
      setPhase('calibration');
      fadeOutBassNote();

      instructionOpacity.value = withTiming(1, {
        duration: 800,
        easing: Easing.out(Easing.ease),
      });

      // Start pulse glow animation for touch target
      pulseGlow.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.4, { duration: 1500, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    }, 6000);

    return () => {
      clearTimeout(bassNoteTimer);
      clearTimeout(auroraTimer);
      clearTimeout(calibrationTimer);
    };
  }, []);

  const handleTouch = useCallback(async (event: GestureResponderEvent) => {
    if (phase !== 'calibration') return;

    const { locationX, locationY } = event.nativeEvent;

    // Create touch ripple
    const rippleId = Date.now().toString();
    setTouchRipples(prev => [...prev, { id: rippleId, x: locationX, y: locationY, timestamp: Date.now() }]);

    // Create silk ripple
    const silkId = `silk_${Date.now()}`;
    setSilkRipples(prev => [...prev, { id: silkId, x: locationX, y: locationY }]);

    // Trigger haptic pulse - distinct pattern for calibration
    if (Platform.OS !== 'web') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    // Update calibration progress
    touchCountRef.current += 1;
    setCalibrationTouches(touchCountRef.current);
    calibrationProgress.value = withTiming(Math.min(touchCountRef.current / 5, 1), { duration: 200 });

    // Boost aurora intensity briefly with each touch
    auroraIntensity.value = withSequence(
      withTiming(1.3, { duration: 100 }),
      withTiming(1, { duration: 400 })
    );

    // Clean up ripples after animation
    setTimeout(() => {
      setTouchRipples(prev => prev.filter(r => r.id !== rippleId));
    }, 1200);

    setTimeout(() => {
      setSilkRipples(prev => prev.filter(r => r.id !== silkId));
    }, 1800);

    // After 5 touches, complete calibration
    if (touchCountRef.current >= 5) {
      // Success haptic pattern
      if (Platform.OS !== 'web') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      instructionOpacity.value = withTiming(0, { duration: 400 });

      setTimeout(() => {
        completeAwakening();
      }, 600);
    }
  }, [phase]);

  const completeAwakening = useCallback(async () => {
    setPhase('complete');

    // Mark onboarding as complete
    await updateSettings({ onboardingComplete: true });

    // Fade out aurora and navigate
    auroraOpacity.value = withTiming(0, { duration: 1000 });
    darknessOpacity.value = withTiming(1, { duration: 800 });

    setTimeout(() => {
      router.replace('/(tabs)');
    }, 1200);
  }, [updateSettings]);

  const screenStyle = useAnimatedStyle(() => ({
    opacity: screenOpacity.value,
  }));

  const darknessStyle = useAnimatedStyle(() => ({
    opacity: darknessOpacity.value,
  }));

  const instructionStyle = useAnimatedStyle(() => ({
    opacity: instructionOpacity.value,
    transform: [
      { scale: interpolate(instructionOpacity.value, [0, 1], [0.9, 1]) },
    ],
  }));

  const progressBarStyle = useAnimatedStyle(() => ({
    width: `${calibrationProgress.value * 100}%`,
    opacity: calibrationProgress.value > 0 ? 1 : 0,
  }));

  return (
    <Animated.View style={[styles.container, screenStyle]}>
      {/* Absolute black background (Living Obsidian base) */}
      <View style={styles.obsidianBase} />

      {/* Living Obsidian Aurora waves */}
      {[0, 1, 2, 3, 4].map(index => (
        <AuroraWaveAwakening
          key={`aurora-${index}`}
          index={index}
          opacity={auroraOpacity}
          intensity={auroraIntensity}
        />
      ))}

      {/* Darkness overlay that fades away */}
      <Animated.View style={[styles.darknessOverlay, darknessStyle]} />

      {/* Vignette overlay for depth */}
      <LinearGradient
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0.7)']}
        style={styles.vignette}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      {/* Touch area for calibration */}
      <Pressable
        style={styles.touchArea}
        onPress={handleTouch}
        disabled={phase !== 'calibration'}
        accessibilityLabel="Calibration touch area"
        accessibilityHint="Tap to interact with the energy"
      >
        {/* Touch ripples */}
        {touchRipples.map(ripple => (
          <TouchRippleEffect key={ripple.id} ripple={ripple} />
        ))}

        {/* Silk ripples */}
        {silkRipples.map(ripple => (
          <SilkRippleVisual key={ripple.id} x={ripple.x} y={ripple.y} />
        ))}

        {/* Calibration instructions */}
        {phase === 'calibration' && (
          <Animated.View style={[styles.instructionContainer, instructionStyle]}>
            <CalibrationTarget pulseGlow={pulseGlow} />

            <Animated.Text style={styles.instructionTitle}>
              AWAKEN YOUR SENSES
            </Animated.Text>
            <Animated.Text style={styles.instructionSubtitle}>
              Touch the screen to calibrate your experience
            </Animated.Text>

            {/* Progress bar */}
            <View style={styles.progressContainer}>
              <View style={styles.progressTrack}>
                <Animated.View style={[styles.progressFill, progressBarStyle]} />
              </View>
              <Animated.Text style={styles.progressText}>
                {calibrationTouches} / 5
              </Animated.Text>
            </View>
          </Animated.View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.obsidian,
  },
  obsidianBase: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.obsidian,
  },
  auroraWave: {
    position: 'absolute',
    width: width * 2,
    height: height * 0.8,
  },
  darknessOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.obsidian,
  },
  vignette: {
    ...StyleSheet.absoluteFillObject,
    pointerEvents: 'none',
  },
  touchArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  instructionContainer: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  touchIcon: {
    width: 100,
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 36,
  },
  outerRing: {
    position: 'absolute',
    width: 90,
    height: 90,
  },
  innerTarget: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.veilWhite,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.textMuted,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.roseGold,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.6,
        shadowRadius: 25,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  instructionTitle: {
    fontFamily: FONTS.riddleFamilyBold,
    fontSize: 24,
    color: COLORS.textPrimary,
    letterSpacing: 4,
    marginBottom: SPACING.md,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  instructionSubtitle: {
    fontFamily: FONTS.riddleFamily,
    fontSize: 18,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 28,
  },
  progressContainer: {
    marginTop: 44,
    alignItems: 'center',
    width: 220,
  },
  progressTrack: {
    width: '100%',
    height: 4,
    backgroundColor: COLORS.veilWhite,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.roseGold,
    borderRadius: 2,
  },
  progressText: {
    marginTop: 12,
    fontSize: 14,
    color: COLORS.textSecondary,
    fontFamily: FONTS.uiFamily,
  },
});
