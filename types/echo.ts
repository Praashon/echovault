// EchoVault Type Definitions

export interface Echo {
  id: string;
  imageUri: string;
  riddle: string;
  detectedObjects: string[];
  createdAt: number;
  isRevealed: boolean;
  mood: EchoMood;
  mode: ContentMode;
}

export type ContentMode = 'sfw' | 'nsfw';

export type EchoMood = 'mystical' | 'sensual' | 'playful' | 'enigmatic';

export interface AppSettings {
  nsfwMode: boolean;
  ageVerified: boolean;
  hapticFeedback: number; // 0-1 intensity
  biometricLock: boolean;
  selectedMood: EchoMood;
  onboardingComplete: boolean;
}

export interface RevealState {
  isShaking: boolean;
  isRevealing: boolean;
  revealProgress: number;
  currentRiddle: string;
  decryptedText: string;
}

export interface VaultNode {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  echo: Echo;
  connections: string[];
}

// AI Analysis Result
export interface ImageAnalysisResult {
  objects: string[];
  description: string;
  mood: string;
}

// Riddle Templates
export interface RiddleTemplate {
  id: number;
  template: string;
  mood: EchoMood;
  mode: ContentMode;
}
