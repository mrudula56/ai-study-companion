"use client";

import { useEffect, useMemo, useState } from "react";
import { QUIZ_BANK, SUBJECTS, type Subject } from "@/lib/quizBank";
import type { QuizQuestion } from "@/lib/quizBank";
import type { QuizAttempt } from "@/lib/quizTypes";
import {
  saveCustomQuizAttemptToLocalHistory,
  saveQuizAttemptToLocalHistory,
} from "@/lib/storage";
import type {
  CustomQuizAttempt,
  CustomQuizDifficulty,
  CustomQuizQuestion,
} from "@/lib/customQuizTypes";
import SubjectIcon from "@/components/SubjectIcon";

type SubmitResponse = {
  attempt?: QuizAttempt;
  hindsightSaved?: boolean;
  hindsightError?: string;
  error?: string;
};

export default function QuizPage() {
  const [subject, setSubject] = useState<Subject>("Math");
  const questions = useMemo(() => QUIZ_BANK[subject], [subject]);

  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<QuizAttempt | null>(null);
  const [reviewMode, setReviewMode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ---- Custom Topic Quiz state ----
  const CUSTOM_DIFFICULTIES: CustomQuizDifficulty[] = ["Easy", "Medium", "Hard"];
  const QUESTION_COUNTS = [5, 10, 15] as const;

  const [customTopic, setCustomTopic] = useState("");
  const [customDifficulty, setCustomDifficulty] = useState<CustomQuizDifficulty>("Easy");
  const [customCount, setCustomCount] = useState<5 | 10 | 15>(5);

  const [customQuestions, setCustomQuestions] = useState<CustomQuizQuestion[]>([]);
  const [customAnswers, setCustomAnswers] = useState<Record<string, number | null>>({});
  const [isGeneratingCustom, setIsGeneratingCustom] = useState(false);
  const [customSubmitting, setCustomSubmitting] = useState(false);
  const [customReviewMode, setCustomReviewMode] = useState(false);
  const [customResult, setCustomResult] = useState<CustomQuizAttempt | null>(null);
  const [customError, setCustomError] = useState<string | null>(null);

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

  async function generateCustomQuiz() {
    const topic = customTopic.trim();
    if (!topic) {
      setCustomError("Please enter a custom topic.");
      return;
    }

    setCustomError(null);
    setIsGeneratingCustom(true);
    setCustomQuestions([]);
    setCustomAnswers({});
    setCustomReviewMode(false);
    setCustomResult(null);

    try {
      const res = await fetch("/api/quiz/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          difficulty: customDifficulty,
          count: customCount,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error ?? "Failed to generate custom quiz.");
      }

      const qs = Array.isArray(data?.questions) ? (data.questions as CustomQuizQuestion[]) : [];
      if (!qs.length) throw new Error("No questions were generated.");

      setCustomQuestions(qs);
      const next: Record<string, number | null> = {};
      for (const q of qs) next[q.id] = null;
      setCustomAnswers(next);
    } catch (err) {
      setCustomError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsGeneratingCustom(false);
    }
  }

  async function submitCustomQuiz() {
    if (!customQuestions.length || customSubmitting) return;

    const answeredCount = Object.values(customAnswers).filter(
      (v) => typeof v === "number"
    ).length;
    if (answeredCount === 0) return;

    setCustomSubmitting(true);
    setCustomError(null);

    try {
      // Grade client-side so we can send the exact summary to the server
      // (and ensure the Hindsight saving + dashboard rendering works reliably).
      let score = 0;
      const total = customQuestions.length;
      const wrongAnswers: Array<{
        questionPrompt: string;
        yourAnswer: string;
        correctAnswer: string;
      }> = [];

      for (const q of customQuestions) {
        const selectedIndex = customAnswers[q.id];
        if (typeof selectedIndex === "number" && selectedIndex === q.correctIndex) {
          score += 1;
          continue;
        }

        const yourAnswer =
          typeof selectedIndex === "number"
            ? q.choices[selectedIndex] ?? "(Invalid)"
            : "(No answer)";
        const correctAnswer = q.choices[q.correctIndex] ?? "(Missing correct option)";
        wrongAnswers.push({
          questionPrompt: q.prompt,
          yourAnswer,
          correctAnswer,
        });
      }

      const at = new Date().toISOString();

      const res = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: "Custom",
          topic: customTopic.trim(),
          difficulty: customDifficulty,
          score,
          total,
          wrongAnswers,
          at,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        attempt?: CustomQuizAttempt;
        hindsightSaved?: boolean;
        hindsightError?: string;
        error?: string;
      };

      if (!res.ok) {
        throw new Error(data?.error ?? "Custom quiz submission failed.");
      }

      if (!data?.attempt) {
        throw new Error("Server did not return a custom quiz attempt.");
      }

      console.log("Saving custom quiz:", data);

      setCustomResult(data.attempt);
      setCustomReviewMode(true);

      if (data.attempt) {
        saveCustomQuizAttemptToLocalHistory(data.attempt);
      }

      if (data?.hindsightSaved === false && data?.hindsightError) {
        setCustomError(`Quiz graded, but saving to Hindsight failed: ${data.hindsightError}`);
      }
    } catch (err) {
      setCustomError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setCustomSubmitting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">Quizzes</h1>
          <p className="mt-1 text-sm text-gray-300">
            Take a quick quiz. When you finish, we save your score and wrong answers to Hindsight so the tutor can remember your weak topics.
          </p>
        </div>
        <div className="text-right text-xs text-gray-400">
          {result ? (
            <>
              Last attempt:{" "}
              <span className="font-semibold text-white">{result.subject}</span> •{" "}
              <span className="font-semibold text-white">{result.percent}%</span>
            </>
          ) : (
            <>Answer the questions and submit.</>
          )}
        </div>
      </div>

      <div className="space-y-5">
        {/* Custom Topic Quiz */}
        <section className="rounded-2xl glass-card p-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-xl">
              <div className="flex items-center gap-3">
                <SubjectIcon subject="Custom" />
                <div>
                  <h2 className="text-lg font-bold text-white">Custom Topic Quiz</h2>
                  <p className="mt-1 text-sm text-gray-300">
                    Tell us a topic and we’ll generate a level-matched quiz with Groq.
                  </p>
                </div>
              </div>
            </div>

            <div className="text-right text-xs text-gray-400">
              Uses Groq generation + Hindsight memory saving.
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <label className="text-sm font-semibold text-white">Custom topic</label>
              <input
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-gray-100 outline-none focus:ring-2 focus:ring-purple-500/30"
                placeholder="e.g., Photosynthesis, Fractions, Nouns..."
              />
            </div>

            <div className="lg:col-span-3">
              <div className="text-sm font-semibold text-white">Difficulty</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {CUSTOM_DIFFICULTIES.map((d) => (
                  <button
                    key={d}
                    onClick={() => setCustomDifficulty(d)}
                    className={[
                      "rounded-full px-4 py-2 text-sm font-semibold transition-colors ring-1 ring-white/10",
                      customDifficulty === d
                        ? "bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white ring-transparent shadow-[0_0_35px_rgba(124,58,237,0.25)]"
                        : "bg-white/5 text-gray-200 hover:bg-white/10",
                    ].join(" ")}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-3">
              <div className="text-sm font-semibold text-white">Questions</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {QUESTION_COUNTS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCustomCount(c)}
                    className={[
                      "rounded-full px-4 py-2 text-sm font-semibold transition-colors ring-1 ring-white/10",
                      customCount === c
                        ? "bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white ring-transparent shadow-[0_0_35px_rgba(124,58,237,0.25)]"
                        : "bg-white/5 text-gray-200 hover:bg-white/10",
                    ].join(" ")}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-1 flex lg:items-end">
              <button
                onClick={generateCustomQuiz}
                disabled={isGeneratingCustom}
                className={[
                  "w-full rounded-xl px-4 py-2 text-sm font-semibold transition-all duration-200",
                  "bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white shadow-[0_0_30px_rgba(124,58,237,0.25)] hover:shadow-[0_0_55px_rgba(37,99,235,0.35)]",
                  "disabled:opacity-50 disabled:cursor-not-allowed",
                ].join(" ")}
              >
                {isGeneratingCustom ? "Generating..." : "Generate Quiz"}
              </button>
            </div>
          </div>

          {customError ? (
            <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {customError}
            </div>
          ) : null}

          {customQuestions.length ? (
            <div className="mt-5">
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs font-semibold text-gray-300">
                  {customCount} questions about <span className="text-white">{customTopic.trim()}</span>{" "}
                  ({customDifficulty})
                </div>
                <div className="text-xs text-gray-400">
                  Answer and submit to save mistakes.
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3">
                {customQuestions.map((q, idx) => (
                  <div key={q.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold text-gray-400">
                          Question {idx + 1}
                        </div>
                        <div className="mt-1 text-sm font-semibold text-white">
                          {q.prompt}
                        </div>
                      </div>
                      {customReviewMode ? (
                        <div className="rounded-full bg-white/5 px-3 py-1 text-xs font-semibold text-gray-200 ring-1 ring-white/10">
                          {typeof customAnswers[q.id] === "number" &&
                          customAnswers[q.id] === q.correctIndex
                            ? "Correct"
                            : "Review"}
                        </div>
                      ) : null}
                    </div>

                    <div className="mt-3 space-y-2">
                      {q.choices.map((choice, choiceIndex) => {
                        const selected = customAnswers[q.id] === choiceIndex;
                        const isCorrect = customReviewMode && choiceIndex === q.correctIndex;
                        const isWrongSelected =
                          customReviewMode && selected && choiceIndex !== q.correctIndex;

                        return (
                          <label
                            key={choice}
                            className={[
                              "flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 text-sm transition-colors",
                              selected
                                ? "border-purple-500/30 bg-gradient-to-r from-purple-600/10 via-indigo-600/10 to-blue-600/10"
                                : "border-white/10 bg-white/5",
                              isCorrect ? "border-cyan-400/50 bg-cyan-500/10" : "",
                              isWrongSelected ? "border-red-400/40 bg-red-500/10" : "",
                            ].join(" ")}
                          >
                            <input
                              type="radio"
                              name={q.id}
                              checked={selected}
                              onChange={() =>
                                setCustomAnswers((prev) => ({ ...prev, [q.id]: choiceIndex }))
                              }
                              disabled={customReviewMode || customSubmitting}
                              className="mt-1 accent-cyan-400"
                            />
                            <div className="leading-relaxed">
                              <div className="font-semibold text-gray-100">{choice}</div>
                              {customReviewMode && choiceIndex === q.correctIndex ? (
                                <div className="mt-1 text-xs text-cyan-200">Correct answer</div>
                              ) : null}
                              {customReviewMode && isWrongSelected ? (
                                <div className="mt-1 text-xs text-red-200">Your selection</div>
                              ) : null}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm text-gray-300">
                  Answered:{" "}
                  <span className="font-semibold text-white">
                    {Object.values(customAnswers).filter((v) => typeof v === "number").length}
                  </span>{" "}
                  / {customQuestions.length}
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      setCustomReviewMode(false);
                      setCustomResult(null);
                      setCustomError(null);
                      const next: Record<string, number | null> = {};
                      for (const q of customQuestions) next[q.id] = null;
                      setCustomAnswers(next);
                    }}
                    disabled={customSubmitting}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-gray-200 hover:bg-white/10 disabled:opacity-50"
                  >
                    Reset
                  </button>
                  <button
                    onClick={submitCustomQuiz}
                    disabled={customSubmitting}
                    className={[
                      "rounded-xl px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50",
                      "bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white shadow-[0_0_30px_rgba(124,58,237,0.25)] hover:shadow-[0_0_55px_rgba(37,99,235,0.35)]",
                    ].join(" ")}
                  >
                    {customSubmitting ? "Submitting..." : "Submit custom quiz"}
                  </button>
                </div>
              </div>

              {customReviewMode && customResult ? (
                <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-sm text-gray-300">Your score</div>
                      <div className="mt-1 text-3xl font-bold text-white">{customResult.percent}%</div>
                      <div className="mt-1 text-sm text-gray-300">
                        {customResult.score} / {customResult.total} correct
                      </div>
                    </div>
                    <div className="min-w-[280px]">
                      <div className="text-sm font-semibold text-white">Weak topics</div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {customResult.weakTopics.length ? (
                          customResult.weakTopics.map((t) => (
                            <span
                              key={t}
                              className="rounded-full bg-gradient-to-r from-purple-600/20 via-indigo-600/20 to-blue-600/20 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/10"
                            >
                              {t}
                            </span>
                          ))
                        ) : (
                          <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-200 ring-1 ring-cyan-300/20">
                            Great job! No weak topics detected.
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 text-sm text-gray-300">
                    Next, go to <span className="font-semibold text-white">Chat Tutor</span> and ask for help practicing your weak topics.
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>

        {/* Standard Subject Quizzes */}
        <section className="rounded-2xl glass-card p-4">
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.map((s) => (
              <button
                key={s}
                onClick={() => setSubject(s)}
                className={[
                  "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ring-1 ring-white/10",
                  subject === s
                    ? "bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white ring-transparent shadow-[0_0_35px_rgba(124,58,237,0.25)]"
                    : "bg-white/5 text-gray-200 hover:bg-white/10",
                ].join(" ")}
              >
                <SubjectIcon subject={s} />
                {s}
              </button>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3">
            {questions.map((q: QuizQuestion, idx) => (
              <div key={q.id} className="rounded-xl border border-white/10 bg-white/5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-gray-400">
                      Question {idx + 1} • {q.topic}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-white">{q.prompt}</div>
                  </div>
                  {reviewMode ? (
                    <div className="rounded-full bg-white/5 px-3 py-1 text-xs font-semibold text-gray-200 ring-1 ring-white/10">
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
                          selected
                            ? "border-purple-500/30 bg-gradient-to-r from-purple-600/10 via-indigo-600/10 to-blue-600/10"
                            : "border-white/10 bg-white/5",
                          isCorrect ? "border-cyan-400/50 bg-cyan-500/10" : "",
                          isWrongSelected ? "border-red-400/40 bg-red-500/10" : "",
                        ].join(" ")}
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={selected}
                          onChange={() => onSelect(q.id, choiceIndex)}
                          disabled={reviewMode || submitting}
                          className="mt-1 accent-cyan-400"
                        />
                        <div className="leading-relaxed">
                          <div className="font-semibold text-gray-100">{choice}</div>
                          {reviewMode && choiceIndex === q.correctIndex ? (
                            <div className="mt-1 text-xs text-cyan-200">Correct answer</div>
                          ) : null}
                          {reviewMode && isWrongSelected ? (
                            <div className="mt-1 text-xs text-red-200">Your selection</div>
                          ) : null}
                        </div>
                      </label>
                    );
                  })}
                </div>

                {reviewMode ? (
                  <div className="mt-3 rounded-lg bg-white/5 p-3 text-sm text-gray-300 ring-1 ring-white/10">
                    <div className="font-semibold text-white">Explanation</div>
                    <div className="mt-1">{q.explanation}</div>
                  </div>
                ) : null}
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-gray-300">
              Answered:{" "}
              <span className="font-semibold text-white">{answeredCount}</span> /{" "}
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
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-gray-200 hover:bg-white/10 disabled:opacity-50"
              >
                Reset
              </button>
              <button
                onClick={submitQuiz}
                disabled={!canSubmit}
                className={[
                  "rounded-xl px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50",
                  canSubmit
                    ? "bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white shadow-[0_0_30px_rgba(124,58,237,0.25)] hover:shadow-[0_0_55px_rgba(37,99,235,0.35)]"
                    : "bg-white/10 text-gray-400 ring-1 ring-white/10",
                ].join(" ")}
              >
                {submitting ? "Submitting..." : "Submit quiz"}
              </button>
            </div>
          </div>

          {error ? (
            <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {error}
            </div>
          ) : null}
        </section>

        {result ? (
          <section className="mt-0 rounded-2xl glass-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-sm text-gray-300">Your score</div>
                <div className="mt-1 text-3xl font-bold text-white">{result.percent}%</div>
                <div className="mt-1 text-sm text-gray-300">
                  {result.score} / {result.total} correct
                </div>
              </div>

              <div className="min-w-[280px]">
                <div className="text-sm font-semibold text-white">Weak topics</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {result.weakTopics.length ? (
                    result.weakTopics.map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-gradient-to-r from-purple-600/20 via-indigo-600/20 to-blue-600/20 px-3 py-1 text-xs font-semibold text-white ring-1 ring-white/10"
                      >
                        {t}
                      </span>
                    ))
                  ) : (
                    <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-200 ring-1 ring-cyan-300/20">
                      Great job! No weak topics detected.
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 text-sm text-gray-300">
              Next, go to <span className="font-semibold text-white">Chat Tutor</span> and ask:{" "}
              <span className="font-semibold text-white">Help me practice {result.weakTopics[0] ?? "my weak topics"}.</span>
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}

