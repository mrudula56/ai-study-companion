import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import AppNav from "@/components/AppNav";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AI Study Companion",
  description: "Chat with a tutor, take quizzes, and track weak topics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[var(--background)] text-[var(--foreground)]">
        <div className="w-full border-b border-black/10 bg-white/70 backdrop-blur">
          <AppNav />
        </div>
        <div className="flex-1">{children}</div>
        <footer className="w-full py-6 text-center text-xs text-zinc-500">
          Built for students. Tailwind UI + Groq + Hindsight memory.
        </footer>
      </body>
    </html>
  );
}
