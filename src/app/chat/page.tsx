"use client";

import { useMemo, useState } from "react";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  at: number;
};

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `m_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: makeId(),
      role: "assistant",
      content:
        "Hi! I’m your study tutor. Ask me anything about Math, Science, or English. If you’ve taken quizzes before, I’ll use your past quiz mistakes to help you faster.",
      at: Date.now(),
    },
  ]);
  const [draft, setDraft] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSend = useMemo(() => draft.trim().length > 0 && !isThinking, [draft, isThinking]);

  async function onSend() {
    const text = draft.trim();
    if (!text) return;

    setError(null);
    setIsThinking(true);

    const userMessage: ChatMessage = {
      id: makeId(),
      role: "user",
      content: text,
      at: Date.now(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setDraft("");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error ?? "Failed to get response from tutor.");
      }

      const assistantText = typeof data?.reply === "string" ? data.reply : "";
      if (!assistantText.trim()) {
        throw new Error("Tutor returned an empty response.");
      }

      const assistantMessage: ChatMessage = {
        id: makeId(),
        role: "assistant",
        content: assistantText,
        at: Date.now(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsThinking(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Chat Tutor</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Ask questions and get clear explanations. The tutor will use your quiz history to focus on weak topics.
        </p>
      </div>

      <section className="flex flex-col gap-4 rounded-2xl border border-black/10 bg-white/70 p-4 shadow-sm">
        <div
          className="flex-1 overflow-auto rounded-xl border border-black/10 bg-white p-4"
          style={{ minHeight: 360 }}
          aria-label="Chat messages"
        >
          <div className="space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
              >
                <div
                  className={[
                    "max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed",
                    m.role === "user"
                      ? "bg-black text-white"
                      : "bg-zinc-100 text-zinc-900",
                  ].join(" ")}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {isThinking ? (
              <div className="flex justify-start">
                <div className="rounded-2xl bg-zinc-100 px-4 py-3 text-sm text-zinc-700">
                  Thinking...
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex items-end gap-3">
          <div className="flex-1">
            <label className="sr-only" htmlFor="chatInput">
              Message
            </label>
            <textarea
              id="chatInput"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="min-h-[46px] w-full resize-none rounded-xl border border-black/10 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-black/20"
              placeholder="Type your question... (e.g., Why is 1/2 + 1/2 = 1?)"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (canSend) onSend();
                }
              }}
            />
            <div className="mt-1 text-xs text-zinc-500">
              Press Enter to send. Shift+Enter for a new line.
            </div>
          </div>
          <button
            onClick={onSend}
            disabled={!canSend}
            className={[
              "rounded-xl px-4 py-2 text-sm font-semibold transition-colors",
              canSend ? "bg-black text-white hover:bg-black/90" : "bg-zinc-200 text-zinc-500",
            ].join(" ")}
          >
            Send
          </button>
        </div>

        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}
      </section>
    </main>
  );
}

