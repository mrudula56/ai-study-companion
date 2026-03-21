export default function Home() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:py-14">
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/5 p-6 sm:p-10 glass-card">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(700px circle at 10% 20%, rgba(124,58,237,0.35), transparent 40%), radial-gradient(700px circle at 80% 0%, rgba(6,182,212,0.25), transparent 45%)",
          }}
        />

        <div className="relative">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/5 px-4 py-2 ring-1 ring-white/10">
                <span className="h-2 w-2 rounded-full bg-cyan-400" />
                <span className="text-xs font-semibold text-cyan-200">
                  Personalized practice for Math, Science, and English
                </span>
              </div>

              <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
                Study smarter with an AI tutor that remembers your mistakes.
              </h1>
              <p className="mt-4 text-base text-gray-300">
                Take quizzes, get targeted explanations, and build strong habits. Your
                quiz history is stored with Hindsight and used in every chat.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href="/chat"
                  className="inline-flex items-center rounded-xl px-5 py-3 text-sm font-semibold text-white transition duration-200 bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 shadow-[0_0_35px_rgba(124,58,237,0.25)] hover:shadow-[0_0_55px_rgba(37,99,235,0.35)]"
                >
                  Start Chat Tutor
                </a>
                <a
                  href="/quiz"
                  className="inline-flex items-center rounded-xl px-5 py-3 text-sm font-semibold text-white transition duration-200 bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 shadow-[0_0_35px_rgba(124,58,237,0.25)] hover:shadow-[0_0_55px_rgba(37,99,235,0.35)]"
                >
                  Take a Quiz
                </a>
                <a
                  href="/dashboard"
                  className="inline-flex items-center rounded-xl px-5 py-3 text-sm font-semibold text-white transition duration-200 bg-white/10 ring-1 ring-white/10 hover:bg-white/15"
                >
                  View Dashboard
                </a>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                  <div className="text-xs font-semibold text-cyan-200">Hindsight</div>
                  <div className="mt-1 text-sm text-gray-200">
                    Remembers quiz weak spots
                  </div>
                </div>
                <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                  <div className="text-xs font-semibold text-purple-200">Groq</div>
                  <div className="mt-1 text-sm text-gray-200">
                    Fast, helpful tutor responses
                  </div>
                </div>
                <div className="rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                  <div className="text-xs font-semibold text-blue-200">Practice</div>
                  <div className="mt-1 text-sm text-gray-200">
                    Quiz, history, chat
                  </div>
                </div>
              </div>
            </div>

            <div className="md:max-w-md">
              <div className="glass-card rounded-2xl p-5 ring-1 ring-white/10">
                <div className="text-sm font-semibold text-white">How it works</div>
                <div className="mt-3 space-y-3">
                  <div className="flex gap-3">
                    <div className="mt-1 flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white font-black">
                      1
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">Take quizzes</div>
                      <div className="text-xs text-gray-300">
                        Multiple choice questions with instant feedback.
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="mt-1 flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white font-black">
                      2
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">Save mistakes</div>
                      <div className="text-xs text-gray-300">
                        Scores + wrong answers are stored in Hindsight.
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <div className="mt-1 flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white font-black">
                      3
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">Ask your tutor</div>
                      <div className="text-xs text-gray-300">
                        The AI tailors explanations to your weak topics.
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-5 text-xs text-gray-400">
                  Tip: take a quiz first, then ask the tutor for help with your weak
                  areas.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
