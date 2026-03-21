import { NextResponse } from "next/server";
import { generateTutorReply } from "@/lib/groqTutor";
import { getHindsightBankId, hindsightListMemories } from "@/lib/hindsight";

function parseSubject(
  text: string
): "Math" | "Science" | "English" | "Custom" | null {
  const m = text.match(/Subject:\s*(Math|Science|English|Custom)\b/i);
  if (!m) return null;
  return m[1] as "Math" | "Science" | "English" | "Custom";
}

function extractQuizTopic(text: string): string | null {
  const m = text.match(/Quiz topic:\s*([^;]+?)(?:;|$)/i);
  if (!m) return null;
  return m[1].trim();
}

function extractDifficulty(text: string): string | null {
  const m = text.match(/Difficulty:\s*(Easy|Medium|Hard)\b/i);
  if (!m) return null;
  return m[1].trim();
}

function extractWrongTopicsFromSummary(text: string): string[] {
  // Our stored format is: "Wrong topics: <list>; Attempt: ..."
  const after = text.match(/Wrong topics:\s*(.*?)(?=;\s*Attempt:|$)/i)?.[1];
  if (!after) return [];
  return after
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .filter((t) => t.toLowerCase() !== "none");
}

function extractTopicFromWrongAnswer(text: string): string | null {
  // Stored format includes: "Topic: <topic>; Question:"
  const m = text.match(/Topic:\s*(.*?)(?=;\s*Question:|$)/i);
  if (!m) return null;
  return m[1].trim();
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as { message?: unknown };
    const message = typeof body?.message === "string" ? body.message : "";

    if (!message.trim()) {
      return NextResponse.json({ error: "Message is required." }, { status: 400 });
    }

    const bankId = getHindsightBankId();

    let memoryContext = "";
    try {
      // Pull all quiz-related memories so the tutor can always reference
      // both standard and custom topic quiz history.
      const list = await hindsightListMemories({
        bankId,
        q: "Quiz",
        limit: 2000,
        offset: 0,
      });

      const results = list?.items ?? [];

      type SubjectSummary = {
        percent: number | null;
        score: number | null;
        total: number | null;
        weakTopics: Set<string>;
        at?: string;
        quizTopic?: string;
        difficulty?: string;
      };

      const subjectToSummary = new Map<
        "Math" | "Science" | "English" | "Custom",
        SubjectSummary
      >();
      const subjectToWeakFromWrong = new Map<
        "Math" | "Science" | "English" | "Custom",
        Set<string>
      >();

      for (const r of results) {
        const text = typeof r?.text === "string" ? r.text : "";
        if (!text) continue;

        const subject = parseSubject(text);
        if (!subject) continue;

        // Summary memories should include: Score: x/y, Percent: n%, Wrong topics: ...
        const isSummaryLike =
          /Quiz summary/i.test(text) ||
          (/Percent:\s*\d+\s*%/i.test(text) && /Wrong topics:/i.test(text));

        if (isSummaryLike) {
          const isFirstSummaryForSubject = !subjectToSummary.has(subject);

          const percentMatch = text.match(/Percent:\s*(\d+)\s*%/i);
          const scoreMatch = text.match(/Score:\s*(\d+)\s*\/\s*(\d+)/i);
          const atMatch = text.match(/At:\s*([^;]+?)(?:;|$)/i);

          const weakTopics = extractWrongTopicsFromSummary(text);
          const quizTopic = extractQuizTopic(text);
          const difficulty = extractDifficulty(text);

          const current =
            subjectToSummary.get(subject) ?? ({
              percent: null,
              score: null,
              total: null,
              weakTopics: new Set<string>(),
            } satisfies SubjectSummary);

          // Capture score metadata only from the most recent quiz summary.
          if (isFirstSummaryForSubject) {
            current.percent = percentMatch ? Number(percentMatch[1]) : current.percent;
            if (scoreMatch) {
              current.score = Number(scoreMatch[1]);
              current.total = Number(scoreMatch[2]);
            }
            if (atMatch?.[1]) current.at = atMatch[1].trim();
            if (quizTopic) current.quizTopic = quizTopic;
            if (difficulty) current.difficulty = difficulty;
          }

          if (weakTopics.length) {
            weakTopics.forEach((t) => current.weakTopics.add(t));
          }

          subjectToSummary.set(subject, current);
        }

        // Wrong-answer memories include: Topic: ...; and Subject: ...
        const isWrongLike =
          /Quiz wrong answer/i.test(text);
        if (isWrongLike) {
          const topic = extractTopicFromWrongAnswer(text);
          if (topic) {
            const set = subjectToWeakFromWrong.get(subject) ?? new Set<string>();
            set.add(topic);
            subjectToWeakFromWrong.set(subject, set);
          }
        }
      }

      const subjectOrder: Array<"Math" | "Science" | "English" | "Custom"> = [
        "Math",
        "Science",
        "English",
        "Custom",
      ];

      const lines: string[] = [];
      for (const s of subjectOrder) {
        const summary = subjectToSummary.get(s);
        if (!summary && !subjectToWeakFromWrong.get(s)) continue;

        const weakFromWrong = subjectToWeakFromWrong.get(s) ?? new Set<string>();
        const weak = new Set<string>([...(summary?.weakTopics ?? [])]);
        weakFromWrong.forEach((t) => weak.add(t));

        const percentText =
          typeof summary?.percent === "number" ? `${summary.percent}%` : "unknown";
        const scoreText =
          typeof summary?.score === "number" && typeof summary?.total === "number"
            ? `${summary.score}/${summary.total}`
            : "score unknown";
        const weakText = weak.size ? Array.from(weak).slice(0, 6).join(", ") : "";

        const atText = summary?.at ? ` (last: ${summary.at})` : "";
        if (s === "Custom") {
          const topicLabel = summary?.quizTopic ? `topic "${summary.quizTopic}"` : "your custom topic";
          const diffLabel = summary?.difficulty ? `${summary.difficulty} ` : "";
          if (weakText) {
            lines.push(
              `Custom (${diffLabel}${topicLabel}): ${percentText} (${scoreText}), weak in ${weakText}${atText}`
            );
          } else {
            lines.push(`Custom (${diffLabel}${topicLabel}): ${percentText} (${scoreText})${atText}`);
          }
        } else if (weakText) {
          lines.push(`${s}: ${percentText} (${scoreText}), weak in ${weakText}.${atText}`);
        } else {
          lines.push(`${s}: ${percentText} (${scoreText}).${atText}`);
        }
      }

      if (lines.length > 0) {
        memoryContext = `Quiz history summary:\n${lines.map((l) => `- ${l}`).join("\n")}`;
      }
    } catch {
      // If Hindsight is not configured or fails, we still answer the chat.
      memoryContext = "";
    }

    const reply = await generateTutorReply({
      userMessage: message,
      memoryContext: memoryContext || "No quiz memories found yet.",
    });

    return NextResponse.json({ reply, memoryUsed: !!memoryContext.trim() });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate tutor reply." },
      { status: 500 }
    );
  }
}

