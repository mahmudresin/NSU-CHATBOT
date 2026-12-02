"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  FileText,
  GraduationCap,
  CalendarDays,
  Share2,
  BookOpen,
  HelpCircle,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const SUGGESTED_CARDS = [
  {
    icon: FileText,
    line1: "Explore NSU",
    line2: "Academic Policies",
    query: "What are the academic policies and grading policy at North South University?",
    darkCircle: false,
  },
  {
    icon: GraduationCap,
    line1: "Help Me Understand",
    line2: "a CSE Topic",
    query: "Help me understand Object-Oriented Programming concepts with clear examples.",
    darkCircle: false,
  },
  {
    icon: CalendarDays,
    line1: "Exam Preparation",
    line2: "Strategy",
    query: "CGPA improve korte next semester e ki strategy follow korbo?",
    darkCircle: false,
  },
  {
    icon: Share2,
    line1: "Networking in",
    line2: "Bangla",
    query: "TCP এবং UDP এর মধ্যে পার্থক্য বাংলায় বুঝিয়ে দাও।",
    darkCircle: false,
  },
  {
    icon: BookOpen,
    line1: "Explain an Academic",
    line2: "Concept",
    query: "Explain the concept of Big O notation with examples for a beginner.",
    darkCircle: false,
  },
  {
    icon: HelpCircle,
    line1: "Ask a Practice",
    line2: "Question",
    query: "Give me a practice question about Data Structures — Binary Trees.",
    darkCircle: true,
  },
];

interface WelcomeScreenProps {
  onSend: (content: string) => void;
}

export function WelcomeScreen({ onSend }: WelcomeScreenProps) {
  const { studyMode, setStudyMode } = useAppStore();

  return (
    <div className="relative flex flex-col justify-center min-h-full px-3.5 sm:px-8 lg:px-12 py-5 sm:py-8 overflow-hidden">
      {/* Subtle NSU Campus Building & Sky Waves Backdrop (right side, matching reference) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden dark:opacity-20" aria-hidden="true">
        <svg
          viewBox="0 0 1100 620"
          preserveAspectRatio="xMaxYMid slice"
          className="w-full h-full opacity-90"
        >
          <defs>
            <linearGradient id="skyCurveGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#DCEBFF" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#C7E0FE" stopOpacity="0.35" />
            </linearGradient>
            <linearGradient id="campusFade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.1" />
              <stop offset="85%" stopColor="#F5F9FF" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#F5F9FF" stopOpacity="1" />
            </linearGradient>
          </defs>

          {/* Sweeping diagonal sky ribbons */}
          <path d="M520,0 C480,190 540,410 740,620 L1100,620 L1100,0 Z" fill="url(#skyCurveGrad)" />
          <path d="M620,0 C590,150 640,340 820,560 L1100,560 L1100,0 Z" fill="#FFFFFF" fillOpacity="0.35" />

          {/* Stylized NSU Brick/Glass Main Building on upper-right */}
          <g opacity="0.52" transform="translate(530, 82)">
            {/* Left wing */}
            <rect x="20" y="70" width="110" height="190" fill="#B69E98" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => (
                <rect key={`lw-${r}-${c}`} x={34 + c * 30} y={88 + r * 44} width="20" height="32" rx="1" fill="#465D7E" />
              ))
            )}

            {/* Center archway + NORTH SOUTH UNIVERSITY sign */}
            <rect x="130" y="34" width="290" height="226" fill="#A98A82" />
            <path d="M122,42 Q275,-12 428,42 L428,58 Q275,8 122,58 Z" fill="#8C6E69" />
            <rect x="150" y="42" width="250" height="22" rx="2" fill="#7D5E58" />
            <text
              x="275"
              y="57"
              textAnchor="middle"
              fill="#F8FAFC"
              fontSize="10"
              fontWeight="700"
              letterSpacing="2.2"
              fontFamily="Inter, Arial, sans-serif"
            >
              NORTH SOUTH UNIVERSITY
            </text>

            {/* Center glass atrium & columns */}
            {[0, 1, 2, 3].map((c) => (
              <g key={`cw-${c}`}>
                <rect x={156 + c * 62} y="76" width="44" height="58" rx="1" fill="#3B537A" />
                <rect x={156 + c * 62} y="144" width="44" height="62" rx="1" fill="#4E6991" />
              </g>
            ))}
            <rect x="242" y="138" width="66" height="44" rx="22" fill="#2B3E5E" opacity="0.75" />

            {/* Right wing */}
            <rect x="420" y="70" width="110" height="190" fill="#B69E98" />
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => (
                <rect key={`rw-${r}-${c}`} x={434 + c * 30} y={88 + r * 44} width="20" height="32" rx="1" fill="#465D7E" />
              ))
            )}

            {/* Campus trees */}
            <circle cx="48" cy="242" r="36" fill="#2E5F4D" />
            <circle cx="94" cy="236" r="32" fill="#3A755E" />
            <circle cx="468" cy="238" r="34" fill="#2E5F4D" />
            <circle cx="514" cy="242" r="38" fill="#376F59" />
          </g>

          {/* Soft vertical blend fade into workspace background */}
          <rect x="480" y="60" width="620" height="340" fill="url(#campusFade)" />
        </svg>
      </div>

      {/* Main Content */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="relative z-10 max-w-4xl w-full mx-auto"
      >
        {/* Editorial Heading matching reference */}
        <div className="mb-3 sm:mb-4">
          <div
            className="text-xl sm:text-3xl italic text-[#17347A] dark:text-blue-200 mb-0.5"
            style={{ fontFamily: "var(--font-serif), Georgia, serif" }}
          >
            Hi, I&apos;m
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#0B2259] dark:text-white leading-[1.1]">
            NSU{" "}
            <span
              className="relative inline-block italic font-semibold text-[#1574D4] dark:text-sky-400"
              style={{ fontFamily: "var(--font-serif), Georgia, serif" }}
            >
              Wingman.
              <svg
                viewBox="0 0 210 18"
                fill="none"
                className="absolute -bottom-2 left-0 w-full h-3 pointer-events-none"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M4 11 C60 3, 145 3, 206 10"
                  stroke="#1D9BF0"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>
        </div>

        <p className="text-[#334B77] dark:text-slate-300 text-sm sm:text-[17px] leading-relaxed max-w-md mb-4 sm:mb-5">
          Ask questions, get quick answers, and explore NSU like never before!{" "}
          <Sparkles size={15} className="inline text-amber-400 -mt-0.5" />
        </p>

        {/* Status Pills */}
        <div className="flex flex-wrap items-center gap-2 mb-5 sm:mb-7">
          <button
            onClick={() => setStudyMode(!studyMode)}
            className={cn(
              "inline-flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-medium border shadow-sm transition-all",
              studyMode
                ? "bg-white/95 dark:bg-emerald-950/40 border-[#DCE8FA] dark:border-emerald-800 text-[#0E245E] dark:text-emerald-200"
                : "bg-white/80 dark:bg-card border-[#DCE8FA] dark:border-border text-[#5B7299] dark:text-muted-foreground hover:text-[#0E245E]"
            )}
          >
            <span
              className={cn(
                "w-2.5 h-2.5 rounded-full",
                studyMode ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"
              )}
            />
            {studyMode ? "Study Mode is active" : "Enable Study Mode"}
          </button>

          <div className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-full text-xs font-medium bg-white/90 dark:bg-card border border-[#DCE8FA] dark:border-border text-[#0E245E] dark:text-slate-200 shadow-sm">
            <GraduationCap size={14} className="text-[#1574D4] dark:text-sky-400" />
            Tailored for NSU students
          </div>
        </div>

        {/* 6 Suggestion Cards (3x2 grid) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3.5">
          {SUGGESTED_CARDS.map((card, i) => {
            const Icon = card.icon;
            return (
              <motion.button
                key={`${card.line1}-${card.line2}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 + i * 0.04 }}
                onClick={() => onSend(card.query)}
                className="group flex items-center gap-3 text-left px-3.5 sm:px-4 py-3 sm:py-3.5 rounded-2xl border border-[#DCE8FA] dark:border-border bg-white/95 dark:bg-card hover:bg-white hover:border-[#1689D8]/50 shadow-[0_4px_18px_rgba(14,36,94,0.05)] hover:shadow-[0_8px_24px_rgba(14,36,94,0.1)] transition-all duration-200"
              >
                <div
                  className={cn(
                    "w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-105",
                    card.darkCircle
                      ? "bg-[#0B2259] text-white"
                      : "bg-[#14438E] text-white"
                  )}
                >
                  <Icon size={18} />
                </div>

                <div className="flex-1 min-w-0 text-[13px] font-medium text-[#0E245E] dark:text-foreground leading-snug">
                  <div>{card.line1}</div>
                  <div>{card.line2}</div>
                </div>

                <span className="w-6 h-6 rounded-full bg-[#EEF4FE] dark:bg-muted group-hover:bg-[#DCEBFF] flex items-center justify-center text-[#0E245E] dark:text-foreground flex-shrink-0 transition-colors">
                  <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                </span>
              </motion.button>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
