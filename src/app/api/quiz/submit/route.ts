import { NextResponse } from "next/server";
import { gradeQuiz } from "@/lib/quizScoring";
import { SUBJECTS, type Subject } from "@/lib/quizBank";
import { getHindsightBankId, hindsightRetainItems } from "@/lib/hindsight";
import type { QuizAttempt } from "@/lib/quizTypes";
import type { CustomQuizAttempt, CustomQuizDifficulty } from "@/lib/customQuizTypes";

function isSubject(value: unknown): value is Subject {
  return typeof value === "string" && SUBJECTS.includes(value as Subject);
}

const CUSTOM_DIFFICULTIES: CustomQuizDifficulty[] = ["Easy", "Medium", "Hard"];
function isDifficulty(value: unknown): value is CustomQuizDifficulty {
  return typeof value === "string" && CUSTOM_DIFFICULTIES.includes(value as CustomQuizDifficulty);
}

function deriveWeakTopic(prompt: string): string {
  // Short, human-friendly "weak topic" label from the question prompt.
  const trimmed = prompt.trim();
  const firstClause = trimmed.split(/[.?!;]/)[0] ?? trimmed;
  const words = firstClause
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);
  return words.slice(0, 8).join(" ");
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      subject?: unknown;
      topic?: unknown;
      answers?: unknown;
      score?: unknown;
      total?: unknown;
      wrongAnswers?: unknown;
      difficulty?: unknown;
      at?: unknown;
    };

    const subjectText = typeof body?.subject === "string" ? body.subject.trim() : "";
    if (!subjectText) {
      return NextResponse.json({ error: "Subject is required." }, { status: 400 });
    }

    const bankId = getHindsightBankId();
    const at =
      typeof body?.at === "string" && body.at.trim().length > 0
        ? body.at.trim()
        : new Date().toISOString();

    // Standard Math/Science/English quiz flow (uses answers indexes).
    if (isSubject(subjectText)) {
      const rawAnswers = body?.answers;
      if (!rawAnswers || typeof rawAnswers !== "object") {
        return NextResponse.json(
          { error: "Answers must be an object of {questionId: selectedIndex}." },
          { status: 400 }
        );
      }

      const answers: Record<string, number | null> = {};
      for (const [k, v] of Object.entries(rawAnswers as Record<string, unknown>)) {
        answers[k] = typeof v === "number" ? v : null;
      }

      const stdSubject = subjectText;
      const graded = gradeQuiz(stdSubject, answers);
      const { score, total, percent, wrong } = graded;

      const attemptId =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `attempt_${Date.now()}`;

      const weakTopics = Array.from(new Set(wrong.map((w) => w.topic)));

      const summaryContent = [
        "Quiz summary",
        `Subject: ${stdSubject}`,
        `Score: ${score}/${total}`,
        `Percent: ${percent}%`,
        `Wrong topics: ${weakTopics.length ? weakTopics.join(", ") : "None"}`,
        `Attempt: ${attemptId}`,
        `At: ${at}`,
      ].join("; ");

      const wrongContents = wrong.map((w) =>
        [
          "Quiz wrong answer",
          `Subject: ${stdSubject}`,
          `Topic: ${w.topic}`,
          `Question: ${w.prompt}`,
          `Your answer: ${w.yourAnswer}`,
          `Correct answer: ${w.correctAnswer}`,
          `Attempt: ${attemptId}`,
          `At: ${at}`,
        ].join("; ")
      );

      const items = [
        { content: summaryContent, timestamp: at },
        ...wrongContents.map((content) => ({ content, timestamp: at })),
      ];

      let hindsightSaved = false;
      let hindsightError: string | undefined;

      try {
        const hindsightResponse = await hindsightRetainItems({
          bankId,
          items,
          asyncProcess: false,
        });
        console.log("[Hindsight] Retain response (standard quiz):", hindsightResponse);
        hindsightSaved = true;
      } catch (err) {
        console.error("[Hindsight] Retain error (standard quiz):", err);
        hindsightSaved = false;
        hindsightError =
          err instanceof Error ? err.message : "Failed to save to Hindsight.";
      }

      const attempt: QuizAttempt = {
        attemptId,
        subject: stdSubject,
        score,
        total,
        percent,
        at,
        weakTopics,
        wrongCount: wrong.length,
      };

      return NextResponse.json({
        attempt,
        hindsightSaved,
        hindsightError,
      });
    }

    // Custom topic quiz flow (uses precomputed score + wrongAnswers from the UI).
    if (
      typeof body?.score !== "number" ||
      typeof body?.total !== "number" ||
      !Array.isArray(body?.wrongAnswers) ||
      !isDifficulty(body?.difficulty)
    ) {
      return NextResponse.json(
        {
          error:
            "Custom quiz submission requires: subject, score, total, wrongAnswers[], difficulty.",
        },
        { status: 400 }
      );
    }

    const score = body.score;
    const total = body.total;
    const difficulty = body.difficulty;
    const topicText =
      typeof body?.topic === "string" ? body.topic.trim() : "";
    if (!topicText) {
      return NextResponse.json(
        { error: "Custom quiz submission requires: topic." },
        { status: 400 }
      );
    }
    const wrongAnswers = body.wrongAnswers as Array<Record<string, unknown>>;

    const attemptId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `attempt_${Date.now()}`;

    const percent = total > 0 ? Math.round((score / total) * 100) : 0;

    const wrong = wrongAnswers
      .map((w) => {
        const questionPrompt =
          typeof w.questionPrompt === "string" ? w.questionPrompt : "";
        if (!questionPrompt.trim()) return null;
        return {
          questionPrompt,
          yourAnswer:
            typeof w.yourAnswer === "string" && w.yourAnswer.trim().length > 0
              ? w.yourAnswer
              : "(No answer)",
          correctAnswer:
            typeof w.correctAnswer === "string" && w.correctAnswer.trim().length > 0
              ? w.correctAnswer
              : "(Missing correct option)",
          weakTopic: deriveWeakTopic(questionPrompt),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const weakTopics = Array.from(new Set(wrong.map((w) => w.weakTopic))).filter(
      (t) => t.toLowerCase() !== "none"
    );

    const summaryContent = [
      "Quiz summary",
      "Subject: Custom",
      `Quiz topic: ${topicText}`,
      `Difficulty: ${difficulty}`,
      `Score: ${score}/${total}`,
      `Percent: ${percent}%`,
      `Wrong topics: ${weakTopics.length ? weakTopics.join(", ") : "None"}`,
      `Attempt: ${attemptId}`,
      `At: ${at}`,
    ].join("; ");

    const wrongContents = wrong.map((w) =>
      [
        "Quiz wrong answer",
        "Subject: Custom",
        `Quiz topic: ${topicText}`,
        `Difficulty: ${difficulty}`,
        `Topic: ${w.weakTopic}`,
        `Question: ${w.questionPrompt}`,
        `Your answer: ${w.yourAnswer}`,
        `Correct answer: ${w.correctAnswer}`,
        `Attempt: ${attemptId}`,
        `At: ${at}`,
      ].join("; ")
    );

    const items = [
      { content: summaryContent, timestamp: at },
      ...wrongContents.map((content) => ({ content, timestamp: at })),
    ];

    let hindsightSaved = false;
    let hindsightError: string | undefined;

    try {
      const hindsightResponse = await hindsightRetainItems({
        bankId,
        items,
        asyncProcess: false,
      });
      console.log("[Hindsight] Retain response (custom quiz):", hindsightResponse);
      console.log("Custom quiz saved:", topicText, score);
      hindsightSaved = true;
    } catch (err) {
      console.error("[Hindsight] Retain error (custom quiz):", err);
      hindsightSaved = false;
      hindsightError =
        err instanceof Error ? err.message : "Failed to save to Hindsight.";
    }

    const attempt: CustomQuizAttempt = {
      attemptId,
      topic: topicText,
      difficulty,
      score,
      total,
      percent,
      at,
      wrongCount: wrong.length,
      weakTopics,
    };

    return NextResponse.json({
      attempt,
      hindsightSaved,
      hindsightError,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Quiz submission failed." },
      { status: 500 }
    );
  }
}

