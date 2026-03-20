import type { Subject } from "./quizBank";
import { QUIZ_BANK } from "./quizBank";

export type WrongAnswer = {
  questionId: string;
  topic: string;
  prompt: string;
  yourAnswer: string;
  correctAnswer: string;
};

export function gradeQuiz(
  subject: Subject,
  answers: Record<string, number | null | undefined>
) {
  const questions = QUIZ_BANK[subject];
  const total = questions.length;

  let score = 0;
  const wrong: WrongAnswer[] = [];

  for (const q of questions) {
    const chosen = answers[q.id];
    if (typeof chosen === "number" && chosen === q.correctIndex) {
      score += 1;
      continue;
    }

    const yourAnswer =
      typeof chosen === "number" && chosen >= 0 && chosen < q.choices.length
        ? q.choices[chosen]
        : "(No answer)";

    wrong.push({
      questionId: q.id,
      topic: q.topic,
      prompt: q.prompt,
      yourAnswer,
      correctAnswer: q.choices[q.correctIndex] ?? "(Missing correct option)",
    });
  }

  const percent = total > 0 ? Math.round((score / total) * 100) : 0;

  return { score, total, percent, wrong };
}

