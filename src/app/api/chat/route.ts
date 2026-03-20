import { NextResponse } from "next/server";
import { generateTutorReply } from "@/lib/groqTutor";
import { getHindsightBankId, hindsightRecall } from "@/lib/hindsight";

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
      const recall = await hindsightRecall({
        bankId,
        query: `Quiz mistakes and weak topics relevant to the student's question: ${message}`,
        budget: "mid",
        maxTokens: 900,
      });

      const results = recall?.results ?? [];
      const quizMemories = results
        .map((r) => r.text)
        .filter((t) => /Quiz (summary|wrong answer)/i.test(t))
        .slice(0, 10);

      memoryContext = quizMemories.map((t) => `- ${t}`).join("\n");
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

