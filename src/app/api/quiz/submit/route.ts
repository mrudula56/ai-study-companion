import { NextResponse } from "next/server";
import { gradeQuiz } from "@/lib/quizScoring";
import { SUBJECTS, type Subject } from "@/lib/quizBank";
import { getHindsightBankId, hindsightRetainItems } from "@/lib/hindsight";
import type { QuizAttempt } from "@/lib/quizTypes";

function isSubject(value: unknown): value is Subject {
  return typeof value === "string" && SUBJECTS.includes(value as Subject);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      subject?: unknown;
      answers?: unknown;
    };

    if (!isSubject(body?.subject)) {
      return NextResponse.json({ error: "Invalid subject." }, { status: 400 });
    }

    const subject = body.subject;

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

    const bankId = getHindsightBankId();
    const { score, total, percent, wrong } = gradeQuiz(subject, answers);

    const attemptId =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `attempt_${Date.now()}`;

    const at = new Date().toISOString();

    const weakTopics = Array.from(new Set(wrong.map((w) => w.topic)));

    const summaryContent = [
      "Quiz summary",
      `Subject: ${subject}`,
      `Score: ${score}/${total}`,
      `Percent: ${percent}%`,
      `Wrong topics: ${weakTopics.length ? weakTopics.join(", ") : "None"}`,
      `Attempt: ${attemptId}`,
      `At: ${at}`,
    ].join("; ");

    const wrongContents = wrong.map((w) =>
      [
        "Quiz wrong answer",
        `Subject: ${subject}`,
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
      subject,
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
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Quiz submission failed." },
      { status: 500 }
    );
  }
}

