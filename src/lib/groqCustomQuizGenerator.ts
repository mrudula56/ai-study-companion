import type { CustomQuizDifficulty, CustomQuizQuestion } from "./customQuizTypes";

function getEnvOrThrow(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

function extractJsonArray(text: string): string | null {
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end === -1 || end <= start) return null;
  return text.slice(start, end + 1);
}

function cleanGroqText(raw: string): string {
  // Remove markdown code fences if Groq wraps JSON in ```json ... ```
  const withoutFences = raw.replace(/```(?:json)?/gi, "").replace(/```/g, "");
  return withoutFences.trim();
}

function cleanPotentialTrailingCommas(jsonLike: string): string {
  // Helps with cases like: [{... ,}] or [{... ,},] (best-effort).
  return jsonLike.replace(/,\s*([}\]])/g, "$1");
}

function normalizeChoices(choices: unknown): string[] | null {
  if (!Array.isArray(choices)) return null;
  if (choices.length !== 4) return null;
  const arr = choices.map((c) => (typeof c === "string" ? c.trim() : "")).filter(Boolean);
  return arr.length === 4 ? arr : null;
}

function parseQuizQuestionsFromGroq(params: {
  raw: string;
  topic: string;
  count: 5 | 10 | 15;
}): CustomQuizQuestion[] {
  const cleaned = cleanGroqText(params.raw);
  const jsonArray = extractJsonArray(cleaned);
  if (!jsonArray) {
    throw new Error("Could not find a JSON array in Groq response.");
  }

  const jsonArrayFixed = cleanPotentialTrailingCommas(jsonArray);

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonArrayFixed) as unknown;
  } catch (err) {
    throw new Error(
      err instanceof Error
        ? `Failed to parse quiz JSON: ${err.message}`
        : "Failed to parse quiz JSON."
    );
  }

  if (!Array.isArray(parsed)) {
    throw new Error("Groq JSON response was not an array.");
  }

  const questions: CustomQuizQuestion[] = [];
  for (const item of parsed) {
    if (typeof item !== "object" || item === null) continue;

    const obj = item as Record<string, unknown>;
    const id = typeof obj.id === "string" ? obj.id : undefined;
    const prompt = typeof obj.prompt === "string" ? obj.prompt : undefined;
    const choices = obj.choices;
    const correctIndex =
      typeof obj.correctIndex === "number" ? obj.correctIndex : undefined;

    if (!id || !prompt) continue;
    const normalized = normalizeChoices(choices);
    if (!normalized) continue;

    const ci =
      typeof correctIndex === "number" && correctIndex >= 0 && correctIndex <= 3
        ? correctIndex
        : null;
    if (ci === null) continue;

    questions.push({
      id,
      topic: params.topic,
      prompt,
      choices: normalized as [string, string, string, string],
      correctIndex: ci as 0 | 1 | 2 | 3,
    });
  }

  if (questions.length !== params.count) {
    throw new Error(
      `Generated quiz was not parseable/complete. Expected ${params.count} questions but got ${questions.length}.`
    );
  }

  return questions;
}

export async function generateCustomQuiz(params: {
  topic: string;
  difficulty: CustomQuizDifficulty;
  count: 5 | 10 | 15;
}) {
  const groqApiKey = getEnvOrThrow("GROQ_API_KEY");

  const baseSystem = [
    "You are a quiz generator.",
    "Strictly follow the required schema so the application can parse it.",
  ].join("\n");

  const user = `Generate ${params.count} ${params.difficulty} level multiple choice questions about "${params.topic}". Each question should have 4 options (A,B,C,D) and one correct answer.

Return a JSON array. Each array item MUST be an object with these keys:
- id: string
- prompt: string
- choices: array of 4 strings in order [A,B,C,D]
- correctIndex: number 0..3

The JSON array should contain exactly ${params.count} questions.`;

  const strictUser =
    `Return ONLY a valid JSON array, no markdown, no extra text.\n\n` + user;

  async function callGroqAndParse(userPrompt: string) {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${groqApiKey}`,
      },
      body: JSON.stringify({
        model: "qwen/qwen3-32b",
        messages: [
          { role: "system", content: baseSystem },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.2,
        max_tokens: 1200,
      }),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(
        `Groq quiz generation failed: ${res.status} ${res.statusText}. Body: ${JSON.stringify(
          data
        )}`
      );
    }

    const raw = data?.choices?.[0]?.message?.content;
    if (typeof raw !== "string" || !raw.trim()) {
      throw new Error("Groq returned an empty quiz response.");
    }

    return parseQuizQuestionsFromGroq({
      raw,
      topic: params.topic,
      count: params.count,
    });
  }

  // First attempt (normal prompt).
  try {
    return await callGroqAndParse(user);
  } catch {
    // Retry once with strict JSON-only prompt.
    return callGroqAndParse(strictUser);
  }
}

