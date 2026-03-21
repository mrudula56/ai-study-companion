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
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Chat Tutor</h1>
        <p className="mt-1 text-sm text-gray-300">
          Ask questions and get clear explanations. The tutor will use your quiz history to focus on weak topics.
        </p>
      </div>

      <section className="flex flex-col gap-4 rounded-2xl p-4 glass-card">
        <div
          className="flex-1 overflow-auto rounded-xl border border-white/10 bg-white/5 p-4"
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
                    "max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed transition-all duration-200",
                    m.role === "user"
                      ? "bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white shadow-[0_0_30px_rgba(124,58,237,0.25)]"
                      : "bg-white/5 text-gray-100 ring-1 ring-white/10",
                  ].join(" ")}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {isThinking ? (
              <div className="flex justify-start">
                <div
                  className="ai-typing-indicator rounded-2xl bg-white/5 px-4 py-3 text-sm text-gray-100 ring-1 ring-white/10"
                  aria-live="polite"
                >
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
              className="min-h-[46px] w-full resize-none rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-gray-100 outline-none focus:ring-2 focus:ring-purple-500/30"
              placeholder="Type your question... (e.g., Why is 1/2 + 1/2 = 1?)"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (canSend) onSend();
                }
              }}
            />
            <div className="mt-1 text-xs text-gray-400">
              Press Enter to send. Shift+Enter for a new line.
            </div>
          </div>
          <button
            onClick={onSend}
            disabled={!canSend}
            className={[
              "rounded-xl px-4 py-2 text-sm font-semibold transition-colors duration-200",
              canSend
                ? "bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white shadow-[0_0_30px_rgba(124,58,237,0.25)] hover:shadow-[0_0_55px_rgba(37,99,235,0.35)] hover:from-purple-500 hover:via-indigo-600 hover:to-blue-500"
                : "bg-white/10 text-gray-400 ring-1 ring-white/10",
            ].join(" ")}
          >
            Send
          </button>
        </div>

        {error ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        ) : null}
      </section>
    </main>
  );
}

