export type VoiceName = 'Kore' | 'Puck' | 'Fenrir' | 'Charon' | 'Zephyr';

export interface VoiceProfile {
  id: VoiceName;
  name: string;
  gender: 'Female' | 'Male' | 'Neutral';
  tone: string;
  description: string;
  previewSampleText: string;
  avatarColor: string;
  recommendedFor: string[];
}

export interface SpeechStylePreset {
  id: string;
  name: string;
  description: string;
  promptStyle: string;
  icon: string;
}

export interface AudioGenerationItem {
  id: string;
  title: string;
  text: string;
  voiceName: string;
  style?: string;
  engine: 'gemini' | 'browser';
  timestamp: number;
  audioUrl?: string; // Blob or Data URL
  audioBase64?: string;
  duration?: number;
  mimeType: string;
  isDialogue?: boolean;
  dialogueSpeakers?: {
    speaker1: { name: string; voiceName: string };
    speaker2: { name: string; voiceName: string };
  };
}

export interface DialogueTurn {
  id: string;
  speaker: string;
  voiceName: VoiceName;
  text: string;
  style?: string;
}

export interface ScriptTemplate {
  id: string;
  category: 'Podcast' | 'Storytelling' | 'Commercial' | 'Meditation' | 'News' | 'Dialogue';
  title: string;
  description: string;
  defaultVoice: VoiceName;
  defaultStyle?: string;
  text: string;
}
