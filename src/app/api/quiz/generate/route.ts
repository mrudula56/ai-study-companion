import { NextResponse } from "next/server";
import { generateCustomQuiz } from "@/lib/groqCustomQuizGenerator";
import type { CustomQuizDifficulty } from "@/lib/customQuizTypes";

const DIFFICULTIES: CustomQuizDifficulty[] = ["Easy", "Medium", "Hard"];
const QUESTION_COUNTS = new Set([5, 10, 15]);

function isDifficulty(value: unknown): value is CustomQuizDifficulty {
  return typeof value === "string" && DIFFICULTIES.includes(value as CustomQuizDifficulty);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      topic?: unknown;
      difficulty?: unknown;
      count?: unknown;
    };

    const topic = typeof body?.topic === "string" ? body.topic.trim() : "";
    const difficulty = body?.difficulty;
    const count = body?.count;

    if (!topic) {
      return NextResponse.json({ error: "Custom topic is required." }, { status: 400 });
    }
    if (!isDifficulty(difficulty)) {
      return NextResponse.json({ error: "Invalid difficulty." }, { status: 400 });
    }
    if (typeof count !== "number" || !QUESTION_COUNTS.has(count)) {
      return NextResponse.json({ error: "Count must be 5, 10, or 15." }, { status: 400 });
    }

    const generated = await generateCustomQuiz({
      topic,
      difficulty,
      count: count as 5 | 10 | 15,
    });

    return NextResponse.json({ questions: generated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate quiz." },
      { status: 500 }
    );
  }
}

