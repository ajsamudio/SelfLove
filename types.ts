
export enum AppView {
  HOME = 'home',
  AFFIRMATIONS = 'affirmations',
  MEDITATION = 'meditation',
  COACH = 'coach'
}

export interface Affirmation {
  text: string;
  theme: string;
}

export interface MeditationSession {
  title: string;
  duration: string;
  script: string;
}

export interface TranscriptionMessage {
  text: string;
  isUser: boolean;
}
