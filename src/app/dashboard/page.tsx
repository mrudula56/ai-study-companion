"use client";

import { useEffect, useMemo, useState } from "react";
import type { QuizAttempt, WeakTopic } from "@/lib/quizTypes";
import { loadLocalQuizHistory } from "@/lib/storage";
import type { Subject } from "@/lib/quizBank";
import { SUBJECTS } from "@/lib/quizBank";

export default function DashboardPage() {
  const [attempts, setAttempts] = useState<QuizAttempt[]>(() => loadLocalQuizHistory());
  const [weakTopics, setWeakTopics] = useState<WeakTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadFromServer() {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch("/api/dashboard");
        const data = await res.json().catch(() => null);

        if (!res.ok) {
          throw new Error(data?.error ?? "Failed to load dashboard from Hindsight.");
        }

        if (!cancelled) {
          const serverAttempts = Array.isArray(data?.attempts) ? (data.attempts as QuizAttempt[]) : [];
          const serverWeakTopics = Array.isArray(data?.weakTopics) ? (data.weakTopics as WeakTopic[]) : [];

          // If we have any server data, prefer it (it should include quiz history from Hindsight).
          if (serverAttempts.length > 0 || serverWeakTopics.length > 0) {
            setAttempts(serverAttempts);
            setWeakTopics(serverWeakTopics);
          } else {
            setWeakTopics([]);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Dashboard load failed.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadFromServer();

    return () => {
      cancelled = true;
    };
  }, []);

  const latestBySubject = useMemo(() => {
    const latest: Partial<Record<Subject, QuizAttempt>> = {};
    for (const s of SUBJECTS) {
      const list = attempts
        .filter((a) => a.subject === s)
        .sort((a, b) => b.at.localeCompare(a.at));
      if (list[0]) latest[s] = list[0];
    }
    return latest;
  }, [attempts]);

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Track your past quiz scores and review your weak topics.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {SUBJECTS.map((s) => {
          const latest = latestBySubject[s] ?? null;
          return (
            <div
              key={s}
              className="rounded-2xl border border-black/10 bg-white/70 p-4 shadow-sm"
            >
              <div className="text-sm font-semibold">{s}</div>
              {latest ? (
                <>
                  <div className="mt-2 text-3xl font-bold">{latest.percent}%</div>
                  <div className="mt-1 text-sm text-zinc-600">
                    {latest.score}/{latest.total} correct
                  </div>
                  <div className="mt-3 text-xs text-zinc-500">
                    Latest: {new Date(latest.at).toLocaleDateString()}
                  </div>
                </>
              ) : (
                <div className="mt-2 text-sm text-zinc-500">
                  No attempts yet. Take a quiz!
                </div>
              )}
            </div>
          );
        })}
      </section>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="rounded-2xl border border-black/10 bg-white/70 p-4 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">Past quiz attempts</div>
              <div className="mt-1 text-xs text-zinc-500">
                {attempts.length ? `${attempts.length} attempt(s) saved` : "Take your first quiz to see history here."}
              </div>
            </div>
            {loading ? <div className="text-xs text-zinc-500">Loading...</div> : null}
          </div>

          {error ? (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <div className="mt-4 space-y-3">
            {attempts.length ? (
              attempts.slice(0, 20).map((a) => (
                <div key={a.at + a.attemptId} className="flex items-center justify-between gap-3 rounded-xl border border-black/10 bg-white p-3">
                  <div>
                    <div className="text-sm font-semibold">{a.subject}</div>
                    <div className="text-xs text-zinc-500">
                      {new Date(a.at).toLocaleString()}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold">{a.percent}%</div>
                    <div className="text-xs text-zinc-600">
                      {a.score}/{a.total} correct
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="mt-4 rounded-xl border border-black/10 bg-white p-4 text-sm text-zinc-600">
                No quiz history yet.
              </div>
            )}
          </div>
        </section>

        <aside className="rounded-2xl border border-black/10 bg-white/70 p-4 shadow-sm">
          <div className="text-sm font-semibold">Weak topics</div>
          <div className="mt-1 text-xs text-zinc-500">From your wrong answers.</div>

          <div className="mt-4 space-y-3">
            {weakTopics.length ? (
              weakTopics.slice(0, 12).map((w) => (
                <div key={w.topic} className="rounded-xl border border-black/10 bg-white p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-semibold">{w.topic}</div>
                    <div className="text-xs text-zinc-500">{w.count} time(s)</div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {w.subjects.map((s) => (
                      <span key={s} className="rounded-full bg-black/90 px-2 py-1 text-[11px] font-semibold text-white">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-black/10 bg-white p-4 text-sm text-zinc-600">
                Complete a quiz to see weak topics here.
              </div>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}

