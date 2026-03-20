# AI Study Companion (Next.js + Tailwind + TypeScript)

A student-friendly web app with:

- `Chat Tutor` (Groq-powered)
- `Quizzes` (Math, Science, English)
- `Dashboard` (past quiz scores + weak topics)
- Memory powered by the Hindsight memory API (quiz mistakes + history)

## Prerequisites

- Node.js (18+ recommended)
- Access to:
  - Groq API key (for model `qwen/qwen3-32b`)
  - Hindsight API key + a memory bank

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create your environment file:

Fill in the provided `.env.local` template (created in this project).

3. Run the dev server:

```bash
npm run dev
```

4. Open the app:

- http://localhost:3000

## Required environment variables

Set these in `.env.local`:

- `GROQ_API_KEY` - Groq key used for chat completions
- `HINDSIGHT_BASE_URL` - your Hindsight base URL
- `HINDSIGHT_API_KEY` - your Hindsight API key

Optional:

- `HINDSIGHT_BANK_ID` - memory bank ID to store/retrieve quiz history (default: `study-companion`)

### Hindsight memory bank

This app expects the bank identified by `HINDSIGHT_BANK_ID` to already exist in Hindsight.

## How Hindsight memory is used

1. **After a quiz is submitted**
   - The app sends your `score` and **wrong answers** to Hindsight using the Retain API.
2. **When you chat**
   - The app calls Hindsight Recall to fetch relevant quiz mistakes/weak topics.
   - Those memory results are included in the Groq prompt so the tutor can tailor explanations.

## Main UI routes

- `/chat` : chat interface for the AI tutor
- `/quiz` : subject quizzes + score saving
- `/dashboard` : past quiz scores + weak topics

## Troubleshooting

- If Hindsight is misconfigured:
  - Quiz attempts are still saved locally (so your Dashboard works)
  - Chat replies without memory context
- If Groq is misconfigured:
  - `/api/chat` will fail with a server error
