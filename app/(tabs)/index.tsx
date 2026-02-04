import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { CameraView, useCameraPermissions, CameraType } from 'expo-camera';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSequence,
  FadeIn,
  FadeOut,
  ZoomIn,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useImageAnalysis } from '@fastshot/ai';
import { COLORS, SPACING } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { GlowingSnapButton } from '@/components/GlowingSnapButton';
import { NSFWToggle } from '@/components/NSFWToggle';
import { GlassmorphicCard } from '@/components/GlassmorphicCard';
import { LivingObsidianBackground } from '@/components/LivingObsidianBackground';
import { CinematicOverlay } from '@/components/CinematicOverlay';
import { LiquidMercuryTransition } from '@/components/LiquidMercuryTransition';
import { useGyroscope } from '@/hooks/useGyroscope';
import { useAudioEngine } from '@/hooks/useAudioEngine';
import { useProgressiveHaptics } from '@/hooks/useProgressiveHaptics';
import { Echo } from '@/types/echo';

function FlipCameraIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Path
        d="M20 5H16.83L15 3H9L7.17 5H4C2.9 5 2 5.9 2 7V19C2 20.1 2.9 21 4 21H20C21.1 21 22 20.1 22 19V7C22 5.9 21.1 5 20 5ZM12 18C9.24 18 7 15.76 7 13H9C9 14.65 10.35 16 12 16C13.65 16 15 14.65 15 13H17C17 15.76 14.76 18 12 18ZM12 10C10.35 10 9 11.35 9 13H7C7 10.24 9.24 8 12 8C14.76 8 17 10.24 17 13H15C15 11.35 13.65 10 12 10Z"
        fill={COLORS.textPrimary}
      />
    </Svg>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [isFocusing] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [showMercuryTransition, setShowMercuryTransition] = useState(false);

  const { settings, addEcho, getContentMode, updateSettings } = useApp();
  const { analyzeImage, data: analysisData, isLoading: isAnalyzing, error: analysisError, reset: resetAnalysis } = useImageAnalysis();

  // Premium hooks
  const { tiltX, tiltY } = useGyroscope({ sensitivity: 1.2, enabled: true });
  const { playCaptureSequence } = useAudioEngine();
  const { pulse } = useProgressiveHaptics();

  const flashOpacity = useSharedValue(0);
  const isNSFW = settings.nsfwMode && settings.ageVerified;

  // Auto-request camera permission on mount
  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, [permission?.granted, requestPermission]);

  // Handle successful analysis
  useEffect(() => {
    if (analysisData && capturedUri) {
      processAnalysisResult(analysisData, capturedUri);
    }
  }, [analysisData, capturedUri]);

  const processAnalysisResult = async (analysis: string, imageUri: string) => {
    const objects = extractObjects(analysis);
    const mode = getContentMode();

    const newEcho: Echo = {
      id: Date.now().toString(),
      imageUri,
      riddle: '',
      detectedObjects: objects,
      createdAt: Date.now(),
      isRevealed: false,
      mood: settings.selectedMood,
      mode,
    };

    await addEcho(newEcho);

    // Start mercury transition
    setShowMercuryTransition(true);
  };

  const handleMercuryTransitionComplete = () => {
    setShowMercuryTransition(false);

    // Navigate to reveal screen
    const latestEcho = {
      id: Date.now().toString(),
      objects: capturedUri ? extractObjects(analysisData || '') : ['mystery'],
      mode: getContentMode(),
      imageUri: capturedUri,
    };

    router.push({
      pathname: '/reveal',
      params: {
        echoId: latestEcho.id,
        objects: JSON.stringify(latestEcho.objects),
        mode: latestEcho.mode,
        imageUri: encodeURIComponent(latestEcho.imageUri || ''),
      },
    });

    // Reset state
    setCapturedUri(null);
    resetAnalysis();
  };

  // Enhanced object extraction that captures rich sensory attributes
  // Format: "object (texture, temperature, shape, quality)"
  const extractObjects = (analysisText: string): string[] => {
    // First, try to extract objects with their full attribute descriptions
    // Pattern matches: "ceramic mug (smooth, warm, cylindrical, comforting)"
    const attributePattern = /(\w+(?:\s+\w+)?)\s*\(([^)]+)\)/gi;
    const richMatches: string[] = [];
    let match;

    while ((match = attributePattern.exec(analysisText)) !== null) {
      const objectName = match[1].toLowerCase().trim();
      const attributes = match[2].trim();
      // Combine object with its attributes for poetic riddle generation
      richMatches.push(`${objectName} (${attributes})`);
    }

    // If we found rich attribute matches, use those
    if (richMatches.length > 0) {
      return richMatches.slice(0, 5);
    }

    // Fallback to enhanced extraction with sensory word detection
    const commonObjects = [
      'cup', 'mug', 'coffee', 'tea', 'flower', 'rose', 'phone', 'book',
      'candle', 'wine', 'glass', 'hand', 'lips', 'eye', 'mirror', 'ring',
      'necklace', 'silk', 'fabric', 'pillow', 'bed', 'chair', 'table',
      'light', 'shadow', 'window', 'door', 'key', 'box', 'bottle',
      'fruit', 'apple', 'strawberry', 'chocolate', 'cake', 'dessert',
      'pen', 'paper', 'letter', 'photo', 'frame', 'art', 'painting',
    ];

    // Sensory adjectives for fallback enrichment
    const textureWords = ['smooth', 'rough', 'silky', 'soft', 'hard', 'glossy', 'matte', 'velvet', 'cool', 'warm'];
    const shapeWords = ['round', 'curved', 'angular', 'elongated', 'cylindrical', 'flat', 'pointed'];

    const lowerAnalysis = analysisText.toLowerCase();
    const foundObjects = commonObjects.filter(obj => lowerAnalysis.includes(obj));

    // Try to pair objects with nearby sensory adjectives
    const enrichedObjects = foundObjects.map(obj => {
      const objIndex = lowerAnalysis.indexOf(obj);
      const contextWindow = lowerAnalysis.substring(Math.max(0, objIndex - 50), objIndex + obj.length + 50);

      const foundTexture = textureWords.find(t => contextWindow.includes(t));
      const foundShape = shapeWords.find(s => contextWindow.includes(s));

      if (foundTexture || foundShape) {
        const attrs = [foundTexture, foundShape].filter(Boolean).join(', ');
        return `${obj} (${attrs})`;
      }
      return obj;
    });

    // Extract additional nouns not in common list
    const words = lowerAnalysis.split(/\W+/);
    const stopWords = ['this', 'that', 'with', 'from', 'have', 'been', 'were', 'they', 'what', 'when', 'where', 'which', 'there', 'their', 'about', 'would', 'could', 'should', 'image', 'shows', 'appears', 'seems', 'looks', 'contains'];
    const additionalNouns = words.filter(word =>
      word.length > 3 && !stopWords.includes(word)
    ).slice(0, 3);

    const allObjects = [...new Set([...enrichedObjects, ...additionalNouns])];
    return allObjects.length > 0 ? allObjects.slice(0, 5) : ['mystery (ethereal, unknown, formless)', 'shadow (dark, fleeting, cool)', 'light (warm, soft, ephemeral)'];
  };

  const handleCapture = async () => {
    if (!cameraRef.current || isCapturing || isAnalyzing) return;

    setIsCapturing(true);

    // Flash effect
    flashOpacity.value = withSequence(
      withTiming(0.8, { duration: 50 }),
      withTiming(0, { duration: 200 })
    );

    // Play capture audio and haptics
    await playCaptureSequence();
    await pulse(0.8);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: true,
      });

      if (photo?.uri) {
        setCapturedUri(photo.uri);

        // Enhanced AI prompt for rich descriptive attributes
        await analyzeImage({
          imageUrl: photo.uri,
          prompt: `Analyze this image and identify the main objects with rich descriptive attributes.

For each object, describe:
- The object name
- Its texture (smooth, rough, silky, matte, glossy, velvet, etc.)
- Its temperature feeling (warm, cold, cool, heated, ambient)
- Its shape characteristics (curved, angular, round, elongated, flowing)
- Any emotional or sensory qualities it evokes (comforting, mysterious, sensual, elegant)

Format: "object (texture, temperature, shape, quality)"
Example: "ceramic mug (smooth, warm, cylindrical, comforting)"

If you cannot clearly identify objects, respond with: "mystery (ethereal, unknown, formless, enigmatic)"

List up to 5 objects with their full attributes.`,
        });
      }
    } catch (error) {
      console.error('Capture error:', error);
    } finally {
      setIsCapturing(false);
    }
  };

  const handleToggleCamera = async () => {
    await pulse(0.3);
    setFacing(prev => (prev === 'back' ? 'front' : 'back'));
  };

  const handleNSFWToggle = () => {
    if (!settings.nsfwMode) {
      if (!settings.ageVerified) {
        router.push('/the-vow');
      } else {
        updateSettings({ nsfwMode: true });
      }
    } else {
      updateSettings({ nsfwMode: false });
    }
  };

  const flashStyle = useAnimatedStyle(() => ({
    opacity: flashOpacity.value,
  }));

  // Permission handling
  if (!permission) {
    return (
      <View style={[styles.container, styles.centered]}>
        <LivingObsidianBackground tiltX={tiltX} tiltY={tiltY} isNSFWMode={isNSFW} />
        <ActivityIndicator size="large" color={COLORS.roseGold} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <LivingObsidianBackground tiltX={tiltX} tiltY={tiltY} isNSFWMode={isNSFW} />
        <View style={[styles.permissionContainer, { paddingTop: insets.top + 60 }]}>
          <GlassmorphicCard style={styles.permissionCard}>
            <View style={styles.permissionContent}>
              <Text style={styles.logoText}>EchoVault</Text>
              <Text style={styles.permissionTitle}>Camera Access Required</Text>
              <Text style={styles.permissionText}>
                To capture and encrypt your moments into mysterious echoes, we need access to your camera.
              </Text>
              <Pressable style={styles.permissionButton} onPress={requestPermission}>
                <Text style={styles.permissionButtonText}>Grant Permission</Text>
              </Pressable>
            </View>
          </GlassmorphicCard>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Living Obsidian Background */}
      <LivingObsidianBackground tiltX={tiltX} tiltY={tiltY} isNSFWMode={isNSFW} />

      {/* Camera View */}
      <View style={styles.cameraContainer}>
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFillObject}
          facing={facing}
        />
      </View>

      {/* Flash overlay */}
      <Animated.View style={[styles.flashOverlay, flashStyle]} pointerEvents="none" />

      {/* Header */}
      <LinearGradient
        colors={['rgba(10, 10, 10, 0.9)', 'transparent']}
        style={[styles.header, { paddingTop: insets.top + SPACING.sm }]}
      >
        <View style={styles.headerContent}>
          <GlassmorphicCard style={styles.logoCard}>
            <Text style={styles.logoText}>EchoVault</Text>
          </GlassmorphicCard>
          <NSFWToggle onPress={handleNSFWToggle} compact />
        </View>
      </LinearGradient>

      {/* Camera Preview Frame with Cinematic Overlay */}
      <View style={styles.previewContainer}>
        <GlassmorphicCard style={styles.previewFrame} borderGlow>
          <View style={styles.previewInner}>
            {/* Captured image preview during analysis */}
            {capturedUri && isAnalyzing && (
              <Animated.View
                entering={ZoomIn.duration(300)}
                style={styles.capturedPreview}
              >
                <Image source={{ uri: capturedUri }} style={styles.capturedImage} contentFit="cover" />
                <View style={styles.analyzingOverlay}>
                  <ActivityIndicator size="large" color={COLORS.roseGold} />
                  <Text style={styles.analyzingText}>Analyzing mysteries...</Text>
                </View>
              </Animated.View>
            )}

            {/* Cinematic overlay with film grain and tech data */}
            <CinematicOverlay
              showFilmGrain={true}
              showVignette={true}
              showTechData={true}
              encryptionStatus="AES-256"
              isRecording={isCapturing}
            />

            {/* Smoke effect overlay */}
            <View style={styles.smokeOverlay} pointerEvents="none" />
          </View>
        </GlassmorphicCard>
      </View>

      {/* Controls */}
      <LinearGradient
        colors={['transparent', 'rgba(10, 10, 10, 0.95)']}
        style={[styles.controls, { paddingBottom: insets.bottom + 100 }]}
      >
        {/* Camera flip button */}
        <Pressable style={styles.flipButton} onPress={handleToggleCamera}>
          <FlipCameraIcon />
        </Pressable>

        {/* Snap button */}
        <View style={styles.snapContainer}>
          <GlowingSnapButton
            onPress={handleCapture}
            isFocusing={isFocusing}
            isCapturing={isCapturing || isAnalyzing}
            disabled={isCapturing || isAnalyzing}
          />
          <Text style={styles.snapLabel}>Snap</Text>
        </View>

        {/* Placeholder for symmetry */}
        <View style={styles.flipButton} />
      </LinearGradient>

      {/* Liquid Mercury Transition */}
      {showMercuryTransition && capturedUri && (
        <LiquidMercuryTransition
          imageUri={capturedUri}
          isActive={showMercuryTransition}
          onTransitionComplete={handleMercuryTransitionComplete}
        />
      )}

      {/* Error display */}
      {analysisError && (
        <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.errorContainer}>
          <GlassmorphicCard style={styles.errorCard}>
            <Text style={styles.errorText}>Unable to analyze image. Please try again.</Text>
          </GlassmorphicCard>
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
  cameraContainer: {
    ...StyleSheet.absoluteFillObject,
    // Opacity removed to ensure camera is visible
  },
  flashOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#fff',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logoCard: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  logoText: {
    fontFamily: 'serif',
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.roseGold,
    letterSpacing: 1,
  },
  previewContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: 100,
    paddingBottom: 180,
  },
  previewFrame: {
    width: '100%',
    aspectRatio: 0.75,
    maxHeight: 400,
  },
  previewInner: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  capturedPreview: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 5,
  },
  capturedImage: {
    width: '100%',
    height: '100%',
  },
  analyzingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 10, 10, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  analyzingText: {
    marginTop: SPACING.md,
    color: COLORS.roseGold,
    fontSize: 16,
    fontFamily: 'serif',
    fontStyle: 'italic',
  },
  smokeOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(201, 168, 124, 0.03)',
  },
  controls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: SPACING.xl,
  },
  flipButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  snapContainer: {
    alignItems: 'center',
  },
  snapLabel: {
    marginTop: SPACING.sm,
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0.5,
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  permissionCard: {
    padding: SPACING.xl,
  },
  permissionContent: {
    alignItems: 'center',
  },
  permissionTitle: {
    marginTop: SPACING.lg,
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  permissionText: {
    marginTop: SPACING.md,
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  permissionButton: {
    marginTop: SPACING.xl,
    backgroundColor: COLORS.roseGold,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: 12,
  },
  permissionButtonText: {
    color: COLORS.obsidian,
    fontSize: 16,
    fontWeight: '600',
  },
  errorContainer: {
    position: 'absolute',
    bottom: 200,
    left: SPACING.lg,
    right: SPACING.lg,
  },
  errorCard: {
    padding: SPACING.md,
  },
  errorText: {
    color: COLORS.error,
    textAlign: 'center',
    fontSize: 14,
  },
});
