import { useEffect, useRef, useCallback, useState } from 'react';
import { Audio, AVPlaybackStatus } from 'expo-av';
import { Platform } from 'react-native';
import { useApp } from '@/context/AppContext';

interface AudioEngineConfig {
  enabled?: boolean;
}

interface SoundEffect {
  name: string;
  sound: Audio.Sound | null;
  isLoaded: boolean;
}

// Audio asset URLs - these would be hosted on a CDN in production
// Using placeholder data URLs for the sound structure
const AUDIO_ASSETS = {
  // Ambient loops
  ambientSFW: null, // Airy low-frequency pads with chime echoes
  ambientNSFW: null, // 60 BPM heartbeat with oceanic breath

  // SFX
  cameraSnap: null, // Vintage mechanical camera snap
  silkRipple: null, // Soft silk ripple woosh
  glassShatter: null, // Glass-and-silk shatter reveal
  whisper: null, // Binaural whisper effect

  // UI sounds
  uiTap: null,
  uiSwitch: null,
  moodTransition: null,
};

export function useAudioEngine({ enabled = true }: AudioEngineConfig = {}) {
  const { settings } = useApp();
  const [isInitialized, setIsInitialized] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const ambientSoundRef = useRef<Audio.Sound | null>(null);
  const sfxSoundsRef = useRef<Map<string, Audio.Sound>>(new Map());
  const fadeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Initialize audio system
  useEffect(() => {
    if (Platform.OS === 'web' || !enabled) {
      return;
    }

    const initAudio = async () => {
      try {
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
          shouldDuckAndroid: true,
        });
        setIsInitialized(true);
      } catch (error) {
        console.log('Audio initialization error:', error);
      }
    };

    initAudio();

    return () => {
      cleanup();
    };
  }, [enabled]);

  const cleanup = useCallback(async () => {
    if (fadeIntervalRef.current) {
      clearInterval(fadeIntervalRef.current);
    }

    if (ambientSoundRef.current) {
      try {
        await ambientSoundRef.current.unloadAsync();
      } catch {}
      ambientSoundRef.current = null;
    }

    for (const sound of sfxSoundsRef.current.values()) {
      try {
        await sound.unloadAsync();
      } catch {}
    }
    sfxSoundsRef.current.clear();
  }, []);

  // Cross-fade between ambient tracks when mode changes
  const crossfadeAmbient = useCallback(async (toNSFW: boolean) => {
    if (!isInitialized || Platform.OS === 'web') return;

    // In a real implementation, this would load and crossfade between
    // different ambient audio files. For now, we'll implement the structure.

    const currentSound = ambientSoundRef.current;

    if (currentSound) {
      // Fade out current
      const fadeOut = async () => {
        let volume = 0.5;
        const fadeStep = 0.05;
        const fadeInterval = 50;

        return new Promise<void>((resolve) => {
          fadeIntervalRef.current = setInterval(async () => {
            volume -= fadeStep;
            if (volume <= 0) {
              if (fadeIntervalRef.current) {
                clearInterval(fadeIntervalRef.current);
              }
              await currentSound.stopAsync();
              resolve();
            } else {
              await currentSound.setVolumeAsync(volume);
            }
          }, fadeInterval);
        });
      };

      await fadeOut();
    }

    // In production, load and play the appropriate ambient track here
    // const newTrack = toNSFW ? AUDIO_ASSETS.ambientNSFW : AUDIO_ASSETS.ambientSFW;

  }, [isInitialized]);

  // Play a one-shot sound effect
  const playSFX = useCallback(async (
    sfxName: 'cameraSnap' | 'silkRipple' | 'glassShatter' | 'whisper' | 'uiTap' | 'uiSwitch'
  ) => {
    if (!isInitialized || Platform.OS === 'web' || settings.hapticFeedback === 0) return;

    // Sound effect playback structure - would load from assets in production
    // For demonstration, we create the sound playback structure
    try {
      // In production:
      // const { sound } = await Audio.Sound.createAsync(AUDIO_ASSETS[sfxName]);
      // await sound.playAsync();
      // sound.setOnPlaybackStatusUpdate((status) => {
      //   if (status.didJustFinish) {
      //     sound.unloadAsync();
      //   }
      // });

      console.log(`[AudioEngine] Playing SFX: ${sfxName}`);
    } catch (error) {
      console.log('SFX playback error:', error);
    }
  }, [isInitialized, settings.hapticFeedback]);

  // Play binaural whisper effect for riddle reveal
  const playWhisperEffect = useCallback(async () => {
    if (!isInitialized || Platform.OS === 'web') return;

    // Binaural effect would use stereo panning in production
    // This creates an immersive 3D audio experience
    try {
      console.log('[AudioEngine] Playing binaural whisper effect');
      // In production:
      // const { sound } = await Audio.Sound.createAsync(AUDIO_ASSETS.whisper);
      // await sound.setVolumeAsync(0.3);
      // await sound.playAsync();
    } catch (error) {
      console.log('Whisper effect error:', error);
    }
  }, [isInitialized]);

  // Start ambient atmosphere
  const startAmbient = useCallback(async () => {
    if (!isInitialized || Platform.OS === 'web' || isPlaying) return;

    const isNSFW = settings.nsfwMode && settings.ageVerified;

    try {
      console.log(`[AudioEngine] Starting ambient: ${isNSFW ? 'NSFW' : 'SFW'} mode`);
      setIsPlaying(true);

      // In production, load and play ambient loop here
      // await crossfadeAmbient(isNSFW);
    } catch (error) {
      console.log('Ambient start error:', error);
    }
  }, [isInitialized, isPlaying, settings.nsfwMode, settings.ageVerified]);

  // Stop ambient atmosphere
  const stopAmbient = useCallback(async () => {
    if (!isPlaying || !ambientSoundRef.current) return;

    try {
      await ambientSoundRef.current.stopAsync();
      setIsPlaying(false);
    } catch (error) {
      console.log('Ambient stop error:', error);
    }
  }, [isPlaying]);

  // Play capture sequence sounds
  const playCaptureSequence = useCallback(async () => {
    await playSFX('cameraSnap');
  }, [playSFX]);

  // Play reveal sequence sounds
  const playRevealSequence = useCallback(async () => {
    // Sequence: silk ripple -> pause -> whisper -> glass shatter
    await playSFX('silkRipple');

    setTimeout(async () => {
      await playWhisperEffect();
    }, 500);

    setTimeout(async () => {
      await playSFX('glassShatter');
    }, 1500);
  }, [playSFX, playWhisperEffect]);

  // Play mood transition sound
  const playMoodTransition = useCallback(async () => {
    await playSFX('uiSwitch');
  }, [playSFX]);

  return {
    isInitialized,
    isPlaying,
    playSFX,
    playWhisperEffect,
    startAmbient,
    stopAmbient,
    crossfadeAmbient,
    playCaptureSequence,
    playRevealSequence,
    playMoodTransition,
  };
}
