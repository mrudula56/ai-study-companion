import type { Subject } from "@/lib/quizBank";

const iconBase =
  "h-5 w-5 flex-shrink-0 rounded-lg p-1.5 ring-1 ring-white/15 shadow-[0_0_25px_rgba(124,58,237,0.12)]";

export default function SubjectIcon(props: { subject: Subject | "Custom" }) {
  if (props.subject === "Math") {
    return (
      <div className={`${iconBase} bg-gradient-to-r from-indigo-500 to-cyan-400`}>
        <svg viewBox="0 0 24 24" fill="none" className="h-full w-full text-white" aria-hidden>
          <path
            d="M7 7l10 10M17 7L7 17"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M4 12h16"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.35"
          />
        </svg>
      </div>
    );
  }

  if (props.subject === "Science") {
    return (
      <div className={`${iconBase} bg-gradient-to-r from-cyan-400 to-blue-500`}>
        <svg viewBox="0 0 24 24" fill="none" className="h-full w-full text-white" aria-hidden>
          <path
            d="M10 2h4l-1 7 5 9a3 3 0 0 1-2.6 4.5H8.6A3 3 0 0 1 6 18l5-9-1-7Z"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M9 14h6"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            opacity="0.35"
          />
        </svg>
      </div>
    );
  }

  if (props.subject === "English") {
    return (
      <div className={`${iconBase} bg-gradient-to-r from-purple-500 to-indigo-500`}>
        <svg viewBox="0 0 24 24" fill="none" className="h-full w-full text-white" aria-hidden>
          <path
            d="M5 4h14v16H5V4Z"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M8 8h8M8 12h6M8 16h5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            opacity="0.95"
          />
        </svg>
      </div>
    );
  }

  return (
    <div className={`${iconBase} bg-gradient-to-r from-purple-500 via-indigo-500 to-blue-500`}>
      <svg viewBox="0 0 24 24" fill="none" className="h-full w-full text-white" aria-hidden>
        <path
          d="M12 2 22 7v10l-10 5L2 17V7l10-5Z"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M8 12l2.2 2.2L16 8.4"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.95"
        />
      </svg>
    </div>
  );
}

