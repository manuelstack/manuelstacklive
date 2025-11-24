export interface Scenario {
  id: string;
  title: string;
  emoji: string;
  language: string;
  voiceName: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  systemInstruction: string;
  goal: string;
}

export interface AudioVisualizerData {
  volume: number;
}