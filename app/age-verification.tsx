import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Animated, {
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import Svg, { Path } from 'react-native-svg';
import { COLORS, SPACING } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { GlassmorphicCard } from '@/components/GlassmorphicCard';

function FlameIcon({ size = 48 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2C8.5 6 4 9 4 14C4 18.4183 7.58172 22 12 22C16.4183 22 20 18.4183 20 14C20 9 15.5 6 12 2Z"
        fill={COLORS.crimsonGlow}
        stroke={COLORS.roseGold}
        strokeWidth={1.5}
      />
      <Path
        d="M12 12C10.5 14 9 15 9 17C9 18.6569 10.3431 20 12 20C13.6569 20 15 18.6569 15 17C15 15 13.5 14 12 12Z"
        fill={COLORS.roseGold}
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

export default function AgeVerificationScreen() {
  const insets = useSafeAreaInsets();
  const { settings, updateSettings } = useApp();
  const [confirmed, setConfirmed] = useState(false);

  const buttonScale = useSharedValue(1);

  const handleConfirm = async () => {
    if (!confirmed) return;

    buttonScale.value = withSequence(
      withSpring(0.95, { damping: 10 }),
      withSpring(1, { damping: 10 })
    );

    if (settings.hapticFeedback > 0 && Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    await updateSettings({ ageVerified: true, nsfwMode: true });
    router.back();
  };

  const handleCancel = () => {
    router.back();
  };

  const toggleConfirmation = () => {
    if (settings.hapticFeedback > 0 && Platform.OS !== 'web') {
      Haptics.selectionAsync();
    }
    setConfirmed(!confirmed);
  };

  const buttonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[COLORS.obsidian, COLORS.midnightCrimson, COLORS.deepVelvet]}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Close button */}
      <Pressable
        style={[styles.closeButton, { top: insets.top + SPACING.md }]}
        onPress={handleCancel}
      >
        <CloseIcon />
      </Pressable>

      <View style={[styles.content, { paddingTop: insets.top + 60 }]}>
        <Animated.View entering={FadeInUp.delay(200)} style={styles.iconContainer}>
          <View style={styles.iconGlow}>
            <FlameIcon size={64} />
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(300)} style={styles.textContainer}>
          <Text style={styles.title}>Age Verification Required</Text>
          <Text style={styles.subtitle}>
            You must be 18 years or older to access NSFW content
          </Text>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(400)}>
          <GlassmorphicCard style={styles.warningCard} borderGlow>
            <View style={styles.warningContent}>
              <Text style={styles.warningTitle}>⚠️ Mature Content Warning</Text>
              <Text style={styles.warningText}>
                NSFW mode contains explicit, sensual riddles and content intended
                for adults only. By enabling this mode, you confirm that:
              </Text>
              <View style={styles.bulletList}>
                <Text style={styles.bulletItem}>• You are 18 years of age or older</Text>
                <Text style={styles.bulletItem}>
                  • You consent to viewing adult content
                </Text>
                <Text style={styles.bulletItem}>
                  • You accept responsibility for your device&apos;s privacy
                </Text>
              </View>
            </View>
          </GlassmorphicCard>
        </Animated.View>

        {/* Confirmation checkbox */}
        <Animated.View entering={FadeInUp.delay(500)} style={styles.checkboxContainer}>
          <Pressable style={styles.checkboxRow} onPress={toggleConfirmation}>
            <View style={[styles.checkbox, confirmed && styles.checkboxChecked]}>
              {confirmed && (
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
            <Text style={styles.checkboxLabel}>
              I confirm that I am 18 years or older
            </Text>
          </Pressable>
        </Animated.View>

        {/* Action buttons */}
        <Animated.View entering={FadeInUp.delay(600)} style={styles.actions}>
          <Animated.View style={[styles.confirmButtonContainer, buttonStyle]}>
            <Pressable
              style={[styles.confirmButton, !confirmed && styles.confirmButtonDisabled]}
              onPress={handleConfirm}
              disabled={!confirmed}
            >
              <Text
                style={[
                  styles.confirmButtonText,
                  !confirmed && styles.confirmButtonTextDisabled,
                ]}
              >
                Enable NSFW Mode
              </Text>
            </Pressable>
          </Animated.View>

          <Pressable style={styles.cancelButton} onPress={handleCancel}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </Pressable>
        </Animated.View>
      </View>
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
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: SPACING.lg,
  },
  iconGlow: {
    padding: SPACING.lg,
    borderRadius: 50,
    backgroundColor: 'rgba(139, 41, 66, 0.2)',
    ...Platform.select({
      ios: {
        shadowColor: COLORS.crimsonGlow,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.6,
        shadowRadius: 30,
      },
      android: {
        elevation: 15,
      },
    }),
  },
  textContainer: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  warningCard: {
    width: '100%',
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  warningContent: {
    padding: SPACING.sm,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FF9500',
    marginBottom: SPACING.sm,
  },
  warningText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  bulletList: {
    gap: SPACING.xs,
  },
  bulletItem: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  checkboxContainer: {
    width: '100%',
    marginBottom: SPACING.xl,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.roseGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: COLORS.roseGold,
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  actions: {
    width: '100%',
    gap: SPACING.md,
  },
  confirmButtonContainer: {
    width: '100%',
  },
  confirmButton: {
    backgroundColor: COLORS.crimsonGlow,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: COLORS.crimsonGlow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  confirmButtonDisabled: {
    backgroundColor: 'rgba(139, 41, 66, 0.3)',
    shadowOpacity: 0,
    elevation: 0,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: 0.5,
  },
  confirmButtonTextDisabled: {
    color: COLORS.textMuted,
  },
  cancelButton: {
    paddingVertical: SPACING.md,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
});
