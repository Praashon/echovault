import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppSettings, Echo, ContentMode, EchoMood } from '@/types/echo';

interface AppContextType {
  settings: AppSettings;
  echoes: Echo[];
  updateSettings: (updates: Partial<AppSettings>) => Promise<void>;
  addEcho: (echo: Echo) => Promise<void>;
  deleteEcho: (id: string) => Promise<void>;
  updateEcho: (id: string, updates: Partial<Echo>) => Promise<void>;
  getContentMode: () => ContentMode;
  isLoading: boolean;
}

const defaultSettings: AppSettings = {
  nsfwMode: false,
  ageVerified: false,
  hapticFeedback: 0.7,
  biometricLock: false,
  selectedMood: 'mystical',
  onboardingComplete: false,
};

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  settings: '@echovault_settings',
  echoes: '@echovault_echoes',
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [echoes, setEchoes] = useState<Echo[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load data from storage on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const [storedSettings, storedEchoes] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.settings),
          AsyncStorage.getItem(STORAGE_KEYS.echoes),
        ]);

        if (storedSettings) {
          setSettings(JSON.parse(storedSettings));
        }
        if (storedEchoes) {
          setEchoes(JSON.parse(storedEchoes));
        }
      } catch (error) {
        console.error('Error loading data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  const updateSettings = useCallback(async (updates: Partial<AppSettings>) => {
    const newSettings = { ...settings, ...updates };
    setSettings(newSettings);
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(newSettings));
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  }, [settings]);

  const addEcho = useCallback(async (echo: Echo) => {
    const newEchoes = [echo, ...echoes];
    setEchoes(newEchoes);
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.echoes, JSON.stringify(newEchoes));
    } catch (error) {
      console.error('Error saving echo:', error);
    }
  }, [echoes]);

  const deleteEcho = useCallback(async (id: string) => {
    const newEchoes = echoes.filter(e => e.id !== id);
    setEchoes(newEchoes);
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.echoes, JSON.stringify(newEchoes));
    } catch (error) {
      console.error('Error deleting echo:', error);
    }
  }, [echoes]);

  const updateEcho = useCallback(async (id: string, updates: Partial<Echo>) => {
    const newEchoes = echoes.map(e => e.id === id ? { ...e, ...updates } : e);
    setEchoes(newEchoes);
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.echoes, JSON.stringify(newEchoes));
    } catch (error) {
      console.error('Error updating echo:', error);
    }
  }, [echoes]);

  const getContentMode = useCallback((): ContentMode => {
    return settings.nsfwMode && settings.ageVerified ? 'nsfw' : 'sfw';
  }, [settings.nsfwMode, settings.ageVerified]);

  return (
    <AppContext.Provider
      value={{
        settings,
        echoes,
        updateSettings,
        addEcho,
        deleteEcho,
        updateEcho,
        getContentMode,
        isLoading,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
