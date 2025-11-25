// Declare globals injected by the environment
declare global {
  var __firebase_config: string | undefined;
  var __initial_auth_token: string | undefined;
  var __app_id: string | undefined;
}

export interface SubScores {
  empathy: number;
  compliance: number;
  resolution: number;
}

export interface BPOAnalysis {
  qualityScore: number;
  subScores: SubScores;
  sentiment: 'Positive' | 'Neutral' | 'Negative';
  callCategory: string;
  transcript: string;
  summary: string;
  coachingPoints: string[];
  suggestedNextAction: string;
}

export interface FirestoreReport extends BPOAnalysis {
  timestamp: string;
  filename: string;
}