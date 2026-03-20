import type { Subject } from "./quizBank";

export type QuizAttempt = {
  attemptId: string;
  subject: Subject;
  score: number;
  total: number;
  percent: number;
  at: string; // ISO timestamp
  weakTopics: string[];
  wrongCount: number;
};

export type WeakTopic = {
  topic: string;
  count: number;
  subjects: Subject[];
};

