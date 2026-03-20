"use client";

import { useEffect, useMemo, useState } from "react";
import { QUIZ_BANK, SUBJECTS, type Subject } from "@/lib/quizBank";
import type { QuizQuestion } from "@/lib/quizBank";
import type { QuizAttempt } from "@/lib/quizTypes";
import { saveQuizAttemptToLocalHistory } from "@/lib/storage";

type SubmitResponse = {
  attempt?: QuizAttempt;
  hindsightSaved?: boolean;
  hindsightError?: string;
  error?: string;
};

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `a_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export default function QuizPage() {
  const [subject, setSubject] = useState<Subject>("Math");
  const questions = useMemo(() => QUIZ_BANK[subject], [subject]);

  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizAttempt | null>(null);
  const [reviewMode, setReviewMode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const next: Record<string, number | null> = {};
    for (const q of questions) next[q.id] = null;
    setAnswers(next);
    setResult(null);
    setReviewMode(false);
    setError(null);
  }, [subject, questions]);

  const answeredCount = useMemo(
    () => Object.values(answers).filter((v) => typeof v === "number").length,
    [answers]
  );

  const canSubmit = answeredCount > 0 && !submitting;

  function onSelect(questionId: string, choiceIndex: number) {
    setAnswers((prev) => ({ ...prev, [questionId]: choiceIndex }));
  }

  async function submitQuiz() {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, answers }),
      });

      const data = (await res.json().catch(() => null)) as SubmitResponse;
      if (!res.ok) {
        throw new Error(data?.error ?? "Quiz submission failed.");
      }

      if (data?.attempt) {
        setResult(data.attempt);
        setReviewMode(true);
        saveQuizAttemptToLocalHistory(data.attempt);
      } else {
        throw new Error("Server did not return a quiz attempt.");
      }

      if (data?.hindsightSaved === false && data?.hindsightError) {
        setError(
          `Quiz saved locally, but saving to Hindsight failed: ${data.hindsightError}`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Quizzes</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Take a quick quiz. When you finish, we save your score and wrong answers to Hindsight so the tutor can remember your weak topics.
          </p>
        </div>
        <div className="text-right text-xs text-zinc-500">
          {result ? (
            <>
              Last attempt: <span className="font-semibold">{result.subject}</span> •{" "}
              <span className="font-semibold">{result.percent}%</span>
            </>
          ) : (
            <>Answer the questions and submit.</>
          )}
        </div>
      </div>

      <section className="rounded-2xl border border-black/10 bg-white/70 p-4 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {SUBJECTS.map((s) => (
            <button
              key={s}
              onClick={() => setSubject(s)}
              className={[
                "rounded-full px-4 py-2 text-sm font-semibold transition-colors",
                subject === s ? "bg-black text-white" : "bg-white text-zinc-700 hover:bg-black/5",
              ].join(" ")}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3">
          {questions.map((q: QuizQuestion, idx) => (
            <div key={q.id} className="rounded-xl border border-black/10 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-zinc-500">
                    Question {idx + 1} • {q.topic}
                  </div>
                  <div className="mt-1 text-sm font-semibold text-zinc-900">
                    {q.prompt}
                  </div>
                </div>
                {reviewMode ? (
                  <div className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-700">
                    {typeof answers[q.id] === "number" && answers[q.id] === q.correctIndex
                      ? "Correct"
                      : "Review"}
                  </div>
                ) : null}
              </div>

              <div className="mt-3 space-y-2">
                {q.choices.map((choice, choiceIndex) => {
                  const selected = answers[q.id] === choiceIndex;
                  const isCorrect = reviewMode && choiceIndex === q.correctIndex;
                  const isWrongSelected =
                    reviewMode && selected && choiceIndex !== q.correctIndex;

                  return (
                    <label
                      key={choice}
                      className={[
                        "flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 text-sm transition-colors",
                        selected ? "border-black/20 bg-black/5" : "border-black/10 bg-white",
                        isCorrect ? "border-green-400 bg-green-50" : "",
                        isWrongSelected ? "border-red-400 bg-red-50" : "",
                      ].join(" ")}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        checked={selected}
                        onChange={() => onSelect(q.id, choiceIndex)}
                        disabled={reviewMode || submitting}
                        className="mt-1"
                      />
                      <div className="leading-relaxed">
                        <div className="font-semibold">{choice}</div>
                        {reviewMode && choiceIndex === q.correctIndex ? (
                          <div className="mt-1 text-xs text-green-700">
                            Correct answer
                          </div>
                        ) : null}
                        {reviewMode && isWrongSelected ? (
                          <div className="mt-1 text-xs text-red-700">
                            Your selection
                          </div>
                        ) : null}
                      </div>
                    </label>
                  );
                })}
              </div>

              {reviewMode ? (
                <div className="mt-3 rounded-lg bg-zinc-50 p-3 text-sm text-zinc-700">
                  <div className="font-semibold">Explanation</div>
                  <div className="mt-1">{q.explanation}</div>
                </div>
              ) : null}
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-zinc-600">
            Answered: <span className="font-semibold">{answeredCount}</span> /{" "}
            {questions.length}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setReviewMode(false);
                setResult(null);
                setError(null);
                const next: Record<string, number | null> = {};
                for (const q of questions) next[q.id] = null;
                setAnswers(next);
              }}
              disabled={submitting}
              className="rounded-xl border border-black/10 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-black/5 disabled:opacity-50"
            >
              Reset
            </button>
            <button
              onClick={submitQuiz}
              disabled={!canSubmit}
              className={[
                "rounded-xl px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50",
                canSubmit ? "bg-black text-white hover:bg-black/90" : "bg-zinc-200 text-zinc-500",
              ].join(" ")}
            >
              {submitting ? "Submitting..." : "Submit quiz"}
            </button>
          </div>
        </div>

        {error ? (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}
      </section>

      {result ? (
        <section className="mt-6 rounded-2xl border border-black/10 bg-white/70 p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm text-zinc-600">Your score</div>
              <div className="mt-1 text-3xl font-bold">{result.percent}%</div>
              <div className="mt-1 text-sm text-zinc-600">
                {result.score} / {result.total} correct
              </div>
            </div>

            <div className="min-w-[280px]">
              <div className="text-sm font-semibold">Weak topics (from wrong answers)</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {result.weakTopics.length ? (
                  result.weakTopics.map((t) => (
                    <span key={t} className="rounded-full bg-black/90 px-3 py-1 text-xs font-semibold text-white">
                      {t}
                    </span>
                  ))
                ) : (
                  <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-800">
                    Great job! No weak topics detected.
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 text-sm text-zinc-600">
            Next, go to{" "}
            <span className="font-semibold">Chat Tutor</span> and ask: "
            Help me practice {result.weakTopics[0] ?? "my weak topics"}."
          </div>
        </section>
      ) : null}
    </main>
  );
}

