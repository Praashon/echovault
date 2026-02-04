import { useEffect, useRef, useState, useCallback } from 'react';
import { Accelerometer } from 'expo-sensors';
import { Platform } from 'react-native';

interface ShakeConfig {
  threshold?: number;
  timeout?: number;
  onShake?: () => void;
}

export function useShakeDetection({
  threshold = 1.5,
  timeout = 1000,
  onShake,
}: ShakeConfig = {}) {
  const [isShaking, setIsShaking] = useState(false);
  const [shakeCount, setShakeCount] = useState(0);
  const lastShakeRef = useRef<number>(0);
  const subscriptionRef = useRef<ReturnType<typeof Accelerometer.addListener> | null>(null);

  const handleAccelerometerData = useCallback(
    ({ x, y, z }: { x: number; y: number; z: number }) => {
      const totalForce = Math.sqrt(x * x + y * y + z * z);

      if (totalForce > threshold) {
        const now = Date.now();
        if (now - lastShakeRef.current > timeout) {
          lastShakeRef.current = now;
          setIsShaking(true);
          setShakeCount(prev => prev + 1);

          onShake?.();

          // Reset shaking state after a short delay
          setTimeout(() => {
            setIsShaking(false);
          }, 500);
        }
      }
    },
    [threshold, timeout, onShake]
  );

  useEffect(() => {
    // Web doesn't support accelerometer
    if (Platform.OS === 'web') {
      return;
    }

    const subscribe = async () => {
      try {
        const { status } = await Accelerometer.getPermissionsAsync();
        if (status !== 'granted') {
          const { status: newStatus } = await Accelerometer.requestPermissionsAsync();
          if (newStatus !== 'granted') {
            console.log('Accelerometer permission denied');
            return;
          }
        }

        Accelerometer.setUpdateInterval(100);
        subscriptionRef.current = Accelerometer.addListener(handleAccelerometerData);
      } catch (error) {
        console.log('Accelerometer not available:', error);
      }
    };

    subscribe();

    return () => {
      subscriptionRef.current?.remove();
      subscriptionRef.current = null;
    };
  }, [handleAccelerometerData]);

  const resetShakeCount = useCallback(() => {
    setShakeCount(0);
  }, []);

  return {
    isShaking,
    shakeCount,
    resetShakeCount,
  };
}
