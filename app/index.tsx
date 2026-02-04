import { Redirect } from 'expo-router';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useApp } from '@/context/AppContext';
import { COLORS } from '@/constants/theme';

export default function Index() {
  const { settings, isLoading } = useApp();

  // Show loading state while settings are being loaded
  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={COLORS.roseGold} />
      </View>
    );
  }

  // Redirect to awakening if onboarding is not complete
  if (!settings.onboardingComplete) {
    return <Redirect href="/awakening" />;
  }

  // Otherwise, go to main tabs
  return <Redirect href="/(tabs)" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.obsidian,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
