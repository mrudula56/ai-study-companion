import { NextResponse } from "next/server";
import { getHindsightBankId, hindsightRetainItems } from "@/lib/hindsight";
import type {
  CustomQuizAttempt,
  CustomQuizQuestion,
  CustomQuizDifficulty,
} from "@/lib/customQuizTypes";

const DIFFICULTIES: CustomQuizDifficulty[] = ["Easy", "Medium", "Hard"];

function isDifficulty(value: unknown): value is CustomQuizDifficulty {
  return typeof value === "string" && DIFFICULTIES.includes(value as CustomQuizDifficulty);
}

function makeAttemptId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `attempt_${Date.now()}`;
}

function deriveWeakTopic(prompt: string) {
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
      topic?: unknown;
      difficulty?: unknown;
      questions?: unknown;
      answers?: unknown;
    };

    const topic = typeof body?.topic === "string" ? body.topic.trim() : "";
    const difficulty = body?.difficulty;
    const questions = body?.questions;
    const answers = body?.answers;

    if (!topic) {
      return NextResponse.json({ error: "Quiz topic is required." }, { status: 400 });
    }
    if (!isDifficulty(difficulty)) {
      return NextResponse.json({ error: "Invalid difficulty." }, { status: 400 });
    }
    if (!Array.isArray(questions) || questions.length === 0) {
      return NextResponse.json({ error: "Questions are required." }, { status: 400 });
    }
    if (!answers || typeof answers !== "object") {
      return NextResponse.json({ error: "Answers must be an object." }, { status: 400 });
    }

    const qList: CustomQuizQuestion[] = [];
    for (const q of questions) {
      if (typeof q !== "object" || q === null) continue;
      const qq = q as Record<string, unknown>;
      const id = typeof qq.id === "string" ? qq.id : null;
      const prompt = typeof qq.prompt === "string" ? qq.prompt : null;
      const choices = Array.isArray(qq.choices) ? qq.choices : null;
      const correctIndex = typeof qq.correctIndex === "number" ? qq.correctIndex : null;
      if (!id || !prompt || !choices || typeof correctIndex !== "number") continue;
      if (choices.length !== 4) continue;
      if (correctIndex < 0 || correctIndex > 3) continue;
      const normalizedChoices = choices
        .map((c) => (typeof c === "string" ? c.trim() : ""))
        .filter((c: string) => c.length > 0);
      if (normalizedChoices.length !== 4) continue;
      qList.push({
        id,
        topic,
        prompt,
        choices: normalizedChoices as [string, string, string, string],
        correctIndex: correctIndex as 0 | 1 | 2 | 3,
      });
    }

    if (qList.length === 0) {
      return NextResponse.json({ error: "Invalid questions payload." }, { status: 400 });
    }

    const answersObj = answers as Record<string, unknown>;

    let score = 0;
    const wrong: Array<{
      questionPrompt: string;
      weakTopic: string;
      yourAnswer: string;
      correctAnswer: string;
    }> = [];

    for (const q of qList) {
      const selected = answersObj[q.id];
      const selectedIndex =
        typeof selected === "number" && selected >= 0 && selected <= 3
          ? selected
          : null;

      const yourAnswer =
        selectedIndex === null ? "(No answer)" : q.choices[selectedIndex] ?? "(Invalid)";

      if (selectedIndex !== null && selectedIndex === q.correctIndex) {
        score += 1;
      } else {
        const correctAnswer = q.choices[q.correctIndex] ?? "(Missing correct option)";
        wrong.push({
          questionPrompt: q.prompt,
          weakTopic: deriveWeakTopic(q.prompt),
          yourAnswer,
          correctAnswer,
        });
      }
    }

    const total = qList.length;
    const percent = total > 0 ? Math.round((score / total) * 100) : 0;

    const attemptId = makeAttemptId();
    const at = new Date().toISOString();

    const weakTopics = Array.from(new Set(wrong.map((w) => w.weakTopic))).slice(0, 10);
    const weakTopicsText = weakTopics.length ? weakTopics.join(", ") : "None";

    const summaryContent = [
      "Quiz summary",
      "Subject: Custom",
      `Quiz topic: ${topic}`,
      `Difficulty: ${difficulty}`,
      `Score: ${score}/${total}`,
      `Percent: ${percent}%`,
      `Wrong topics: ${weakTopicsText}`,
      `Attempt: ${attemptId}`,
      `At: ${at}`,
    ].join("; ");

    const wrongContents = wrong.map((w) =>
      [
        "Quiz wrong answer",
        "Subject: Custom",
        `Quiz topic: ${topic}`,
        `Difficulty: ${difficulty}`,
        `Topic: ${w.weakTopic}`,
        `Question: ${w.questionPrompt}`,
        `Your answer: ${w.yourAnswer}`,
        `Correct answer: ${w.correctAnswer}`,
        `Attempt: ${attemptId}`,
        `At: ${at}`,
      ].join("; ")
    );

    let hindsightSaved = false;
    let hindsightError: string | undefined;

    try {
      const items = [
        { content: summaryContent, timestamp: at },
        ...wrongContents.map((content) => ({ content, timestamp: at })),
      ];
      const hindsightResponse = await hindsightRetainItems({
        bankId: getHindsightBankId(),
        items,
        asyncProcess: false,
      });
      console.log("[Hindsight] Retain response (custom quiz):", hindsightResponse);
      hindsightSaved = true;
    } catch (err) {
      console.error("[Hindsight] Retain error (custom quiz):", err);
      hindsightSaved = false;
      hindsightError = err instanceof Error ? err.message : "Failed to save to Hindsight.";
    }

    const attempt: CustomQuizAttempt = {
      attemptId,
      topic,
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
      { error: err instanceof Error ? err.message : "Custom quiz submission failed." },
      { status: 500 }
    );
  }
}

