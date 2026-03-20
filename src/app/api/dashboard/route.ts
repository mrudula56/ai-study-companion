import { NextResponse } from "next/server";
import { SUBJECTS, type Subject } from "@/lib/quizBank";
import { getHindsightBankId, hindsightListMemories } from "@/lib/hindsight";
import type { QuizAttempt, WeakTopic } from "@/lib/quizTypes";

function parseSubject(text: string): Subject | null {
  const m = text.match(/Subject:\s*(Math|Science|English)\b/i);
  if (!m) return null;
  return m[1] as Subject;
}

function extractBetween(text: string, start: string) {
  // Example: start="Wrong topics:" and we expect "Wrong topics: A, B; ..."
  const idx = text.toLowerCase().indexOf(start.toLowerCase());
  if (idx === -1) return null;
  const after = text.slice(idx + start.length).trimStart();
  const endIdx = after.indexOf(";");
  return (endIdx === -1 ? after : after.slice(0, endIdx)).trim();
}

export async function GET() {
  try {
    const bankId = getHindsightBankId();
    const memories = await hindsightListMemories({
      bankId,
      q: "Quiz",
      limit: 300,
      offset: 0,
    });

    const attemptMap = new Map<string, QuizAttempt>();

    const weakTopicMap = new Map<string, { count: number; subjects: Set<Subject> }>();

    for (const item of memories.items ?? []) {
      const text = item.text ?? "";
      if (!text) continue;

      const isSummary = /Quiz summary/i.test(text);
      const isWrong = /Quiz wrong answer/i.test(text);

      if (isSummary) {
        const subject = parseSubject(text);
        if (!subject) continue;

        const scoreMatch = text.match(/Score:\s*(\d+)\s*\/\s*(\d+)/i);
        const percentMatch = text.match(/Percent:\s*(\d+)\s*%/i);
        const attemptIdMatch = text.match(/Attempt:\s*([^;]+?)(?:;|$)/i);
        const atMatch = text.match(/At:\s*([^;]+?)(?:;|$)/i);

        const score = scoreMatch ? Number(scoreMatch[1]) : 0;
        const total = scoreMatch ? Number(scoreMatch[2]) : 0;
        const percent = percentMatch ? Number(percentMatch[1]) : 0;
        const attemptId = attemptIdMatch ? attemptIdMatch[1].trim() : `unknown_${Date.now()}`;
        const at = atMatch
          ? atMatch[1].trim()
          : item.date
          ? String(item.date)
          : new Date().toISOString();

        const weakTopicsRaw = extractBetween(text, "Wrong topics:");
        const weakTopics = weakTopicsRaw
          ? weakTopicsRaw
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
              .filter((t) => t.toLowerCase() !== "none")
          : [];

        const attempt: QuizAttempt = {
          attemptId,
          subject,
          score,
          total,
          percent,
          at,
          weakTopics,
          wrongCount: 0,
        };

        attemptMap.set(attemptId, attempt);
      }

      if (isWrong) {
        const subject = parseSubject(text);
        if (!subject) continue;

        const topic = extractBetween(text, "Topic:");
        if (!topic) continue;

        const attemptIdMatch = text.match(/Attempt:\s*([^;]+?)(?:;|$)/i);
        const attemptId = attemptIdMatch ? attemptIdMatch[1].trim() : null;

        const current = weakTopicMap.get(topic) ?? { count: 0, subjects: new Set<Subject>() };
        current.count += 1;
        current.subjects.add(subject);
        weakTopicMap.set(topic, current);

        if (attemptId && attemptMap.has(attemptId)) {
          const existing = attemptMap.get(attemptId)!;
          attemptMap.set(attemptId, { ...existing, wrongCount: existing.wrongCount + 1 });
        }
      }
    }

    const attempts = Array.from(attemptMap.values()).sort((a, b) =>
      b.at.localeCompare(a.at)
    );

    const weakTopics: WeakTopic[] = Array.from(weakTopicMap.entries())
      .map(([topic, info]) => ({
        topic,
        count: info.count,
        subjects: Array.from(info.subjects).sort((a, b) => {
          const ia = SUBJECTS.indexOf(a);
          const ib = SUBJECTS.indexOf(b);
          return ia - ib;
        }),
      }))
      .sort((a, b) => b.count - a.count);

    return NextResponse.json({ attempts, weakTopics });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load dashboard." },
      { status: 500 }
    );
  }
}

