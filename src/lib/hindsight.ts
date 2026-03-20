type HindsightMemoryItem = {
  id?: string;
  text: string;
  type?: string;
  context?: string;
  date?: string; // ISO string
  entities?: string;
};

type HindsightRecallResult = {
  results?: Array<{ id?: string; text: string; type?: string; context?: string; mentioned_at?: string }>;
};

function getEnvOrThrow(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing environment variable: ${name}. Add it to your .env.local file.`
    );
  }
  return value;
}

function getHindsightBaseUrl() {
  return getEnvOrThrow("HINDSIGHT_BASE_URL");
}

function getHindsightApiKey() {
  return getEnvOrThrow("HINDSIGHT_API_KEY");
}

export function getHindsightBankId() {
  // Not required by your prompt, but needed to store/retrieve memories inside a bank.
  return process.env.HINDSIGHT_BANK_ID ?? "study-companion";
}

async function hindsightFetchJson<T>(input: RequestInfo, init: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  const text = await res.text();

  if (!res.ok) {
    throw new Error(
      `Hindsight request failed: ${res.status} ${res.statusText}. Body: ${text}`
    );
  }

  return JSON.parse(text) as T;
}

export async function hindsightRetainItems(params: {
  bankId: string;
  items: Array<{ content: string; context?: string; timestamp?: string }>;
  asyncProcess?: boolean;
}) {
  const baseUrl = getHindsightBaseUrl();
  const apiKey = getHindsightApiKey();

  const url = `${baseUrl}/v1/default/banks/${encodeURIComponent(
    params.bankId
  )}/memories`;

  const body = {
    items: params.items.map((i) => ({
      content: i.content,
      context: i.context,
      timestamp: i.timestamp,
    })),
    async: params.asyncProcess ?? false,
  };

  return hindsightFetchJson<{ success: boolean; items_count?: number }>(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

export async function hindsightRecall(params: {
  bankId: string;
  query: string;
  limit?: number; // best-effort mapping to max results via max_tokens/budget
  budget?: "low" | "mid" | "high";
  maxTokens?: number;
}) {
  const baseUrl = getHindsightBaseUrl();
  const apiKey = getHindsightApiKey();

  const url = `${baseUrl}/v1/default/banks/${encodeURIComponent(
    params.bankId
  )}/memories/recall`;

  const body = {
    query: params.query,
    budget: params.budget ?? "mid",
    max_tokens: params.maxTokens ?? 900,
    // Keep trace off for cleaner responses.
    trace: false,
  };

  return hindsightFetchJson<HindsightRecallResult>(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

export async function hindsightListMemories(params: {
  bankId: string;
  q?: string;
  limit?: number;
  offset?: number;
}): Promise<{ items: HindsightMemoryItem[]; total?: number; limit?: number; offset?: number }> {
  const baseUrl = getHindsightBaseUrl();
  const apiKey = getHindsightApiKey();

  const url = new URL(
    `${baseUrl}/v1/default/banks/${encodeURIComponent(params.bankId)}/memories/list`
  );

  url.searchParams.set("limit", String(params.limit ?? 100));
  url.searchParams.set("offset", String(params.offset ?? 0));
  if (params.q) url.searchParams.set("q", params.q);

  return hindsightFetchJson<{ items: HindsightMemoryItem[]; total?: number; limit?: number; offset?: number }>(
    url.toString(),
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    }
  );
}

