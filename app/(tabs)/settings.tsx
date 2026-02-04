import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  ScrollView,
  GestureResponderEvent,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withRepeat,
  withSequence,
  withSpring,
  interpolate,
  Easing,
  FadeIn,
  FadeInUp,
  SharedValue,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Defs, Stop, Circle, RadialGradient } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import * as LocalAuthentication from 'expo-local-authentication';
import { BlurView } from 'expo-blur';
import { COLORS, SPACING } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { LivingObsidianBackground } from '@/components/LivingObsidianBackground';
import { useGyroscope } from '@/hooks/useGyroscope';
import { EchoMood } from '@/types/echo';

// Glassmorphic Card with reactive hover-like effects
interface GlassCardProps {
  children: React.ReactNode;
  style?: object;
  onPress?: () => void;
  glowColor?: string;
  isActive?: boolean;
  delayIndex?: number;
}

function GlassCard({
  children,
  style,
  onPress,
  glowColor = COLORS.roseGold,
  isActive = false,
  delayIndex = 0,
}: GlassCardProps) {
  const scale = useSharedValue(1);
  const glowOpacity = useSharedValue(0);
  const borderGlow = useSharedValue(0);

  useEffect(() => {
    if (isActive) {
      glowOpacity.value = withRepeat(
        withSequence(
          withTiming(0.8, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.3, { duration: 1500, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    }
  }, [isActive]);

  const handlePressIn = () => {
    scale.value = withTiming(0.98, { duration: 100 });
    glowOpacity.value = withTiming(1, { duration: 150 });
    borderGlow.value = withTiming(1, { duration: 150 });
  };

  const handlePressOut = () => {
    scale.value = withTiming(1, { duration: 150 });
    glowOpacity.value = withTiming(isActive ? 0.5 : 0, { duration: 200 });
    borderGlow.value = withTiming(0, { duration: 200 });
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const borderStyle = useAnimatedStyle(() => ({
    borderColor: `rgba(201, 168, 124, ${interpolate(borderGlow.value, [0, 1], [0.2, 0.6])})`,
  }));

  const content = (
    <Animated.View
      entering={FadeInUp.delay(100 + delayIndex * 80).duration(400)}
      style={[styles.glassCard, animatedStyle, borderStyle, style]}
    >
      {/* Inner glow effect */}
      <Animated.View style={[styles.cardGlow, glowStyle]}>
        <LinearGradient
          colors={[`${glowColor}15`, 'transparent']}
          style={StyleSheet.absoluteFillObject}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
      </Animated.View>

      <BlurView intensity={20} style={styles.cardBlur}>
        <View style={styles.cardContent}>{children}</View>
      </BlurView>
    </Animated.View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut}>
        {content}
      </Pressable>
    );
  }

  return content;
}

// Animated NSFW Flame Icon with hover glow
function AnimatedFlameIcon({
  isActive,
  proximity,
}: {
  isActive: boolean;
  proximity: SharedValue<number>;
}) {
  const flicker = useSharedValue(0);

  useEffect(() => {
    if (isActive) {
      flicker.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 150 + Math.random() * 100 }),
          withTiming(0.6, { duration: 100 + Math.random() * 50 }),
          withTiming(0.9, { duration: 120 })
        ),
        -1,
        true
      );
    } else {
      flicker.value = withTiming(0.4, { duration: 300 });
    }
  }, [isActive]);

  const containerStyle = useAnimatedStyle(() => {
    const proximityBoost = proximity.value * 0.3;
    return {
      transform: [
        { scale: 1 + interpolate(flicker.value, [0, 1], [0, 0.08]) + proximityBoost },
      ],
      opacity: isActive
        ? interpolate(flicker.value, [0, 1], [0.85, 1])
        : 0.5 + proximity.value * 0.3,
    };
  });

  const glowStyle = useAnimatedStyle(() => ({
    opacity: isActive
      ? interpolate(flicker.value, [0.6, 1], [0.4, 0.9])
      : 0.1 + proximity.value * 0.5,
    transform: [{ scale: 1 + proximity.value * 0.2 }],
  }));

  return (
    <Animated.View style={[styles.iconContainer, containerStyle]}>
      <Animated.View style={[styles.iconGlow, glowStyle]}>
        <Svg width={60} height={60}>
          <Defs>
            <RadialGradient id="flameGlow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor="#FF6B35" stopOpacity="0.8" />
              <Stop offset="60%" stopColor="#FF6B35" stopOpacity="0.3" />
              <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="30" cy="30" r="28" fill="url(#flameGlow)" />
        </Svg>
      </Animated.View>

      <Svg width={28} height={28} viewBox="0 0 24 24" fill="none">
        <Path
          d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z"
          fill="rgba(255, 107, 53, 0.15)"
        />
        <Path
          d="M12 2C6.5 2 2 6.5 2 12C2.73 8.84 4.64 6.09 7.5 4.5C7.5 7.5 9 11 12 12C10 9 10 6 12 2ZM12 12C14 14 15.5 15 16.5 15.5C14.5 18 12 19 9.5 18.5C11 17 12 15 12 12ZM17.5 10C18.33 11.33 18.67 12.67 18.5 14C20 12 20.5 9 19 6C19 8 18.5 9.5 17.5 10Z"
          fill={isActive ? '#FF6B35' : COLORS.textMuted}
        />
      </Svg>
    </Animated.View>
  );
}

// Animated Vault Orb Icon with hover glow
function AnimatedVaultOrb({
  proximity,
}: {
  proximity: SharedValue<number>;
}) {
  const rotation = useSharedValue(0);
  const pulse = useSharedValue(0);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 20000, easing: Easing.linear }),
      -1
    );

    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2500, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 2500, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, []);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${rotation.value}deg` },
      { scale: 1 + interpolate(pulse.value, [0, 1], [0, 0.05]) + proximity.value * 0.15 },
    ],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.3 + interpolate(pulse.value, [0, 1], [0.1, 0.4]) + proximity.value * 0.4,
    transform: [{ scale: 1 + proximity.value * 0.3 }],
  }));

  return (
    <Animated.View style={[styles.iconContainer, containerStyle]}>
      <Animated.View style={[styles.iconGlow, glowStyle]}>
        <Svg width={60} height={60}>
          <Defs>
            <RadialGradient id="vaultGlow" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor={COLORS.roseGold} stopOpacity="0.9" />
              <Stop offset="50%" stopColor={COLORS.roseGold} stopOpacity="0.4" />
              <Stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="30" cy="30" r="28" fill="url(#vaultGlow)" />
        </Svg>
      </Animated.View>

      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Circle cx="12" cy="12" r="10" stroke={COLORS.roseGold} strokeWidth="1.5" fill="none" />
        <Circle cx="12" cy="12" r="4" fill={COLORS.roseGold} />
        <Path
          d="M12 2V6M12 18V22M2 12H6M18 12H22"
          stroke={COLORS.roseGold}
          strokeWidth="1.5"
          strokeOpacity="0.5"
          strokeLinecap="round"
        />
      </Svg>
    </Animated.View>
  );
}

// Mood pill button
function MoodPill({ mood, isSelected, onPress }: { mood: EchoMood; isSelected: boolean; onPress: () => void }) {
  const scale = useSharedValue(1);
  const glow = useSharedValue(isSelected ? 1 : 0);

  useEffect(() => {
    glow.value = withTiming(isSelected ? 1 : 0, { duration: 200 });
  }, [isSelected]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    backgroundColor: `rgba(201, 168, 124, ${interpolate(glow.value, [0, 1], [0.05, 0.25])})`,
    borderColor: `rgba(201, 168, 124, ${interpolate(glow.value, [0, 1], [0.2, 0.7])})`,
  }));

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => { scale.value = withTiming(0.95, { duration: 100 }); }}
      onPressOut={() => { scale.value = withTiming(1, { duration: 150 }); }}
    >
      <Animated.View style={[styles.moodPill, style]}>
        <Text style={[styles.moodPillText, isSelected && styles.moodPillTextActive]}>
          {mood.charAt(0).toUpperCase() + mood.slice(1)}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

// Toggle Switch
function PremiumToggle({ value, onToggle }: { value: boolean; onToggle: () => void }) {
  const translateX = useSharedValue(value ? 20 : 0);
  const bgOpacity = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    translateX.value = withSpring(value ? 20 : 0, { damping: 15, stiffness: 200 });
    bgOpacity.value = withTiming(value ? 1 : 0, { duration: 200 });
  }, [value]);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    backgroundColor: value ? '#fff' : COLORS.textSecondary,
  }));

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: `rgba(139, 41, 66, ${interpolate(bgOpacity.value, [0, 1], [0.3, 0.8])})`,
    borderColor: `rgba(201, 168, 124, ${interpolate(bgOpacity.value, [0, 1], [0.2, 0.5])})`,
  }));

  return (
    <Pressable onPress={onToggle}>
      <Animated.View style={[styles.toggleTrack, trackStyle]}>
        <Animated.View style={[styles.toggleThumb, thumbStyle]} />
      </Animated.View>
    </Pressable>
  );
}

// Haptic slider
function HapticSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const fillWidth = useSharedValue(value * 100);

  useEffect(() => {
    fillWidth.value = withTiming(value * 100, { duration: 150 });
  }, [value]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${fillWidth.value}%` }));
  const thumbStyle = useAnimatedStyle(() => ({ left: `${fillWidth.value}%` }));

  const handleTouch = (event: GestureResponderEvent) => {
    const { locationX } = event.nativeEvent;
    const newValue = Math.max(0, Math.min(1, locationX / 180));
    onChange(newValue);
    if (Platform.OS !== 'web') Haptics.selectionAsync();
  };

  return (
    <Pressable onPress={handleTouch} style={styles.sliderContainer}>
      <View style={styles.sliderTrack}>
        <Animated.View style={[styles.sliderFill, fillStyle]} />
      </View>
      <Animated.View style={[styles.sliderThumb, thumbStyle]} />
    </Pressable>
  );
}

export default function SanctuaryScreen() {
  const insets = useSafeAreaInsets();
  const { settings, updateSettings, echoes } = useApp();
  const { tiltX, tiltY } = useGyroscope({ sensitivity: 1.2, enabled: true });
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  const flameProximity = useSharedValue(0);
  const vaultProximity = useSharedValue(0);

  const isNSFW = settings.nsfwMode && settings.ageVerified;
  const moods: EchoMood[] = ['mystical', 'sensual', 'playful', 'enigmatic'];

  useEffect(() => {
    const checkBiometric = async () => {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        setBiometricAvailable(hasHardware && isEnrolled);
      } catch {
        setBiometricAvailable(false);
      }
    };
    checkBiometric();
  }, []);

  const handleNSFWToggle = async () => {
    if (Platform.OS !== 'web') await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!settings.nsfwMode) {
      if (!settings.ageVerified) router.push('/the-vow');
      else await updateSettings({ nsfwMode: true });
    } else {
      await updateSettings({ nsfwMode: false });
    }
  };

  const handleMoodSelect = async (mood: EchoMood) => {
    if (Platform.OS !== 'web') await Haptics.selectionAsync();
    await updateSettings({ selectedMood: mood });
  };

  const handlePrivacyLock = async () => {
    if (!biometricAvailable) {
      Alert.alert('Not Available', 'Biometric authentication is not set up on this device.');
      return;
    }
    if (Platform.OS !== 'web') await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (!settings.biometricLock) {
      const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Authenticate to enable biometric lock' });
      if (result.success) {
        await updateSettings({ biometricLock: true });
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } else {
      await updateSettings({ biometricLock: false });
    }
  };

  return (
    <View style={styles.container}>
      <LivingObsidianBackground tiltX={tiltX} tiltY={tiltY} isNSFWMode={isNSFW} />
      <LinearGradient colors={['rgba(0,0,0,0.4)', 'transparent', 'rgba(0,0,0,0.6)']} style={styles.vignette} locations={[0, 0.5, 1]} />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + SPACING.lg, paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeIn.duration(600)} style={styles.header}>
          <Text style={styles.title}>Sanctuary</Text>
          <Text style={styles.subtitle}>Your sacred space</Text>
        </Animated.View>

        {/* NSFW Mode */}
        <GlassCard delayIndex={0} isActive={isNSFW} glowColor="#FF6B35" style={styles.nsfwCard}>
          <Pressable
            onPressIn={() => { flameProximity.value = withTiming(1, { duration: 150 }); }}
            onPressOut={() => { flameProximity.value = withTiming(0, { duration: 300 }); }}
            style={styles.cardRow}
          >
            <View style={styles.cardLeft}>
              <AnimatedFlameIcon isActive={isNSFW} proximity={flameProximity} />
              <View style={styles.cardTextContainer}>
                <View style={styles.nsfwTitleRow}>
                  <Text style={styles.cardTitle}>NSFW Mode (18+)</Text>
                  <View style={styles.warningBadge}>
                    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
                      <Path d="M12 9V13M12 17H12.01M5.07 19H18.93C20.47 19 21.47 17.33 20.7 16L13.77 4C13 2.67 11 2.67 10.23 4L3.3 16C2.53 17.33 3.53 19 5.07 19Z" stroke="#FF6B35" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </Svg>
                  </View>
                </View>
                <Text style={styles.cardSubtitle}>Enable explicit, seductive echoes.{'\n'}Requires age verification.</Text>
              </View>
            </View>
            <PremiumToggle value={isNSFW} onToggle={handleNSFWToggle} />
          </Pressable>
        </GlassCard>

        {/* Mood Selection */}
        <GlassCard delayIndex={1}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Mood Selection</Text>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path d="M9 18L15 12L9 6" stroke={COLORS.textSecondary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </View>
          <View style={styles.moodContainer}>
            {moods.map(mood => (
              <MoodPill key={mood} mood={mood} isSelected={settings.selectedMood === mood} onPress={() => handleMoodSelect(mood)} />
            ))}
          </View>
        </GlassCard>

        {/* Privacy Lock */}
        <GlassCard delayIndex={2}>
          <Pressable
            onPress={handlePrivacyLock}
            onPressIn={() => { vaultProximity.value = withTiming(1, { duration: 150 }); }}
            onPressOut={() => { vaultProximity.value = withTiming(0, { duration: 300 }); }}
            style={styles.cardRow}
          >
            <View style={styles.cardLeft}>
              <AnimatedVaultOrb proximity={vaultProximity} />
              <View style={styles.cardTextContainer}>
                <Text style={styles.cardTitle}>Privacy Lock</Text>
                <Text style={styles.cardSubtitle}>Biometric authentication for the Vault</Text>
              </View>
            </View>
            <View style={[styles.lockIcon, settings.biometricLock && styles.lockIconActive]}>
              <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                <Path d="M19 11H5C3.9 11 3 11.9 3 13V20C3 21.1 3.9 22 5 22H19C20.1 22 21 21.1 21 20V13C21 11.9 20.1 11 19 11Z" stroke={settings.biometricLock ? COLORS.roseGold : COLORS.textMuted} strokeWidth="2" fill={settings.biometricLock ? 'rgba(201, 168, 124, 0.2)' : 'none'} />
                <Path d={settings.biometricLock ? "M7 11V7C7 4.2 9.2 2 12 2C14.8 2 17 4.2 17 7V11" : "M8 11V7C8 4.8 9.8 3 12 3C14.2 3 16 4.8 16 7"} stroke={settings.biometricLock ? COLORS.roseGold : COLORS.textMuted} strokeWidth="2" strokeLinecap="round" />
              </Svg>
            </View>
          </Pressable>
        </GlassCard>

        {/* Haptic Feedback */}
        <GlassCard delayIndex={3}>
          <View style={styles.cardRow}>
            <View style={styles.cardLeft}>
              <View style={styles.hapticIcon}>
                <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
                  <Path d="M5.5 9C4.7 9 4 9.7 4 10.5V17.5C4 18.3 4.7 19 5.5 19H7.5C8.3 19 9 18.3 9 17.5V10.5C9 9.7 8.3 9 7.5 9H5.5Z" fill={COLORS.roseGold} fillOpacity={0.3} stroke={COLORS.roseGold} strokeWidth="1.5" />
                  <Path d="M16.5 5C15.7 5 15 5.7 15 6.5V17.5C15 18.3 15.7 19 16.5 19H18.5C19.3 19 20 18.3 20 17.5V6.5C20 5.7 19.3 5 18.5 5H16.5Z" fill={COLORS.roseGold} fillOpacity={0.5} stroke={COLORS.roseGold} strokeWidth="1.5" />
                  <Path d="M11 12C10.2 12 9.5 12.7 9.5 13.5V17.5C9.5 18.3 10.2 19 11 19H13C13.8 19 14.5 18.3 14.5 17.5V13.5C14.5 12.7 13.8 12 13 12H11Z" fill={COLORS.roseGold} fillOpacity={0.4} stroke={COLORS.roseGold} strokeWidth="1.5" />
                </Svg>
              </View>
              <Text style={styles.cardTitle}>Haptic Feedback</Text>
            </View>
            {Platform.OS !== 'web' ? (
              <HapticSlider value={settings.hapticFeedback} onChange={(v) => updateSettings({ hapticFeedback: v })} />
            ) : (
              <Text style={styles.cardSubtitle}>Not available</Text>
            )}
          </View>
        </GlassCard>

        {/* About */}
        <GlassCard delayIndex={4} onPress={() => { if (Platform.OS !== 'web') Haptics.selectionAsync(); }}>
          <View style={styles.cardRow}>
            <View style={styles.cardLeft}>
              <View style={styles.aboutIcon}>
                <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
                  <Circle cx="12" cy="12" r="9" stroke={COLORS.roseGold} strokeWidth="1.5" />
                  <Path d="M12 16V12M12 8H12.01" stroke={COLORS.roseGold} strokeWidth="2" strokeLinecap="round" />
                </Svg>
              </View>
              <Text style={styles.cardTitle}>About EchoVault</Text>
            </View>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path d="M9 18L15 12L9 6" stroke={COLORS.textSecondary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </View>
        </GlassCard>

        {/* Stats */}
        <GlassCard delayIndex={5}>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{echoes.length}</Text>
              <Text style={styles.statLabel}>Echoes</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{echoes.filter(e => e.isRevealed).length}</Text>
              <Text style={styles.statLabel}>Revealed</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{echoes.filter(e => e.mode === 'nsfw').length}</Text>
              <Text style={styles.statLabel}>Intimate</Text>
            </View>
          </View>
        </GlassCard>

        <Animated.View entering={FadeIn.delay(600)} style={styles.versionContainer}>
          <Text style={styles.versionText}>EchoVault v1.0.0</Text>
          <Text style={styles.taglineText}>Where Secrets Take Form</Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.obsidian },
  vignette: { ...StyleSheet.absoluteFillObject, pointerEvents: 'none' },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: SPACING.lg },
  header: { marginBottom: SPACING.xl, alignItems: 'center' },
  title: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 36, fontWeight: '700', color: COLORS.roseGold, letterSpacing: 2, textShadowColor: COLORS.roseGold, textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 20 },
  subtitle: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 14, color: COLORS.textSecondary, fontStyle: 'italic', marginTop: SPACING.xs },
  glassCard: { marginBottom: SPACING.md, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(201, 168, 124, 0.2)', position: 'relative' },
  cardBlur: { overflow: 'hidden', borderRadius: 16 },
  cardContent: { padding: SPACING.lg, backgroundColor: 'rgba(15, 10, 10, 0.75)' },
  cardGlow: { ...StyleSheet.absoluteFillObject, borderRadius: 16, overflow: 'hidden' },
  cardRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.md },
  cardTextContainer: { flex: 1 },
  cardTitle: { fontSize: 17, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 4 },
  cardSubtitle: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 18 },
  nsfwCard: { marginBottom: SPACING.lg },
  nsfwTitleRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  warningBadge: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(255, 107, 53, 0.15)', alignItems: 'center', justifyContent: 'center' },
  iconContainer: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center', marginRight: SPACING.md },
  iconGlow: { position: 'absolute', width: 60, height: 60, left: -6, top: -6 },
  moodContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  moodPill: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(201, 168, 124, 0.2)' },
  moodPillText: { fontSize: 14, fontWeight: '500', color: COLORS.textSecondary },
  moodPillTextActive: { color: COLORS.roseGold },
  lockIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255, 255, 255, 0.05)', alignItems: 'center', justifyContent: 'center' },
  lockIconActive: { backgroundColor: 'rgba(201, 168, 124, 0.15)' },
  hapticIcon: { width: 40, height: 40, marginRight: SPACING.md, alignItems: 'center', justifyContent: 'center' },
  aboutIcon: { width: 40, height: 40, marginRight: SPACING.md, borderRadius: 20, backgroundColor: 'rgba(201, 168, 124, 0.1)', alignItems: 'center', justifyContent: 'center' },
  toggleTrack: { width: 48, height: 28, borderRadius: 14, borderWidth: 1, padding: 3, justifyContent: 'center' },
  toggleThumb: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', ...Platform.select({ ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4 }, android: { elevation: 3 } }) },
  sliderContainer: { width: 180, height: 30, justifyContent: 'center' },
  sliderTrack: { height: 6, backgroundColor: 'rgba(255, 255, 255, 0.1)', borderRadius: 3, overflow: 'hidden' },
  sliderFill: { height: '100%', backgroundColor: COLORS.roseGold, borderRadius: 3 },
  sliderThumb: { position: 'absolute', width: 18, height: 18, borderRadius: 9, backgroundColor: COLORS.roseGold, marginLeft: -9, ...Platform.select({ ios: { shadowColor: COLORS.roseGold, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.5, shadowRadius: 6 }, android: { elevation: 4 } }) },
  statsRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  statItem: { alignItems: 'center', paddingHorizontal: SPACING.xl, paddingVertical: SPACING.sm },
  statNumber: { fontSize: 28, fontWeight: '700', color: COLORS.roseGold, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  statLabel: { marginTop: 4, fontSize: 12, color: COLORS.textSecondary, letterSpacing: 0.5 },
  statDivider: { width: 1, height: 36, backgroundColor: 'rgba(255, 255, 255, 0.1)' },
  versionContainer: { alignItems: 'center', marginTop: SPACING.xl, paddingTop: SPACING.lg, borderTopWidth: 1, borderTopColor: 'rgba(255, 255, 255, 0.05)' },
  versionText: { fontSize: 13, color: COLORS.textMuted, marginBottom: 4 },
  taglineText: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontSize: 14, color: COLORS.textSecondary, fontStyle: 'italic' },
});
