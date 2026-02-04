import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSpring,
  Easing,
  FadeIn,
  FadeOut,
  SlideInUp,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTextGeneration } from '@fastshot/ai';
import { COLORS, SPACING } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { useShakeDetection } from '@/hooks/useShakeDetection';
import { useProgressiveHaptics } from '@/hooks/useProgressiveHaptics';
import { useAudioEngine } from '@/hooks/useAudioEngine';
import { useGyroscope } from '@/hooks/useGyroscope';
import { RuneGrid } from '@/components/RuneGrid';
import { SilkVeil } from '@/components/SilkVeil';
import { RiddleWithGhostPhoto } from '@/components/RiddleWithGhostPhoto';
import { GlassmorphicCard } from '@/components/GlassmorphicCard';
import { LivingObsidianBackground } from '@/components/LivingObsidianBackground';
import { VisualTensionContainer } from '@/components/VisualTensionEffect';
import { FadeToObsidian } from '@/components/SmoothTransitions';
import { generateRiddle, generateVoidEchoRiddle, isVoidEchoNeeded } from '@/utils/riddleGenerator';
import { ContentMode, EchoMood } from '@/types/echo';

function PhoneShakeIcon() {
  return (
    <Svg width={32} height={32} viewBox="0 0 24 24" fill="none">
      <Path
        d="M16 1H8C6.9 1 6 1.9 6 3V21C6 22.1 6.9 23 8 23H16C17.1 23 18 22.1 18 21V3C18 1.9 17.1 1 16 1ZM12 22C11.45 22 11 21.55 11 21C11 20.45 11.45 20 12 20C12.55 20 13 20.45 13 21C13 21.55 12.55 22 12 22ZM16 18H8V4H16V18Z"
        fill={COLORS.textPrimary}
      />
      <Path
        d="M3 10L1 12L3 14M21 10L23 12L21 14"
        stroke={COLORS.roseGold}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function CloseIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 6L6 18M6 6L18 18"
        stroke={COLORS.textSecondary}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

type RevealPhase = 'waiting' | 'shaking' | 'shattering' | 'revealing' | 'complete';

export default function RevealScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    echoId: string;
    objects: string;
    mode: string;
    imageUri: string;
  }>();

  const { settings, updateEcho } = useApp();
  const [phase, setPhase] = useState<RevealPhase>('waiting');
  const [riddle, setRiddle] = useState('');
  const [shatterProgress, setShatterProgress] = useState(0);
  const [showExitTransition, setShowExitTransition] = useState(false);

  // Animated values
  const veilOpacity = useSharedValue(1);
  const instructionOpacity = useSharedValue(1);
  const riddleContainerOpacity = useSharedValue(0);
  const shakeIntensity = useSharedValue(0);
  const shakeAccumulator = useRef(0);

  // Premium hooks
  const { tiltX, tiltY } = useGyroscope({ sensitivity: 1.5, enabled: true });
  const { startBuildup, stopBuildup, climaxThump, glassShatter, silkRipple } = useProgressiveHaptics();
  const { playRevealSequence, playWhisperEffect } = useAudioEngine();
  const { generateText, data: aiRiddle, isLoading: isGenerating } = useTextGeneration();

  // Parse params
  const objects = params.objects ? JSON.parse(params.objects) : ['mystery'];
  const mode = (params.mode as ContentMode) || 'sfw';
  const echoId = params.echoId;
  const imageUri = params.imageUri ? decodeURIComponent(params.imageUri) : '';
  const isNSFWMode = mode === 'nsfw';

  // Generate riddle using AI
  useEffect(() => {
    if (phase === 'revealing' && !riddle) {
      generateAIRiddle();
    }
  }, [phase]);

  const generateAIRiddle = async () => {
    // Check if we need Void Echo fallback (AI couldn't identify objects)
    if (isVoidEchoNeeded(objects)) {
      const voidRiddle = generateVoidEchoRiddle(mode);
      setRiddle(voidRiddle);
      playWhisperEffect();
      return;
    }

    const objectList = objects.join(', ');
    const moodStyle = settings.selectedMood;

    // Extract descriptive attributes if available in the format "object (attributes)"
    const hasAttributes = objects.some((obj: string) => obj.includes('('));
    const attributeContext = hasAttributes
      ? 'Use the sensory attributes provided (texture, temperature, shape) to create vivid, tactile imagery. '
      : '';

    let prompt: string;
    if (isNSFWMode) {
      prompt = `You are a seductive mystery writer crafting intimate riddles.

Objects with attributes: "${objectList}"

${attributeContext}Generate a single sensual, erotic riddle that:
- Uses the object's texture and temperature to evoke physical sensation
- Creates metaphors connecting the object to physical desire and intimacy
- Addresses the reader directly ("you")
- Weaves in shadow, warmth, and forbidden longing

Keep it under 100 words. Be creative, evocative, and tastefully provocative.
Only output the riddle itself, nothing else.`;
    } else {
      prompt = `You are a mystical poet weaving enchanted riddles.

Objects with attributes: "${objectList}"
Mood: ${moodStyle}

${attributeContext}Generate a single ${moodStyle} riddle that:
- Transforms the object's physical qualities into metaphysical wonder
- Uses imagery of shadows, moonlight, secrets, and ancient mysteries
- Creates a sense of discovery and hidden meaning
- Evokes the texture and feeling of the object through poetic language

Keep it under 80 words. Be mysterious and evocative.
Only output the riddle itself, nothing else.`;
    }

    try {
      await generateText(prompt);
    } catch {
      const fallbackRiddle = generateRiddle(objects, mode, settings.selectedMood as EchoMood);
      setRiddle(fallbackRiddle);
    }
  };

  // Handle AI riddle result - whisper now synced to typewriter completion
  useEffect(() => {
    if (aiRiddle && !riddle) {
      setRiddle(aiRiddle);
      // Note: playWhisperEffect is now triggered via onTypewriterComplete
      // for precise audio-visual synchronization
    }
  }, [aiRiddle]);

  // Progressive shake handling with intensity buildup
  const handleShakeProgress = useCallback((intensity: number) => {
    if (phase !== 'waiting') return;

    shakeAccumulator.current += intensity;
    const normalizedIntensity = Math.min(shakeAccumulator.current / 5, 1);
    shakeIntensity.value = withSpring(normalizedIntensity, { damping: 15, stiffness: 100 });

    if (normalizedIntensity >= 0.9) {
      handleShakeComplete();
    }
  }, [phase]);

  const handleShakeComplete = useCallback(async () => {
    if (phase !== 'waiting') return;

    stopBuildup();
    await climaxThump();

    setPhase('shaking');

    setTimeout(async () => {
      setPhase('shattering');
      setShatterProgress(1);

      await glassShatter();
      await playRevealSequence();

      veilOpacity.value = withTiming(0, {
        duration: 800,
        easing: Easing.out(Easing.exp),
      });
      instructionOpacity.value = withTiming(0, { duration: 400 });
      shakeIntensity.value = withTiming(0, { duration: 500 });

      setTimeout(() => {
        setPhase('revealing');
        riddleContainerOpacity.value = withTiming(1, {
          duration: 600,
          easing: Easing.out(Easing.ease),
        });
      }, 800);
    }, 300);
  }, [phase, settings.hapticFeedback]);

  const handleShake = useCallback(() => {
    if (phase !== 'waiting') return;

    handleShakeProgress(0.3);

    if (shakeAccumulator.current < 0.5) {
      startBuildup();
      silkRipple();
    }
  }, [phase, handleShakeProgress, startBuildup, silkRipple]);

  const { isShaking } = useShakeDetection({
    threshold: 1.8,
    timeout: 300,
    onShake: handleShake,
  });

  useEffect(() => {
    if (isShaking && phase === 'waiting') {
      handleShakeProgress(0.15);
    }
  }, [isShaking]);

  const handleManualReveal = () => {
    if (phase === 'waiting') {
      shakeAccumulator.current = 5;
      handleShakeComplete();
    }
  };

  const handleDecryptionComplete = useCallback(() => {
    setPhase('complete');

    if (echoId && riddle) {
      updateEcho(echoId, { isRevealed: true, riddle });
    }
  }, [echoId, riddle, updateEcho, settings.hapticFeedback]);

  const handleClose = () => {
    setShowExitTransition(true);
    setTimeout(() => {
      router.back();
    }, 400);
  };

  const veilStyle = useAnimatedStyle(() => ({
    opacity: veilOpacity.value,
  }));

  const instructionStyle = useAnimatedStyle(() => ({
    opacity: instructionOpacity.value,
  }));

  const riddleStyle = useAnimatedStyle(() => ({
    opacity: riddleContainerOpacity.value,
  }));

  return (
    <View style={styles.container}>
      <LivingObsidianBackground tiltX={tiltX} tiltY={tiltY} isNSFWMode={isNSFWMode} />

      <VisualTensionContainer
        intensity={shakeIntensity}
        isActive={phase === 'waiting' && shakeAccumulator.current > 0.1}
      >
        <RuneGrid
          isRevealing={phase === 'shattering' || phase === 'revealing'}
          shatterProgress={shatterProgress}
        />

        <Animated.View style={[StyleSheet.absoluteFillObject, veilStyle]}>
          <SilkVeil
            tiltX={tiltX?.value || 0}
            tiltY={tiltY?.value || 0}
            opacity={1}
          />
        </Animated.View>

        <Pressable
          style={[styles.closeButton, { top: insets.top + SPACING.md }]}
          onPress={handleClose}
        >
          <CloseIcon />
        </Pressable>

        <View style={styles.content}>
          {phase === 'waiting' && (
            <Animated.View
              entering={FadeIn.delay(500)}
              style={[styles.instructionContainer, instructionStyle]}
            >
              <Pressable onPress={handleManualReveal} style={styles.shakePrompt}>
                <View style={styles.shakeIconContainer}>
                  <PhoneShakeIcon />
                </View>
                <Text style={styles.shakeTitle}>SHAKE TO REVEAL</Text>
                <Text style={styles.shakeSubtitle}>Unveil the hidden truth.</Text>

                {shakeAccumulator.current > 0.1 && (
                  <View style={styles.intensityBar}>
                    <View
                      style={[
                        styles.intensityFill,
                        { width: `${Math.min(shakeAccumulator.current / 5 * 100, 100)}%` },
                      ]}
                    />
                  </View>
                )}
              </Pressable>
            </Animated.View>
          )}

          {(phase === 'revealing' || phase === 'complete') && riddle && imageUri && (
            <Animated.View style={[styles.riddleContainer, riddleStyle]}>
              <RiddleWithGhostPhoto
                riddle={riddle}
                imageUri={imageUri}
                isDecrypting={phase === 'revealing'}
                onDecryptionComplete={handleDecryptionComplete}
                onTypewriterComplete={playWhisperEffect}
                isNSFWMode={isNSFWMode}
              />
            </Animated.View>
          )}

          {phase === 'revealing' && !riddle && isGenerating && (
            <Animated.View entering={FadeIn} style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Decrypting mysteries...</Text>
            </Animated.View>
          )}
        </View>

        {phase === 'complete' && (
          <Animated.View
            entering={SlideInUp.delay(300)}
            style={[styles.actionContainer, { paddingBottom: insets.bottom + SPACING.xl }]}
          >
            <GlassmorphicCard style={styles.actionCard}>
              <Pressable style={styles.actionButton} onPress={handleClose}>
                <Text style={styles.actionButtonText}>Save to Vault</Text>
              </Pressable>
            </GlassmorphicCard>
          </Animated.View>
        )}

        {isShaking && phase === 'waiting' && (
          <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.shakeIndicator}>
            <View style={styles.shakeRing} />
          </Animated.View>
        )}
      </VisualTensionContainer>

      <FadeToObsidian isActive={showExitTransition} duration={400} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.obsidian,
  },
  closeButton: {
    position: 'absolute',
    right: SPACING.md,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  instructionContainer: {
    alignItems: 'center',
  },
  shakePrompt: {
    alignItems: 'center',
    padding: SPACING.xl,
  },
  shakeIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(201, 168, 124, 0.1)',
    borderWidth: 2,
    borderColor: 'rgba(201, 168, 124, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.roseGold,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.4,
        shadowRadius: 20,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  shakeTitle: {
    fontFamily: Platform.OS === 'ios' ? 'Avenir Next' : 'sans-serif',
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: 4,
    marginBottom: SPACING.sm,
  },
  shakeSubtitle: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 15,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  intensityBar: {
    marginTop: SPACING.lg,
    width: 200,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  intensityFill: {
    height: '100%',
    backgroundColor: COLORS.roseGold,
    borderRadius: 2,
  },
  riddleContainer: {
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
  },
  loadingText: {
    color: COLORS.roseGold,
    fontSize: 16,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontStyle: 'italic',
  },
  actionContainer: {
    position: 'absolute',
    bottom: 0,
    left: SPACING.lg,
    right: SPACING.lg,
  },
  actionCard: {
    padding: SPACING.sm,
  },
  actionButton: {
    backgroundColor: COLORS.roseGold,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    alignItems: 'center',
  },
  actionButtonText: {
    color: COLORS.obsidian,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  shakeIndicator: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    pointerEvents: 'none',
  },
  shakeRing: {
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 3,
    borderColor: COLORS.roseGold,
    opacity: 0.3,
  },
});
