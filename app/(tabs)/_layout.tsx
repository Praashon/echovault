import { Tabs } from 'expo-router';
import { View, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Circle } from 'react-native-svg';
import Animated, {
  useAnimatedStyle,
  withRepeat,
  withTiming,
  useSharedValue,
  withSequence,
} from 'react-native-reanimated';
import { useEffect } from 'react';
import { COLORS } from '@/constants/theme';
import { useApp } from '@/context/AppContext';

// Custom Tab Bar Icons
function CameraIcon({ focused }: { focused: boolean }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Path
        d="M23 19C23 19.5304 22.7893 20.0391 22.4142 20.4142C22.0391 20.7893 21.5304 21 21 21H3C2.46957 21 1.96086 20.7893 1.58579 20.4142C1.21071 20.0391 1 19.5304 1 19V8C1 7.46957 1.21071 6.96086 1.58579 6.58579C1.96086 6.21071 2.46957 6 3 6H7L9 3H15L17 6H21C21.5304 6 22.0391 6.21071 22.4142 6.58579C22.7893 6.96086 23 7.46957 23 8V19Z"
        stroke={focused ? COLORS.roseGold : COLORS.textSecondary}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle
        cx="12"
        cy="13"
        r="4"
        stroke={focused ? COLORS.roseGold : COLORS.textSecondary}
        strokeWidth={2}
      />
    </Svg>
  );
}

function VaultIcon({ focused }: { focused: boolean }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Circle
        cx="12"
        cy="8"
        r="3"
        stroke={focused ? COLORS.roseGold : COLORS.textSecondary}
        strokeWidth={2}
      />
      <Circle
        cx="6"
        cy="16"
        r="2.5"
        stroke={focused ? COLORS.roseGold : COLORS.textSecondary}
        strokeWidth={2}
      />
      <Circle
        cx="18"
        cy="16"
        r="2.5"
        stroke={focused ? COLORS.roseGold : COLORS.textSecondary}
        strokeWidth={2}
      />
      <Path
        d="M12 11V13M9 14L7.5 14.5M15 14L16.5 14.5"
        stroke={focused ? COLORS.roseGold : COLORS.textSecondary}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function SettingsIcon({ focused }: { focused: boolean }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Circle
        cx="12"
        cy="12"
        r="3"
        stroke={focused ? COLORS.roseGold : COLORS.textSecondary}
        strokeWidth={2}
      />
      <Path
        d="M12 1V3M12 21V23M4.22 4.22L5.64 5.64M18.36 18.36L19.78 19.78M1 12H3M21 12H23M4.22 19.78L5.64 18.36M18.36 5.64L19.78 4.22"
        stroke={focused ? COLORS.roseGold : COLORS.textSecondary}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

const AnimatedView = Animated.createAnimatedComponent(View);

function HeartbeatOverlay() {
  const { settings } = useApp();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (settings.nsfwMode && settings.ageVerified) {
      // 60 BPM heartbeat effect
      scale.value = withRepeat(
        withSequence(
          withTiming(1.02, { duration: 100 }),
          withTiming(1, { duration: 100 }),
          withTiming(1.015, { duration: 100 }),
          withTiming(1, { duration: 700 })
        ),
        -1,
        false
      );
      opacity.value = withTiming(1, { duration: 500 });
    } else {
      opacity.value = withTiming(0, { duration: 500 });
      scale.value = withTiming(1, { duration: 300 });
    }
  }, [settings.nsfwMode, settings.ageVerified]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <AnimatedView style={[StyleSheet.absoluteFillObject, animatedStyle]} pointerEvents="none">
      <View style={styles.heartbeatOverlay} />
    </AnimatedView>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { settings } = useApp();
  const isNSFW = settings.nsfwMode && settings.ageVerified;

  return (
    <View style={styles.container}>
      {isNSFW && <HeartbeatOverlay />}
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: 'rgba(10, 10, 10, 0.95)',
            borderTopWidth: 0,
            paddingBottom: insets.bottom,
            height: 80 + insets.bottom,
            paddingTop: 12,
            ...Platform.select({
              ios: {
                shadowColor: COLORS.crimsonGlow,
                shadowOffset: { width: 0, height: -4 },
                shadowOpacity: 0.15,
                shadowRadius: 12,
              },
              android: {
                elevation: 8,
              },
            }),
          },
          tabBarActiveTintColor: COLORS.roseGold,
          tabBarInactiveTintColor: COLORS.textSecondary,
          tabBarLabelStyle: {
            fontFamily: 'System',
            fontSize: 11,
            fontWeight: '500',
            letterSpacing: 0.5,
            marginTop: 4,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
            tabBarIcon: ({ focused }) => <CameraIcon focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="vault"
          options={{
            title: 'Vault',
            tabBarIcon: ({ focused }) => <VaultIcon focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            title: 'Settings',
            tabBarIcon: ({ focused }) => <SettingsIcon focused={focused} />,
          }}
        />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.obsidian,
  },
  heartbeatOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(139, 41, 66, 0.03)',
  },
});
