"use client";

import { useEffect, useMemo, useState } from "react";
import type { QuizAttempt, WeakTopic } from "@/lib/quizTypes";
import { loadLocalCustomQuizHistory, loadLocalQuizHistory } from "@/lib/storage";
import type { Subject } from "@/lib/quizBank";
import { SUBJECTS } from "@/lib/quizBank";
import SubjectIcon from "@/components/SubjectIcon";

type CustomDashboardAttempt = {
  attemptId: string;
  topic: string;
  difficulty: "Easy" | "Medium" | "Hard";
  score: number;
  total: number;
  percent: number;
  at: string;
  weakTopics: string[];
  wrongCount: number;
};

type CustomWeakTopic = {
  topic: string;
  count: number;
  difficulties: Array<"Easy" | "Medium" | "Hard">;
};

export default function DashboardPage() {
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [weakTopics, setWeakTopics] = useState<WeakTopic[]>([]);
  const [customAttempts, setCustomAttempts] = useState<CustomDashboardAttempt[]>([]);
  const [customWeakTopics, setCustomWeakTopics] = useState<CustomWeakTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    function computeCustomWeakTopics(localCustom: CustomDashboardAttempt[]): CustomWeakTopic[] {
      const map = new Map<string, { count: number; difficulties: Set<CustomDashboardAttempt["difficulty"]> }>();
      for (const a of localCustom) {
        for (const topic of a.weakTopics ?? []) {
          const current = map.get(topic) ?? { count: 0, difficulties: new Set() };
          current.count += 1;
          current.difficulties.add(a.difficulty);
          map.set(topic, current);
        }
      }
      const order: Array<CustomDashboardAttempt["difficulty"]> = ["Easy", "Medium", "Hard"];
      return Array.from(map.entries())
        .map(([topic, info]) => ({
          topic,
          count: info.count,
          difficulties: Array.from(info.difficulties).sort(
            (a, b) => order.indexOf(a) - order.indexOf(b)
          ),
        }))
        .sort((a, b) => b.count - a.count);
    }

    async function loadFromServer() {
      setLoading(true);
      setError(null);

      // Client-only bootstrap data to avoid hydration mismatch.
      const localAttempts = loadLocalQuizHistory();
      const localCustomAttempts = loadLocalCustomQuizHistory();
      if (!cancelled) {
        setAttempts(localAttempts);
        setCustomAttempts(localCustomAttempts as CustomDashboardAttempt[]);
        setCustomWeakTopics(
          computeCustomWeakTopics(localCustomAttempts as CustomDashboardAttempt[])
        );
      }

      try {
        const res = await fetch("/api/dashboard");
        const data = await res.json().catch(() => null);

        if (!res.ok) {
          throw new Error(data?.error ?? "Failed to load dashboard from Hindsight.");
        }

        if (!cancelled) {
          const serverAttempts = Array.isArray(data?.attempts) ? (data.attempts as QuizAttempt[]) : [];
          const serverWeakTopics = Array.isArray(data?.weakTopics) ? (data.weakTopics as WeakTopic[]) : [];
          const serverCustomAttempts = Array.isArray(data?.customAttempts)
            ? (data.customAttempts as CustomDashboardAttempt[])
            : [];
          const serverCustomWeakTopics = Array.isArray(data?.customWeakTopics)
            ? (data.customWeakTopics as CustomWeakTopic[])
            : [];

          // Prefer server data when available, but keep local custom quizzes
          // even if Hindsight hasn't returned custom results yet.
          const hasServerStandard =
            serverAttempts.length > 0 || serverWeakTopics.length > 0;
          const hasServerCustom =
            serverCustomAttempts.length > 0 ||
            serverCustomWeakTopics.length > 0;

          setAttempts(hasServerStandard ? serverAttempts : localAttempts);
          setWeakTopics(hasServerStandard ? serverWeakTopics : []);

          setCustomAttempts(
            hasServerCustom
              ? serverCustomAttempts
              : (localCustomAttempts as CustomDashboardAttempt[])
          );
          setCustomWeakTopics(
            hasServerCustom
              ? serverCustomWeakTopics
              : computeCustomWeakTopics(localCustomAttempts as CustomDashboardAttempt[])
          );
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

  function subjectBorderGradient(s: Subject) {
    switch (s) {
      case "Math":
        return "from-indigo-600 to-cyan-400";
      case "Science":
        return "from-cyan-500 to-blue-600";
      case "English":
        return "from-purple-600 to-indigo-600";
      default:
        return "from-purple-600 to-blue-600";
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-300">
          Track your past quiz scores and review your weak topics.
        </p>
      </div>

      {loading ? (
        <div className="mb-4 flex items-center justify-center rounded-2xl glass-card p-6">
          <div className="flex items-center gap-3 text-sm text-gray-300">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-cyan-300/30 border-t-cyan-300" />
            Loading dashboard...
          </div>
        </div>
      ) : null}

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {SUBJECTS.map((s) => {
          const latest = latestBySubject[s] ?? null;
          return (
            <div
              key={s}
              className={`p-[1px] rounded-2xl bg-gradient-to-r ${subjectBorderGradient(s)}`}
            >
              <div
                className={[
                  "rounded-2xl glass-card p-4 shadow-sm transition-all duration-200",
                ].join(" ")}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <SubjectIcon subject={s} />
                    <div className="text-sm font-semibold text-white">{s}</div>
                  </div>
                  <div className="h-2 w-10 rounded-full bg-white/10 ring-1 ring-white/10">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${subjectBorderGradient(s)}`}
                    />
                  </div>
                </div>

                {latest ? (
                  <>
                    <div className="mt-2 text-3xl font-bold text-white">{latest.percent}%</div>
                    <div className="mt-1 text-sm text-gray-300">
                      {latest.score}/{latest.total} correct
                    </div>
                    <div className="mt-3 text-xs text-gray-400">
                      Latest: {new Date(latest.at).toLocaleDateString()}
                    </div>
                  </>
                ) : (
                  <div className="mt-2 text-sm text-gray-400">
                    No attempts yet. Take a quiz!
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </section>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="rounded-2xl glass-card p-4 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-white">Past quiz attempts</div>
              <div className="mt-1 text-xs text-gray-400">
                {attempts.length ? `${attempts.length} attempt(s) saved` : "Take your first quiz to see history here."}
              </div>
            </div>
            {loading ? <div className="text-xs text-gray-400">Loading...</div> : null}
          </div>

          {error ? (
            <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          ) : null}

          <div className="mt-4 space-y-3">
            {attempts.length ? (
              <>
                {attempts.slice(0, 10).map((a) => (
                  <div
                    key={a.at + a.attemptId}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-3 transition-all duration-200 hover:bg-white/10"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">{a.subject}</div>
                      <div className="text-xs text-gray-400">{new Date(a.at).toLocaleString()}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-semibold text-white">{a.percent}%</div>
                      <div className="text-xs text-gray-300">
                        {a.score}/{a.total} correct
                      </div>
                    </div>
                  </div>
                ))}
              </>
            ) : null}

            {customAttempts.length ? (
              <div className="pt-1">
                <div className="text-xs font-semibold text-gray-400">Custom topic attempts</div>
                <div className="mt-3 space-y-3">
                  {customAttempts.slice(0, 10).map((a) => (
                    <div
                      key={a.at + a.attemptId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 p-3 transition-all duration-200 hover:bg-white/10"
                    >
                      <div>
                        <div className="text-sm font-semibold text-white">{a.topic}</div>
                        <div className="text-xs text-gray-400">
                          {a.difficulty} • {new Date(a.at).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-semibold text-white">{a.percent}%</div>
                        <div className="text-xs text-gray-300">
                          {a.score}/{a.total} correct
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {!attempts.length && !customAttempts.length ? (
              <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-gray-300">
                No quiz history yet. Take a quiz!
              </div>
            ) : null}
          </div>
        </section>

        <aside className="rounded-2xl glass-card p-4 shadow-sm">
          <div className="text-sm font-semibold text-white">Weak topics</div>
          <div className="mt-1 text-xs text-gray-400">From your wrong answers.</div>

          <div className="mt-4 space-y-3">
            {weakTopics.length ? (
              weakTopics.slice(0, 12).map((w) => (
                <div
                  key={w.topic}
                  className="rounded-xl border border-white/10 bg-white/5 p-3 transition-all duration-200 hover:bg-white/10"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-semibold text-white">{w.topic}</div>
                    <div className="text-xs text-gray-400">{w.count} time(s)</div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {w.subjects.map((s) => (
                      <span
                        key={s}
                        className="rounded-full bg-gradient-to-r from-purple-600/20 via-indigo-600/20 to-blue-600/20 px-2 py-1 text-[11px] font-semibold text-white ring-1 ring-white/10"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-gray-300">
                Complete a quiz to see weak topics here.
              </div>
            )}
          </div>

          {customWeakTopics.length ? (
            <div className="mt-6">
              <div className="text-sm font-semibold text-white">Custom weak topics</div>
              <div className="mt-1 text-xs text-gray-400">From your custom-topic quizzes.</div>
              <div className="mt-4 space-y-3">
                {customWeakTopics.slice(0, 10).map((w) => (
                  <div
                    key={w.topic}
                    className="rounded-xl border border-white/10 bg-white/5 p-3 transition-all duration-200 hover:bg-white/10"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-semibold text-white">{w.topic}</div>
                      <div className="text-xs text-gray-400">{w.count} time(s)</div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {w.difficulties.map((d) => (
                        <span
                          key={d}
                          className="rounded-full bg-cyan-500/10 px-2 py-1 text-[11px] font-semibold text-cyan-200 ring-1 ring-cyan-300/20"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </aside>
      </div>
    </main>
  );
}

