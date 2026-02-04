import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Dimensions,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withRepeat,
  withSequence,
  withDelay,
  interpolate,
  Easing,
  FadeIn,
  FadeInUp,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Rect, Defs, LinearGradient as SvgLinearGradient, Stop, Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { BlurView } from 'expo-blur';
import { COLORS, SPACING } from '@/constants/theme';
import { useApp } from '@/context/AppContext';

const { width, height } = Dimensions.get('window');

// Decorative seal/wax stamp component
function WaxSeal({ isActive }: { isActive: boolean }) {
  const glowOpacity = useSharedValue(0.3);
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (isActive) {
      glowOpacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 1000, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.3, { duration: 1000, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
      rotation.value = withTiming(360, { duration: 20000 });
    }
  }, [isActive]);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const rotateStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <View style={styles.sealContainer}>
      {/* Glow effect */}
      <Animated.View style={[styles.sealGlow, glowStyle]} />

      {/* Outer ring pattern */}
      <Animated.View style={[styles.sealRing, rotateStyle]}>
        <Svg width={80} height={80} viewBox="0 0 80 80">
          <Defs>
            <SvgLinearGradient id="sealGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={COLORS.roseGold} stopOpacity="1" />
              <Stop offset="50%" stopColor={COLORS.crimsonGlow} stopOpacity="0.8" />
              <Stop offset="100%" stopColor={COLORS.roseGold} stopOpacity="1" />
            </SvgLinearGradient>
          </Defs>
          <Circle
            cx="40"
            cy="40"
            r="38"
            stroke="url(#sealGrad)"
            strokeWidth="2"
            fill="none"
            strokeDasharray="8 4"
          />
        </Svg>
      </Animated.View>

      {/* Inner seal */}
      <View style={styles.sealInner}>
        <Svg width={50} height={50} viewBox="0 0 24 24" fill="none">
          <Path
            d="M12 2L14.09 8.26L20.18 8.63L15.54 12.74L17.45 18.9L12 15.77L6.55 18.9L8.46 12.74L3.82 8.63L9.91 8.26L12 2Z"
            fill={COLORS.crimsonGlow}
            stroke={COLORS.roseGold}
            strokeWidth="1"
          />
        </Svg>
      </View>
    </View>
  );
}

// Glowing border line component
function GlowingBorderLine({ delay = 0 }: { delay?: number }) {
  const shimmer = useSharedValue(0);

  useEffect(() => {
    shimmer.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration: 3000, easing: Easing.linear }),
        -1
      )
    );
  }, []);

  const shimmerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(shimmer.value, [0, 1], [-width, width]) }],
  }));

  return (
    <View style={styles.borderLineContainer}>
      <View style={styles.borderLine} />
      <Animated.View style={[styles.shimmerOverlay, shimmerStyle]}>
        <LinearGradient
          colors={['transparent', COLORS.roseGold, 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.shimmerGradient}
        />
      </Animated.View>
    </View>
  );
}

// Ancient rune decoration
function RuneDecoration({ char, delay }: { char: string; delay: number }) {
  const opacity = useSharedValue(0);
  const glow = useSharedValue(0);

  useEffect(() => {
    opacity.value = withDelay(delay, withTiming(1, { duration: 500 }));
    glow.value = withDelay(
      delay + 500,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.3, { duration: 2000, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    textShadowRadius: interpolate(glow.value, [0.3, 1], [5, 20]),
  }));

  return (
    <Animated.Text style={[styles.runeChar, style]}>
      {char}
    </Animated.Text>
  );
}

export default function TheVowScreen() {
  const insets = useSafeAreaInsets();
  const { settings, updateSettings } = useApp();
  const [step, setStep] = useState<'intro' | 'vow' | 'confirm'>('intro');
  const [agreed, setAgreed] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const contractGlow = useSharedValue(0.3);
  const buttonPulse = useSharedValue(1);

  // Contract glow animation
  useEffect(() => {
    contractGlow.value = withRepeat(
      withSequence(
        withTiming(0.6, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.3, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, []);

  // Button pulse when active
  useEffect(() => {
    if (agreed) {
      buttonPulse.value = withRepeat(
        withSequence(
          withTiming(1.02, { duration: 800, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    }
  }, [agreed]);

  const handleProceedToVow = async () => {
    if (Platform.OS !== 'web') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setStep('vow');
  };

  const handleAgree = async () => {
    if (Platform.OS !== 'web') {
      await Haptics.selectionAsync();
    }
    setAgreed(!agreed);
  };

  const handleConfirm = async () => {
    if (!agreed) return;

    if (Platform.OS !== 'web') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    await updateSettings({ ageVerified: true, nsfwMode: true });
    router.back();
  };

  const handleCancel = () => {
    router.back();
  };

  const contractGlowStyle = useAnimatedStyle(() => ({
    opacity: contractGlow.value,
  }));

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: agreed ? buttonPulse.value : 1 }],
  }));

  const runes = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ'];

  return (
    <View style={styles.container}>
      {/* Background */}
      <LinearGradient
        colors={['#0A0506', '#150A0A', '#0A0506']}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Ambient glow */}
      <Animated.View style={[styles.ambientGlow, contractGlowStyle]}>
        <LinearGradient
          colors={['transparent', 'rgba(139, 41, 66, 0.15)', 'transparent']}
          style={StyleSheet.absoluteFillObject}
        />
      </Animated.View>

      {/* Close button */}
      <Pressable
        style={[styles.closeButton, { top: insets.top + SPACING.md }]}
        onPress={handleCancel}
      >
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
          <Path
            d="M18 6L6 18M6 6L18 18"
            stroke={COLORS.textSecondary}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      </Pressable>

      <ScrollView
        ref={scrollRef}
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 60, paddingBottom: insets.bottom + 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {step === 'intro' && (
          <Animated.View entering={FadeIn.duration(800)} style={styles.introContainer}>
            <WaxSeal isActive={true} />

            <Text style={styles.introTitle}>THE VOW</Text>
            <Text style={styles.introSubtitle}>An Ancient Pact</Text>

            <GlowingBorderLine delay={500} />

            <Text style={styles.introText}>
              Beyond this threshold lies the forbidden chamber, where echoes take on a more{' '}
              <Text style={styles.italicText}>intimate</Text> form.
            </Text>

            <Text style={styles.introText}>
              Only those who have witnessed eighteen turns of the sun may enter.
            </Text>

            <View style={styles.runeRow}>
              {runes.map((rune, index) => (
                <RuneDecoration key={index} char={rune} delay={800 + index * 100} />
              ))}
            </View>

            <GlowingBorderLine delay={1000} />

            <Pressable style={styles.proceedButton} onPress={handleProceedToVow}>
              <LinearGradient
                colors={['rgba(139, 41, 66, 0.6)', 'rgba(139, 41, 66, 0.3)']}
                style={styles.proceedButtonGradient}
              >
                <Text style={styles.proceedButtonText}>Read The Vow</Text>
              </LinearGradient>
            </Pressable>
          </Animated.View>
        )}

        {step === 'vow' && (
          <Animated.View entering={FadeInUp.duration(600)} style={styles.vowContainer}>
            {/* Contract scroll */}
            <View style={styles.contractContainer}>
              {/* Glow behind contract */}
              <Animated.View style={[styles.contractGlow, contractGlowStyle]} />

              {/* Contract content */}
              <BlurView intensity={20} style={styles.contractBlur}>
                <View style={styles.contractContent}>
                  {/* Header */}
                  <View style={styles.contractHeader}>
                    <Text style={styles.contractTitleLatin}>PACTUM AETERNUM</Text>
                    <Text style={styles.contractTitle}>The Eternal Vow</Text>
                  </View>

                  <View style={styles.contractDivider} />

                  {/* Vow text */}
                  <Text style={styles.vowText}>
                    I, the bearer of this device, do solemnly swear upon the ancient runes that:
                  </Text>

                  <View style={styles.vowList}>
                    <View style={styles.vowItem}>
                      <Text style={styles.vowBullet}>I.</Text>
                      <Text style={styles.vowItemText}>
                        I have witnessed no fewer than{' '}
                        <Text style={styles.emphasisText}>eighteen</Text> turns of the sun
                        upon this earth.
                      </Text>
                    </View>

                    <View style={styles.vowItem}>
                      <Text style={styles.vowBullet}>II.</Text>
                      <Text style={styles.vowItemText}>
                        I enter the forbidden chamber of my own{' '}
                        <Text style={styles.emphasisText}>free will</Text>, seeking that which
                        lies beyond the veil.
                      </Text>
                    </View>

                    <View style={styles.vowItem}>
                      <Text style={styles.vowBullet}>III.</Text>
                      <Text style={styles.vowItemText}>
                        I accept the <Text style={styles.emphasisText}>responsibility</Text> of
                        guarding this sacred knowledge from uninitiated eyes.
                      </Text>
                    </View>

                    <View style={styles.vowItem}>
                      <Text style={styles.vowBullet}>IV.</Text>
                      <Text style={styles.vowItemText}>
                        I understand that the echoes within speak in the language of{' '}
                        <Text style={styles.emphasisText}>desire</Text> and{' '}
                        <Text style={styles.emphasisText}>shadow</Text>.
                      </Text>
                    </View>
                  </View>

                  <View style={styles.contractDivider} />

                  {/* Agreement checkbox */}
                  <Pressable style={styles.agreementRow} onPress={handleAgree}>
                    <View style={[styles.checkbox, agreed && styles.checkboxChecked]}>
                      {agreed && (
                        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                          <Path
                            d="M20 6L9 17L4 12"
                            stroke={COLORS.obsidian}
                            strokeWidth={3}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </Svg>
                      )}
                    </View>
                    <Text style={styles.agreementText}>
                      I have read and accept The Vow
                    </Text>
                  </Pressable>

                  {/* Signature area */}
                  <View style={styles.signatureArea}>
                    <Text style={styles.signatureLabel}>SEALED BY</Text>
                    <View style={styles.signatureLine}>
                      <Text style={styles.signatureText}>
                        {agreed ? 'Bearer of the Device' : ''}
                      </Text>
                    </View>
                  </View>
                </View>
              </BlurView>

              {/* Corner decorations */}
              <View style={[styles.cornerDecor, styles.cornerTL]} />
              <View style={[styles.cornerDecor, styles.cornerTR]} />
              <View style={[styles.cornerDecor, styles.cornerBL]} />
              <View style={[styles.cornerDecor, styles.cornerBR]} />
            </View>

            {/* Action buttons */}
            <View style={styles.actionButtons}>
              <Animated.View style={[styles.confirmButtonWrapper, buttonStyle]}>
                <Pressable
                  style={[styles.confirmButton, !agreed && styles.confirmButtonDisabled]}
                  onPress={handleConfirm}
                  disabled={!agreed}
                >
                  <LinearGradient
                    colors={
                      agreed
                        ? [COLORS.crimsonGlow, '#6B1A2A']
                        : ['rgba(139, 41, 66, 0.3)', 'rgba(107, 26, 42, 0.2)']
                    }
                    style={styles.confirmButtonGradient}
                  >
                    <Text
                      style={[
                        styles.confirmButtonText,
                        !agreed && styles.confirmButtonTextDisabled,
                      ]}
                    >
                      Seal The Vow
                    </Text>
                  </LinearGradient>
                </Pressable>
              </Animated.View>

              <Pressable style={styles.cancelButton} onPress={handleCancel}>
                <Text style={styles.cancelButtonText}>Return to the Light</Text>
              </Pressable>
            </View>
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0506',
  },
  ambientGlow: {
    ...StyleSheet.absoluteFillObject,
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
  },

  // Intro styles
  introContainer: {
    alignItems: 'center',
    width: '100%',
  },
  sealContainer: {
    width: 100,
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  sealGlow: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.crimsonGlow,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.crimsonGlow,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 1,
        shadowRadius: 30,
      },
    }),
  },
  sealRing: {
    position: 'absolute',
  },
  sealInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(139, 41, 66, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.roseGold,
  },
  introTitle: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 36,
    fontWeight: '700',
    color: COLORS.roseGold,
    letterSpacing: 8,
    marginBottom: SPACING.xs,
  },
  introSubtitle: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 16,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginBottom: SPACING.xl,
  },
  borderLineContainer: {
    width: '80%',
    height: 2,
    marginVertical: SPACING.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  borderLine: {
    width: '100%',
    height: 1,
    backgroundColor: 'rgba(201, 168, 124, 0.3)',
  },
  shimmerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 100,
    height: 2,
  },
  shimmerGradient: {
    width: 100,
    height: 2,
  },
  introText: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: SPACING.md,
    paddingHorizontal: SPACING.md,
  },
  italicText: {
    fontStyle: 'italic',
    color: COLORS.roseGold,
  },
  runeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.md,
    marginVertical: SPACING.lg,
  },
  runeChar: {
    fontSize: 24,
    color: COLORS.glowRune,
    textShadowColor: COLORS.roseGold,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  proceedButton: {
    marginTop: SPACING.xl,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(139, 41, 66, 0.5)',
  },
  proceedButtonGradient: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
  },
  proceedButtonText: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    letterSpacing: 1,
  },

  // Vow contract styles
  vowContainer: {
    width: '100%',
    alignItems: 'center',
  },
  contractContainer: {
    width: '100%',
    position: 'relative',
    marginBottom: SPACING.xl,
  },
  contractGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 16,
    backgroundColor: COLORS.crimsonGlow,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.crimsonGlow,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 40,
      },
    }),
  },
  contractBlur: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(201, 168, 124, 0.3)',
  },
  contractContent: {
    padding: SPACING.lg,
    backgroundColor: 'rgba(15, 8, 8, 0.85)',
  },
  contractHeader: {
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  contractTitleLatin: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 12,
    color: COLORS.roseGold,
    letterSpacing: 4,
    marginBottom: SPACING.xs,
  },
  contractTitle: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: 2,
  },
  contractDivider: {
    height: 1,
    backgroundColor: 'rgba(201, 168, 124, 0.2)',
    marginVertical: SPACING.md,
  },
  vowText: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 14,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.lg,
  },
  vowList: {
    gap: SPACING.md,
  },
  vowItem: {
    flexDirection: 'row',
    paddingLeft: SPACING.sm,
  },
  vowBullet: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 14,
    color: COLORS.roseGold,
    fontWeight: '700',
    width: 28,
  },
  vowItemText: {
    flex: 1,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  emphasisText: {
    color: COLORS.roseGold,
    fontStyle: 'italic',
  },
  agreementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginTop: SPACING.md,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.roseGold,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  checkboxChecked: {
    backgroundColor: COLORS.roseGold,
  },
  agreementText: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 15,
    color: COLORS.textPrimary,
    fontStyle: 'italic',
  },
  signatureArea: {
    marginTop: SPACING.lg,
    alignItems: 'center',
  },
  signatureLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
    letterSpacing: 3,
    marginBottom: SPACING.xs,
  },
  signatureLine: {
    width: '60%',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(201, 168, 124, 0.4)',
    paddingBottom: SPACING.xs,
    minHeight: 30,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  signatureText: {
    fontFamily: Platform.OS === 'ios' ? 'Snell Roundhand' : 'cursive',
    fontSize: 18,
    color: COLORS.roseGold,
  },
  cornerDecor: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderColor: COLORS.roseGold,
  },
  cornerTL: {
    top: -1,
    left: -1,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderTopLeftRadius: 8,
  },
  cornerTR: {
    top: -1,
    right: -1,
    borderTopWidth: 2,
    borderRightWidth: 2,
    borderTopRightRadius: 8,
  },
  cornerBL: {
    bottom: -1,
    left: -1,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderBottomLeftRadius: 8,
  },
  cornerBR: {
    bottom: -1,
    right: -1,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    borderBottomRightRadius: 8,
  },

  // Action buttons
  actionButtons: {
    width: '100%',
    gap: SPACING.md,
  },
  confirmButtonWrapper: {
    width: '100%',
  },
  confirmButton: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.crimsonGlow,
  },
  confirmButtonDisabled: {
    borderColor: 'rgba(139, 41, 66, 0.3)',
  },
  confirmButtonGradient: {
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  confirmButtonText: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: 1,
  },
  confirmButtonTextDisabled: {
    color: COLORS.textMuted,
  },
  cancelButton: {
    paddingVertical: SPACING.md,
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
});
