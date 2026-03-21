export type CustomQuizDifficulty = "Easy" | "Medium" | "Hard";

export type CustomQuizQuestion = {
  id: string;
  topic: string; // overall quiz topic
  prompt: string;
  choices: [string, string, string, string]; // A-D
  correctIndex: 0 | 1 | 2 | 3;
};

export type CustomQuizAttempt = {
  attemptId: string;
  topic: string;
  difficulty: CustomQuizDifficulty;
  score: number;
  total: number;
  percent: number;
  at: string;
  wrongCount: number;
  weakTopics: string[];
};

