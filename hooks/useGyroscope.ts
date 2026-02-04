import { useEffect, useRef, useState, useCallback } from 'react';
import { Gyroscope, DeviceMotion } from 'expo-sensors';
import { Platform } from 'react-native';
import Animated, {
  useSharedValue,
  withSpring,
  cancelAnimation,
} from 'react-native-reanimated';

interface GyroscopeData {
  x: number;
  y: number;
  z: number;
}

interface UseGyroscopeConfig {
  sensitivity?: number;
  smoothing?: number;
  enabled?: boolean;
}

export function useGyroscope({
  sensitivity = 1,
  smoothing = 0.15,
  enabled = true,
}: UseGyroscopeConfig = {}) {
  const [isAvailable, setIsAvailable] = useState(false);
  const subscriptionRef = useRef<ReturnType<typeof DeviceMotion.addListener> | null>(null);

  // Animated values for smooth transitions
  const tiltX = useSharedValue(0);
  const tiltY = useSharedValue(0);
  const rotation = useSharedValue(0);

  // Raw values for non-animated use
  const [rawTilt, setRawTilt] = useState<GyroscopeData>({ x: 0, y: 0, z: 0 });

  const handleMotionData = useCallback(
    (data: { rotation?: { alpha: number; beta: number; gamma: number } }) => {
      if (!data.rotation) return;

      const { beta, gamma, alpha } = data.rotation;

      // Normalize values (-1 to 1 range)
      const normalizedX = Math.max(-1, Math.min(1, (gamma / 90) * sensitivity));
      const normalizedY = Math.max(-1, Math.min(1, (beta / 90) * sensitivity));
      const normalizedZ = alpha / 360;

      setRawTilt({ x: normalizedX, y: normalizedY, z: normalizedZ });

      // Smooth animated transitions
      tiltX.value = withSpring(normalizedX, {
        damping: 15,
        stiffness: 100,
        mass: smoothing,
      });

      tiltY.value = withSpring(normalizedY, {
        damping: 15,
        stiffness: 100,
        mass: smoothing,
      });

      rotation.value = withSpring(normalizedZ, {
        damping: 20,
        stiffness: 80,
        mass: smoothing,
      });
    },
    [sensitivity, smoothing, tiltX, tiltY, rotation]
  );

  useEffect(() => {
    if (Platform.OS === 'web' || !enabled) {
      return;
    }

    const subscribe = async () => {
      try {
        const available = await DeviceMotion.isAvailableAsync();
        setIsAvailable(available);

        if (!available) {
          console.log('DeviceMotion not available');
          return;
        }

        DeviceMotion.setUpdateInterval(50); // 20fps for smooth motion
        subscriptionRef.current = DeviceMotion.addListener(handleMotionData);
      } catch (error) {
        console.log('DeviceMotion error:', error);
        setIsAvailable(false);
      }
    };

    subscribe();

    return () => {
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
      cancelAnimation(tiltX);
      cancelAnimation(tiltY);
      cancelAnimation(rotation);
    };
  }, [enabled, handleMotionData, tiltX, tiltY, rotation]);

  const resetTilt = useCallback(() => {
    tiltX.value = withSpring(0, { damping: 20, stiffness: 100 });
    tiltY.value = withSpring(0, { damping: 20, stiffness: 100 });
    rotation.value = withSpring(0, { damping: 20, stiffness: 100 });
    setRawTilt({ x: 0, y: 0, z: 0 });
  }, [tiltX, tiltY, rotation]);

  return {
    tiltX,
    tiltY,
    rotation,
    rawTilt,
    isAvailable,
    resetTilt,
  };
}
