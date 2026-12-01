"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { useAppStore } from "@/lib/store";

const SUGGESTED_QUESTIONS = [
  { emoji: "🏛️", text: "Explain NSU academic policies", query: "What are the academic policies at North South University regarding attendance and grading?" },
  { emoji: "💻", text: "Help me understand a CSE topic", query: "Help me understand Object-Oriented Programming concepts with examples." },
  { emoji: "🌐", text: "Networking in Bangla", query: "TCP এবং UDP এর মধ্যে পার্থক্য বাংলায় বুঝিয়ে দাও।" },
  { emoji: "📚", text: "Exam preparation strategy", query: "CGPA improve korte next semester e ki strategy follow korbo?" },
  { emoji: "📄", text: "Explain an academic concept", query: "Explain the concept of Big O notation with examples for a beginner." },
  { emoji: "❓", text: "Ask me a practice question", query: "Give me a practice question about Data Structures — Binary Trees." },
];

interface WelcomeScreenProps {
  onSend: (content: string) => void;
}

export function WelcomeScreen({ onSend }: WelcomeScreenProps) {
  const { studyMode } = useAppStore();

  return (
    <div className="flex flex-col items-center justify-center min-h-full px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-2xl w-full text-center"
      >
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="flex justify-center mb-6"
        >
          <div className="relative w-28 h-28 rounded-2xl bg-card border border-border shadow-soft overflow-hidden">
            <Image
              src="/brand/nsu-logo.png"
              alt="NSU Logo"
              fill
              className="object-contain p-1 scale-110"
              priority
            />
          </div>
        </motion.div>

        {/* Heading */}
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-3xl sm:text-4xl font-bold text-foreground mb-3 tracking-tight"
        >
          Hi, I&apos;m{" "}
          <span className="text-accent">NSU Wingman.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-muted-foreground text-base mb-8 max-w-md mx-auto leading-relaxed"
        >
          Ask questions, understand concepts, and explore knowledge in{" "}
          <span className="text-foreground font-medium">বাংলা</span> or{" "}
          <span className="text-foreground font-medium">English</span>.
        </motion.p>

        {/* Study mode badge */}
        {studyMode && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2 bg-primary/10 text-primary text-sm px-4 py-2 rounded-full mb-6 border border-primary/20"
          >
            🎓 Study Mode is active — I'll be your patient academic tutor.
          </motion.div>
        )}

        {/* Suggested questions */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4"
        >
          {SUGGESTED_QUESTIONS.map((q, i) => (
            <motion.button
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + i * 0.05 }}
              onClick={() => onSend(q.query)}
              className="flex items-center gap-3 text-left px-4 py-3 rounded-xl border border-border bg-card hover:bg-muted/60 hover:border-primary/30 transition-all group text-sm"
            >
              <span className="text-lg flex-shrink-0">{q.emoji}</span>
              <span className="text-muted-foreground group-hover:text-foreground transition-colors leading-snug">
                {q.text}
              </span>
            </motion.button>
          ))}
        </motion.div>

        {/* Disclaimer */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-8 text-xs text-muted-foreground/60 max-w-sm mx-auto"
        >
          NSU AI is an independent student project and is not affiliated with or endorsed by
          North South University. Always verify important information from official NSU sources.
        </motion.p>
      </motion.div>
    </div>
  );
}
