import { useCallback, useRef, useEffect, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { useApp } from '@/context/AppContext';

interface ProgressiveHapticsConfig {
  enabled?: boolean;
  maxIntensity?: number;
  buildupDuration?: number; // ms to reach max intensity
}

type HapticPattern = 'buildup' | 'climax' | 'success' | 'warning' | 'pulse' | 'heartbeat';

export function useProgressiveHaptics({
  enabled = true,
  maxIntensity = 1,
  buildupDuration = 2000,
}: ProgressiveHapticsConfig = {}) {
  const { settings } = useApp();
  const [currentIntensity, setCurrentIntensity] = useState(0);
  const buildupRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const patternRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isActiveRef = useRef(false);

  const isEnabled = enabled && settings.hapticFeedback > 0 && Platform.OS !== 'web';

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (buildupRef.current) clearInterval(buildupRef.current);
      if (patternRef.current) clearTimeout(patternRef.current);
    };
  }, []);

  // Get haptic style based on intensity
  const getHapticStyle = useCallback((intensity: number): Haptics.ImpactFeedbackStyle => {
    if (intensity < 0.3) return Haptics.ImpactFeedbackStyle.Light;
    if (intensity < 0.7) return Haptics.ImpactFeedbackStyle.Medium;
    return Haptics.ImpactFeedbackStyle.Heavy;
  }, []);

  // Single haptic pulse
  const pulse = useCallback(async (intensity: number = 0.5) => {
    if (!isEnabled) return;

    const style = getHapticStyle(intensity * settings.hapticFeedback);
    await Haptics.impactAsync(style);
  }, [isEnabled, settings.hapticFeedback, getHapticStyle]);

  // Start progressive buildup (for shake reveal)
  const startBuildup = useCallback(async () => {
    if (!isEnabled) return;

    isActiveRef.current = true;
    let intensity = 0.1;
    const step = (maxIntensity - 0.1) / (buildupDuration / 100);

    // Clear any existing buildup
    if (buildupRef.current) clearInterval(buildupRef.current);

    buildupRef.current = setInterval(async () => {
      if (!isActiveRef.current) {
        if (buildupRef.current) clearInterval(buildupRef.current);
        return;
      }

      intensity = Math.min(intensity + step, maxIntensity);
      setCurrentIntensity(intensity);

      const style = getHapticStyle(intensity * settings.hapticFeedback);
      await Haptics.impactAsync(style);

      // Increase frequency as intensity builds
      const interval = Math.max(50, 150 - intensity * 100);

      if (intensity >= maxIntensity) {
        if (buildupRef.current) clearInterval(buildupRef.current);
      }
    }, 100);
  }, [isEnabled, maxIntensity, buildupDuration, settings.hapticFeedback, getHapticStyle]);

  // Stop buildup
  const stopBuildup = useCallback(() => {
    isActiveRef.current = false;
    if (buildupRef.current) {
      clearInterval(buildupRef.current);
      buildupRef.current = null;
    }
    setCurrentIntensity(0);
  }, []);

  // Heavy thump (for reveal climax)
  const climaxThump = useCallback(async () => {
    if (!isEnabled) return;

    // Series of heavy impacts for dramatic effect
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await new Promise(resolve => setTimeout(resolve, 50));
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await new Promise(resolve => setTimeout(resolve, 30));
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [isEnabled]);

  // Heartbeat pattern (60 BPM for NSFW mode)
  const startHeartbeat = useCallback(async () => {
    if (!isEnabled) return;

    isActiveRef.current = true;

    const beat = async () => {
      if (!isActiveRef.current) return;

      // Double beat pattern (lub-dub)
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      await new Promise(resolve => setTimeout(resolve, 100));
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      // Schedule next beat (60 BPM = 1000ms interval)
      patternRef.current = setTimeout(beat, 900);
    };

    beat();
  }, [isEnabled]);

  // Stop heartbeat
  const stopHeartbeat = useCallback(() => {
    isActiveRef.current = false;
    if (patternRef.current) {
      clearTimeout(patternRef.current);
      patternRef.current = null;
    }
  }, []);

  // Silk ripple pattern (soft cascading)
  const silkRipple = useCallback(async () => {
    if (!isEnabled) return;

    for (let i = 0; i < 5; i++) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await new Promise(resolve => setTimeout(resolve, 80 + i * 20));
    }
  }, [isEnabled]);

  // Glass shatter pattern
  const glassShatter = useCallback(async () => {
    if (!isEnabled) return;

    // Initial crack
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    await new Promise(resolve => setTimeout(resolve, 50));

    // Cascade of fragments
    for (let i = 0; i < 8; i++) {
      const style = i < 3
        ? Haptics.ImpactFeedbackStyle.Medium
        : Haptics.ImpactFeedbackStyle.Light;
      await Haptics.impactAsync(style);
      await new Promise(resolve => setTimeout(resolve, 30 + Math.random() * 40));
    }
  }, [isEnabled]);

  // Selection feedback
  const selection = useCallback(async () => {
    if (!isEnabled) return;
    await Haptics.selectionAsync();
  }, [isEnabled]);

  // Success notification
  const success = useCallback(async () => {
    if (!isEnabled) return;
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [isEnabled]);

  // Warning notification
  const warning = useCallback(async () => {
    if (!isEnabled) return;
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  }, [isEnabled]);

  // Error notification
  const error = useCallback(async () => {
    if (!isEnabled) return;
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  }, [isEnabled]);

  // Play a named pattern
  const playPattern = useCallback(async (pattern: HapticPattern) => {
    switch (pattern) {
      case 'buildup':
        await startBuildup();
        break;
      case 'climax':
        await climaxThump();
        break;
      case 'success':
        await success();
        break;
      case 'warning':
        await warning();
        break;
      case 'pulse':
        await pulse(0.5);
        break;
      case 'heartbeat':
        await startHeartbeat();
        break;
    }
  }, [startBuildup, climaxThump, success, warning, pulse, startHeartbeat]);

  return {
    isEnabled,
    currentIntensity,
    pulse,
    startBuildup,
    stopBuildup,
    climaxThump,
    startHeartbeat,
    stopHeartbeat,
    silkRipple,
    glassShatter,
    selection,
    success,
    warning,
    error,
    playPattern,
  };
}
