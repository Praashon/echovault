import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Animated, {
  FadeIn,
  FadeOut,
  SlideInRight,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import * as LocalAuthentication from 'expo-local-authentication';
import Svg, { Path, Circle } from 'react-native-svg';
import { Image } from 'expo-image';
import { COLORS, SPACING } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { OrganicForceGraph } from '@/components/OrganicForceGraph';
import { GlassmorphicCard } from '@/components/GlassmorphicCard';
import { LivingObsidianBackground } from '@/components/LivingObsidianBackground';
import { useGyroscope } from '@/hooks/useGyroscope';
import { useProgressiveHaptics } from '@/hooks/useProgressiveHaptics';
import { Echo } from '@/types/echo';

function SearchIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Circle cx="11" cy="11" r="7" stroke={COLORS.textSecondary} strokeWidth={2} />
      <Path
        d="M21 21L16.5 16.5"
        stroke={COLORS.textSecondary}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function LockIcon() {
  return (
    <Svg width={48} height={48} viewBox="0 0 24 24" fill="none">
      <Path
        d="M19 11H5C3.89543 11 3 11.8954 3 13V20C3 21.1046 3.89543 22 5 22H19C20.1046 22 21 21.1046 21 20V13C21 11.8954 20.1046 11 19 11Z"
        stroke={COLORS.roseGold}
        strokeWidth={2}
      />
      <Path
        d="M7 11V7C7 4.23858 9.23858 2 12 2C14.7614 2 17 4.23858 17 7V11"
        stroke={COLORS.roseGold}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Circle cx="12" cy="16" r="1.5" fill={COLORS.roseGold} />
    </Svg>
  );
}

function EmptyVaultIcon() {
  return (
    <Svg width={64} height={64} viewBox="0 0 24 24" fill="none">
      <Circle cx="12" cy="8" r="3" stroke={COLORS.textSecondary} strokeWidth={1.5} />
      <Circle cx="6" cy="16" r="2" stroke={COLORS.textSecondary} strokeWidth={1.5} />
      <Circle cx="18" cy="16" r="2" stroke={COLORS.textSecondary} strokeWidth={1.5} />
      <Path
        d="M12 11V13M9 14L7 15M15 14L17 15"
        stroke={COLORS.textSecondary}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeDasharray="2 2"
      />
    </Svg>
  );
}

export default function VaultScreen() {
  const insets = useSafeAreaInsets();
  const { echoes, settings, deleteEcho } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(!settings.biometricLock);
  const [selectedEcho, setSelectedEcho] = useState<Echo | null>(null);

  // Premium hooks for reactive background
  const { tiltX, tiltY } = useGyroscope({ sensitivity: 1.2, enabled: isUnlocked });
  const { silkRipple } = useProgressiveHaptics();

  // Filter echoes based on search
  const filteredEchoes = searchQuery
    ? echoes.filter(
        echo =>
          echo.detectedObjects.some(obj =>
            obj.toLowerCase().includes(searchQuery.toLowerCase())
          ) ||
          echo.riddle.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : echoes;

  // Handle biometric unlock
  const handleUnlock = async () => {
    if (!settings.biometricLock) {
      setIsUnlocked(true);
      return;
    }

    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock your Vault',
        fallbackLabel: 'Use passcode',
        disableDeviceFallback: false,
      });

      if (result.success) {
        setIsUnlocked(true);
        if (settings.hapticFeedback > 0 && Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
      }
    } catch (error) {
      console.log('Biometric auth error:', error);
      // Allow access on error (for development/testing)
      setIsUnlocked(true);
    }
  };

  const handleNodePress = useCallback((echo: Echo) => {
    setSelectedEcho(echo);
    silkRipple();
  }, [silkRipple]);

  const handleReplayReveal = () => {
    if (!selectedEcho) return;

    router.push({
      pathname: '/reveal',
      params: {
        echoId: selectedEcho.id,
        objects: JSON.stringify(selectedEcho.detectedObjects),
        mode: selectedEcho.mode,
        imageUri: encodeURIComponent(selectedEcho.imageUri),
      },
    });

    setSelectedEcho(null);
  };

  const handleDeleteEcho = () => {
    if (!selectedEcho) return;

    Alert.alert(
      'Delete Echo',
      'This echo will be permanently removed from your vault.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteEcho(selectedEcho.id);
            setSelectedEcho(null);
            if (settings.hapticFeedback > 0 && Platform.OS !== 'web') {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            }
          },
        },
      ]
    );
  };

  const handleCloseDetail = () => {
    setSelectedEcho(null);
  };

  // Locked state
  if (!isUnlocked && settings.biometricLock) {
    return (
      <View style={[styles.container, styles.centered]}>
        <LivingObsidianBackground intensity={0.3} />
        <Animated.View entering={FadeIn.duration(500)} style={styles.lockContainer}>
          <LockIcon />
          <Text style={styles.lockTitle}>Vault Locked</Text>
          <Text style={styles.lockSubtitle}>
            Authenticate to access your echoes
          </Text>
          <Pressable style={styles.unlockButton} onPress={handleUnlock}>
            <Text style={styles.unlockButtonText}>Unlock</Text>
          </Pressable>
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LivingObsidianBackground tiltX={tiltX} tiltY={tiltY} intensity={0.6} />

      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + SPACING.md }]}>
        <GlassmorphicCard style={styles.searchContainer}>
          <View style={styles.searchInner}>
            <SearchIcon />
            <TextInput
              style={styles.searchInput}
              placeholder="Search Echoes"
              placeholderTextColor={COLORS.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </GlassmorphicCard>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {filteredEchoes.length === 0 ? (
          <Animated.View entering={FadeIn} style={styles.emptyContainer}>
            <EmptyVaultIcon />
            <Text style={styles.emptyTitle}>Your Vault is Empty</Text>
            <Text style={styles.emptySubtitle}>
              Capture moments to fill your vault with mysterious echoes
            </Text>
          </Animated.View>
        ) : (
          <Animated.View entering={FadeIn.delay(200)} style={styles.graphContainer}>
            <OrganicForceGraph echoes={filteredEchoes} onNodePress={handleNodePress} />
          </Animated.View>
        )}
      </View>

      {/* Echo Detail Modal */}
      {selectedEcho && (
        <Animated.View
          entering={FadeIn}
          exiting={FadeOut}
          style={styles.detailOverlay}
        >
          <Pressable style={styles.detailBackdrop} onPress={handleCloseDetail} />
          <Animated.View
            entering={SlideInRight.springify()}
            style={styles.detailCard}
          >
            <GlassmorphicCard style={styles.detailInner} borderGlow>
              <View style={styles.detailContent}>
                {/* Preview image */}
                <View style={styles.detailImageContainer}>
                  <Image
                    source={{ uri: selectedEcho.imageUri }}
                    style={styles.detailImage}
                    contentFit="cover"
                  />
                </View>

                {/* Riddle */}
                {selectedEcho.isRevealed && selectedEcho.riddle ? (
                  <Text style={styles.detailRiddle} numberOfLines={4}>
                    &quot;{selectedEcho.riddle}&quot;
                  </Text>
                ) : (
                  <Text style={styles.detailUnrevealed}>
                    This echo has not been revealed yet...
                  </Text>
                )}

                {/* Objects */}
                <View style={styles.detailTags}>
                  {selectedEcho.detectedObjects.slice(0, 4).map((obj, i) => (
                    <View key={i} style={styles.tag}>
                      <Text style={styles.tagText}>{obj}</Text>
                    </View>
                  ))}
                </View>

                {/* Actions */}
                <View style={styles.detailActions}>
                  <Pressable
                    style={styles.replayButton}
                    onPress={handleReplayReveal}
                  >
                    <Text style={styles.replayButtonText}>
                      {selectedEcho.isRevealed ? 'Replay Reveal' : 'Reveal Now'}
                    </Text>
                  </Pressable>
                  <Pressable
                    style={styles.deleteButton}
                    onPress={handleDeleteEcho}
                  >
                    <Text style={styles.deleteButtonText}>Delete</Text>
                  </Pressable>
                </View>
              </View>
            </GlassmorphicCard>
          </Animated.View>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.obsidian,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
  },
  searchContainer: {
    padding: 0,
  },
  searchInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 4,
    gap: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingTop: SPACING.md,
  },
  graphContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  emptyTitle: {
    marginTop: SPACING.lg,
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  emptySubtitle: {
    marginTop: SPACING.sm,
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  lockContainer: {
    alignItems: 'center',
    padding: SPACING.xl,
  },
  lockTitle: {
    marginTop: SPACING.lg,
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  lockSubtitle: {
    marginTop: SPACING.sm,
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  unlockButton: {
    marginTop: SPACING.xl,
    backgroundColor: COLORS.roseGold,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: 12,
  },
  unlockButtonText: {
    color: COLORS.obsidian,
    fontSize: 16,
    fontWeight: '700',
  },
  detailOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  detailBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  detailCard: {
    width: '85%',
    maxWidth: 340,
  },
  detailInner: {
    padding: 0,
    overflow: 'hidden',
  },
  detailContent: {
    padding: SPACING.md,
  },
  detailImageContainer: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: SPACING.md,
  },
  detailImage: {
    width: '100%',
    height: '100%',
  },
  detailRiddle: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 15,
    fontStyle: 'italic',
    color: COLORS.textPrimary,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  detailUnrevealed: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    fontStyle: 'italic',
    marginBottom: SPACING.md,
  },
  detailTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.xs,
    marginBottom: SPACING.md,
  },
  tag: {
    backgroundColor: 'rgba(201, 168, 124, 0.15)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(201, 168, 124, 0.3)',
  },
  tagText: {
    fontSize: 12,
    color: COLORS.roseGold,
  },
  detailActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  replayButton: {
    flex: 1,
    backgroundColor: COLORS.roseGold,
    paddingVertical: SPACING.sm + 4,
    borderRadius: 10,
    alignItems: 'center',
  },
  replayButtonText: {
    color: COLORS.obsidian,
    fontSize: 14,
    fontWeight: '600',
  },
  deleteButton: {
    paddingVertical: SPACING.sm + 4,
    paddingHorizontal: SPACING.md,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.error,
    alignItems: 'center',
  },
  deleteButtonText: {
    color: COLORS.error,
    fontSize: 14,
    fontWeight: '600',
  },
});
