function getEnvOrThrow(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

export async function generateTutorReply(params: {
  userMessage: string;
  memoryContext: string;
}) {
  const groqApiKey = getEnvOrThrow("GROQ_API_KEY");

  const systemPrompt = [
    "You are a patient AI study tutor for Math, Science, and English.",
    "Use the user's past quiz mistakes and weak topics (memoryContext) to tailor your explanation.",
    "If memoryContext contains a quiz history summary, you MUST reference it at the start of your response (mention at least one subject score and the weak topics).",
    "Be encouraging and clear. If the user asks for an answer, show the steps and then the final answer.",
    "Keep the response student-friendly, usually 120-250 words.",
    "End with one short question or practice prompt to help them learn.",
  ].join("\n");

  const userPrompt = [
    "Quiz history (scores + weak topics):",
    params.memoryContext.trim() ? params.memoryContext.trim() : "No memory found yet.",
    "",
    "Student message:",
    params.userMessage.trim(),
  ].join("\n");

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${groqApiKey}`,
    },
    body: JSON.stringify({
      model: "qwen/qwen3-32b",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.25,
      max_tokens: 500,
    }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      `Groq request failed: ${res.status} ${res.statusText}. Body: ${JSON.stringify(
        data
      )}`
    );
  }

  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("Groq returned an empty response.");
  }

  return content.trim();
}

