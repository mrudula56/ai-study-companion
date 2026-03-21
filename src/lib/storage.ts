import type { QuizAttempt } from "./quizTypes";
import type { CustomQuizAttempt } from "./customQuizTypes";

const QUIZ_HISTORY_KEY = "ai-study-companion:quizHistory:v1";
const CUSTOM_QUIZ_HISTORY_KEY = "ai-study-companion:customQuizHistory:v1";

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

export function loadLocalCustomQuizHistory(): CustomQuizAttempt[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(CUSTOM_QUIZ_HISTORY_KEY);
  if (!raw) return [];

  const parsed = safeJsonParse<CustomQuizAttempt[]>(raw);
  return Array.isArray(parsed) ? parsed : [];
}

export function saveCustomQuizAttemptToLocalHistory(attempt: CustomQuizAttempt) {
  if (typeof window === "undefined") return;

  const current = loadLocalCustomQuizHistory();
  const without = current.filter((x) => x.attemptId !== attempt.attemptId);
  const next = [attempt, ...without].slice(0, 50);
  window.localStorage.setItem(CUSTOM_QUIZ_HISTORY_KEY, JSON.stringify(next));
}

