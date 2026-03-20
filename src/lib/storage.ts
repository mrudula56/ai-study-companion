import type { QuizAttempt } from "./quizTypes";

const QUIZ_HISTORY_KEY = "ai-study-companion:quizHistory:v1";

function safeJsonParse<T>(value: string): T | null {
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

export function loadLocalQuizHistory(): QuizAttempt[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(QUIZ_HISTORY_KEY);
  if (!raw) return [];

  const parsed = safeJsonParse<QuizAttempt[]>(raw);
  return Array.isArray(parsed) ? parsed : [];
}

export function saveQuizAttemptToLocalHistory(attempt: QuizAttempt) {
  if (typeof window === "undefined") return;

  const current = loadLocalQuizHistory();
  const without = current.filter((x) => x.attemptId !== attempt.attemptId);
  const next = [attempt, ...without].slice(0, 50);
  window.localStorage.setItem(QUIZ_HISTORY_KEY, JSON.stringify(next));
}

