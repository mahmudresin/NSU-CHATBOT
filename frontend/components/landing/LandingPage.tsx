"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  GraduationCap,
  CalendarDays,
  Laptop,
  HelpCircle,
  MessageCircle,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  Languages,
  BookOpen,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

/* ─────────────────────────── MASCOT + CAMPUS ILLUSTRATION ─────────────────────────── */
function CampusHeroIllustration() {
  return (
    <div className="relative w-full max-w-[600px] h-[250px] sm:h-[380px] lg:h-[420px] select-none">
      <svg
        viewBox="0 0 600 420"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full overflow-hidden sm:overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="buildingWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F5F8FD" />
            <stop offset="100%" stopColor="#E4ECF8" />
          </linearGradient>
          <linearGradient id="buildingSide" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#DAE5F5" />
            <stop offset="100%" stopColor="#C4D5EE" />
          </linearGradient>
          <linearGradient id="windowGlass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B537A" />
            <stop offset="100%" stopColor="#263B5E" />
          </linearGradient>
          <linearGradient id="hoodieNavy" x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#193A85" />
            <stop offset="100%" stopColor="#0D2259" />
          </linearGradient>
          <linearGradient id="laptopShell" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E8EEF8" />
            <stop offset="100%" stopColor="#CBD7EA" />
          </linearGradient>
          <filter id="softDrop" x="-15%" y="-15%" width="130%" height="135%">
            <feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#0E245E" floodOpacity="0.16" />
          </filter>
          <clipPath id="hoodieCrestClip">
            <circle cx="424" cy="242" r="18" />
          </clipPath>
          <clipPath id="laptopCrestClip">
            <circle cx="348" cy="314" r="20" />
          </clipPath>
        </defs>

        {/* Soft sky clouds */}
        <path
          d="M170 112 C170 92 192 78 214 84 C224 62 256 54 278 70 C296 58 324 68 330 88 C346 90 356 104 354 120 L170 120 Z"
          fill="white"
          fillOpacity="0.55"
        />
        <path
          d="M525 32 C535 18 558 18 568 30 C578 24 596 30 598 44 L518 44 Z"
          fill="white"
          fillOpacity="0.7"
        />

        {/* ── NSU Campus Building (perspective right) ── */}
        <polygon points="150,150 385,112 385,318 150,318" fill="url(#buildingWall)" />
        <polygon points="145,144 388,104 388,118 145,156" fill="#2A426E" />
        {[175, 222, 268, 314].map((x, idx) => (
          <g key={`col-${x}`}>
            <rect x={x} y={162 - idx * 6} width="26" height="22" rx="1.5" fill="url(#windowGlass)" opacity="0.88" />
            <rect x={x} y={196 - idx * 6} width="26" height="24" rx="1.5" fill="url(#windowGlass)" opacity="0.85" />
            <rect x={x} y={232 - idx * 6} width="26" height="26" rx="1.5" fill="url(#windowGlass)" opacity="0.82" />
            <rect x={x} y={268 - idx * 6} width="26" height="26" rx="1.5" fill="url(#windowGlass)" opacity="0.78" />
          </g>
        ))}

        {/* Right foreground block (with NORTH SOUTH UNIVERSITY sign) */}
        <polygon points="382,78 585,48 585,318 382,318" fill="url(#buildingWall)" />
        <polygon points="376,74 588,42 588,58 376,88" fill="#1E3563" />
        <polygon points="365,86 382,78 382,318 365,318" fill="url(#buildingSide)" />

        {/* Right block windows row 1 */}
        <polygon points="402,102 436,97 436,136 402,140" fill="url(#windowGlass)" />
        <polygon points="452,95 488,90 488,129 452,134" fill="url(#windowGlass)" />
        <polygon points="504,88 538,83 538,122 504,127" fill="url(#windowGlass)" />
        <polygon points="552,81 582,77 582,116 552,120" fill="url(#windowGlass)" />

        {/* Facade text */}
        <g transform="translate(495, 165) rotate(-7)">
          <text
            x="0"
            y="0"
            textAnchor="middle"
            fill="#1D3668"
            fontSize="13.5"
            fontWeight="800"
            fontFamily="Inter, Arial, sans-serif"
            letterSpacing="0.8"
          >
            NORTH SOUTH
          </text>
          <text
            x="0"
            y="16"
            textAnchor="middle"
            fill="#1D3668"
            fontSize="13.5"
            fontWeight="800"
            fontFamily="Inter, Arial, sans-serif"
            letterSpacing="0.8"
          >
            UNIVERSITY
          </text>
        </g>

        {/* Right block lower windows */}
        <polygon points="402,212 436,208 436,250 402,253" fill="url(#windowGlass)" />
        <polygon points="452,206 488,202 488,244 452,248" fill="url(#windowGlass)" />
        <polygon points="504,200 538,196 538,238 504,242" fill="url(#windowGlass)" />
        <polygon points="552,194 582,190 582,232 552,236" fill="url(#windowGlass)" />
        <polygon points="452,262 488,258 488,298 452,301" fill="url(#windowGlass)" opacity="0.85" />
        <polygon points="504,256 538,252 538,294 504,297" fill="url(#windowGlass)" opacity="0.85" />

        {/* Lush campus foliage / trees */}
        <ellipse cx="98" cy="316" rx="46" ry="24" fill="#1F4A46" />
        <circle cx="132" cy="296" r="28" fill="#2B6257" />
        <circle cx="176" cy="292" r="34" fill="#23544B" />
        <circle cx="216" cy="300" r="28" fill="#327262" />
        <circle cx="256" cy="306" r="24" fill="#1E4B45" />
        <circle cx="486" cy="304" r="24" fill="#2A6156" />
        <circle cx="526" cy="292" r="34" fill="#1F4D47" />
        <circle cx="566" cy="300" r="32" fill="#2F6E60" />

        {/* Horizon ground shadow under mascot */}
        <ellipse cx="362" cy="368" rx="145" ry="18" fill="#0E245E" fillOpacity="0.1" />

        {/* ── BAYMAX-STYLE ROBOT MASCOT ── */}
        {/* Motion lines above waving hand */}
        <path d="M240 162 L229 144" stroke="#0E245E" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M262 156 L260 135" stroke="#0E245E" strokeWidth="4.5" strokeLinecap="round" />

        {/* Left waving arm (navy hoodie sleeve) */}
        <path
          d="M286 226 C262 214 252 195 256 178 C260 164 282 162 292 178 C298 188 304 198 318 205"
          fill="url(#hoodieNavy)"
          stroke="#0A1B47"
          strokeWidth="2"
        />
        {/* Waving hand (white Baymax mitten) */}
        <ellipse cx="268" cy="176" rx="22" ry="20" transform="rotate(-18 268 176)" fill="#FFFFFF" stroke="#DCE5F4" strokeWidth="2" />
        <ellipse cx="282" cy="170" rx="8" ry="11" transform="rotate(15 282 170)" fill="#FFFFFF" stroke="#DCE5F4" strokeWidth="1.5" />

        {/* Crossed legs (white rounded feet/thighs) */}
        <ellipse cx="305" cy="346" rx="44" ry="20" transform="rotate(-8 305 346)" fill="#F9FBFF" stroke="#D3DFEE" strokeWidth="2" />
        <ellipse cx="422" cy="346" rx="44" ry="20" transform="rotate(8 422 346)" fill="#F9FBFF" stroke="#D3DFEE" strokeWidth="2" />

        {/* Hoodie Torso */}
        <path
          d="M294 250 C294 202 325 186 364 186 C405 186 440 206 446 258 C450 296 442 332 414 342 L314 342 C292 332 290 288 294 250 Z"
          fill="url(#hoodieNavy)"
          filter="url(#softDrop)"
        />
        {/* Hoodie collar fold */}
        <path
          d="M322 190 Q364 214 408 190 Q395 204 364 206 Q334 204 322 190 Z"
          fill="#0B1B48"
        />
        {/* White hoodie drawstrings */}
        <path d="M348 205 Q346 232 348 250" stroke="#F8FAFC" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M380 205 Q382 232 380 250" stroke="#F8FAFC" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="348" cy="252" r="2.8" fill="#F8FAFC" />
        <circle cx="380" cy="252" r="2.8" fill="#F8FAFC" />

        {/* Official NSU Logo Crest on Hoodie Chest */}
        <circle cx="424" cy="242" r="20" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="1.5" />
        <image
          href="/brand/nsu-logo.png"
          x="404"
          y="222"
          width="40"
          height="40"
          clipPath="url(#hoodieCrestClip)"
          preserveAspectRatio="xMidYMid meet"
        />

        {/* Right arm resting beside laptop */}
        <path
          d="M428 240 C452 258 456 296 436 312 L416 306 C424 290 422 268 412 256 Z"
          fill="#10296B"
        />
        <ellipse cx="424" cy="312" rx="18" ry="15" fill="#FFFFFF" stroke="#D3DFEE" strokeWidth="2" />

        {/* Silver Laptop on lap */}
        <path d="M286 350 L414 350 L424 358 L276 358 Z" fill="#B6C6DF" />
        <polygon
          points="290,276 410,278 402,350 296,350"
          fill="url(#laptopShell)"
          stroke="#B8C7DF"
          strokeWidth="2"
          filter="url(#softDrop)"
        />
        {/* Official NSU Logo on laptop lid */}
        <circle cx="348" cy="314" r="22" fill="#FFFFFF" stroke="#DCE7F7" strokeWidth="1.2" />
        <image
          href="/brand/nsu-logo.png"
          x="326"
          y="292"
          width="44"
          height="44"
          clipPath="url(#laptopCrestClip)"
          preserveAspectRatio="xMidYMid meet"
        />

        {/* Baymax Head */}
        <ellipse
          cx="364"
          cy="144"
          rx="58"
          ry="47"
          fill="#FFFFFF"
          stroke="#DCE6F5"
          strokeWidth="2.5"
          filter="url(#softDrop)"
        />
        {/* Baymax connected visor eyes */}
        <line x1="334" y1="143" x2="394" y2="143" stroke="#0C1736" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="332" cy="143" r="10.5" fill="#0C1736" />
        <circle cx="396" cy="143" r="10.5" fill="#0C1736" />
        {/* Subtle eye highlights */}
        <circle cx="329" cy="139" r="2.2" fill="#FFFFFF" opacity="0.55" />
        <circle cx="393" cy="139" r="2.2" fill="#FFFFFF" opacity="0.55" />
      </svg>

      {/* Speech Bubble ("How can I help you today?") */}
      <motion.div
        initial={{ scale: 0.78, opacity: 0, y: 8 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ delay: 0.55, type: "spring", stiffness: 210, damping: 16 }}
        className="absolute top-2 sm:top-6 right-1 sm:right-6 bg-white rounded-2xl px-3 sm:px-4 py-2 sm:py-3 shadow-lg border border-[#DCE8FA] z-20"
      >
        <p className="text-[11px] sm:text-[13px] font-semibold text-[#0E245E] leading-snug whitespace-nowrap text-center">
          How can I
          <br />
          help you today?
        </p>
        <div
          className="absolute -bottom-2.5 left-6 w-4 h-4 bg-white border-r border-b border-[#DCE8FA] rotate-45"
          style={{ clipPath: "polygon(100% 0, 0 100%, 100% 100%)" }}
        />
      </motion.div>
    </div>
  );
}

/* ─────────────────────────── DATA ─────────────────────────── */
const HERO_PILLS = [
  {
    icon: GraduationCap,
    label: "Academic",
    sublabel: "Information",
    query: "What are the academic policies at North South University regarding attendance, probation, and grading?",
    filled: false,
  },
  {
    icon: CalendarDays,
    label: "Admissions &",
    sublabel: "Programs",
    query: "Tell me about undergraduate admissions, requirements, and programs at North South University.",
    filled: false,
  },
  {
    icon: Laptop,
    label: "Campus Life",
    sublabel: "",
    query: "What clubs, facilities, library services, and campus activities are available at NSU?",
    filled: false,
  },
  {
    icon: HelpCircle,
    label: "General Queries",
    sublabel: "",
    query: "আমি নর্থ সাউথ ইউনিভার্সিটি সম্পর্কে কিছু সাধারণ তথ্য জানতে চাই।",
    filled: true,
  },
];

const CAPABILITIES = [
  {
    icon: Languages,
    title: "Bilingual & Banglish Ready",
    desc: "Ask naturally in English, বাংলা, or Banglish — Wingman detects your language and answers in the same tone.",
  },
  {
    icon: BookOpen,
    title: "Study Mode Tutor",
    desc: "Switch on Study Mode for step-by-step explanations, analogies, and practice quizzes for CSE, EEE, BBA, and Math.",
  },
  {
    icon: ShieldCheck,
    title: "Grounded in NSU Sources",
    desc: "Retrieval-Augmented Generation cites indexed NSU documents and official pages instead of guessing policies.",
  },
  {
    icon: Sparkles,
    title: "Fast & Privacy-First",
    desc: "Conversations stay in your browser storage, with clean citations and one-click copy or feedback.",
  },
];

const FAQS = [
  {
    q: "Is NSU Wingman an official North South University service?",
    a: "No. NSU AI Wingman is an independent student project built to help NSU students explore academics, campus topics, and study concepts. Always double-check official notices on northsouth.edu or RDS.",
  },
  {
    q: "Can I ask questions in Bangla or Banglish?",
    a: "Yes! You can type in English, বাংলা, or Banglish (e.g., 'CGPA barate ki korbo?'), or pick your preferred response language from the chat input bar.",
  },
  {
    q: "What does Study Mode do?",
    a: "Study Mode turns NSU Wingman into a patient academic tutor that breaks concepts down step-by-step with intuition, real-world analogies, and practice questions.",
  },
  {
    q: "Where does NSU Wingman get university information?",
    a: "When university documents are indexed in the Knowledge Base, answers cite those sources directly so you can inspect where the information came from.",
  },
];

/* ─────────────────────────── MAIN COMPONENT ─────────────────────────── */
export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-white text-[#0E245E] overflow-x-hidden">
      {/* ━━━━━━━━━━━━━━━━━━━━━ HERO + HEADER CANVAS ━━━━━━━━━━━━━━━━━━━━━ */}
      <div className="relative overflow-hidden bg-gradient-to-b from-[#FFFFFF] via-[#F7FAFF] to-[#EAF2FE]">
        {/* Sweeping upper-right sky-blue curve matching reference image */}
        <svg
          viewBox="0 0 1440 700"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <path
            d="M980,0 L1440,0 L1440,560 L540,560 C720,420 820,160 980,0 Z"
            fill="#DCEBFE"
            fillOpacity="0.65"
          />
          <path
            d="M0,490 C320,445 1080,455 1440,495 L1440,700 L0,700 Z"
            fill="#F3F7FE"
          />
        </svg>

        {/* ── NAVBAR ── */}
        <motion.header
          initial={{ y: -16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.45 }}
          className="relative z-30 max-w-7xl mx-auto px-4 sm:px-6 md:px-12 pt-4 sm:pt-5 pb-3 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-3 sm:gap-4 md:gap-6 min-w-0">
            {/* Official NSU Logo + Text */}
            <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group">
              <div className="relative w-14 h-14 sm:w-20 sm:h-20 flex-shrink-0">
                <Image
                  src="/brand/nsu-logo.png"
                  alt="North South University Logo"
                  fill
                  className="object-contain"
                  priority
                />
              </div>
              <div className="leading-[1.15]">
                <div className="text-sm sm:text-[15px] font-semibold text-[#0E245E] tracking-tight">
                  North South
                </div>
                <div className="text-sm sm:text-[15px] font-semibold text-[#0E245E] tracking-tight">
                  University
                </div>
              </div>
            </Link>

            {/* Vertical Divider */}
            <div className="hidden md:block w-px h-9 bg-[#94A3B8]/50 mx-1" />

            {/* Nav Links (aligned next to divider just like the reference image) */}
            <nav className="hidden md:flex items-center gap-2">
              <Link
                href="/"
                className="px-6 py-2 rounded-full bg-[#0E245E] text-white text-sm font-medium shadow-sm hover:bg-[#17347A] transition-colors"
              >
                Home
              </Link>
              <a
                href="#about"
                className="px-4 py-2 rounded-full text-sm font-medium text-[#0E245E] hover:bg-[#E3EEFE] transition-colors"
              >
                About
              </a>
              <a
                href="#features"
                className="px-4 py-2 rounded-full text-sm font-medium text-[#0E245E] hover:bg-[#E3EEFE] transition-colors"
              >
                Features
              </a>
              <a
                href="#faq"
                className="px-4 py-2 rounded-full text-sm font-medium text-[#0E245E] hover:bg-[#E3EEFE] transition-colors"
              >
                FAQ
              </a>
            </nav>
          </div>

          {/* Right Action (subtle on desktop, CTA on mobile) */}
          <div className="flex items-center gap-2">
            <Link
              href="/admin"
              className="hidden sm:inline-flex px-3.5 py-1.5 rounded-full text-xs font-medium text-[#3B537A] hover:text-[#0E245E] hover:bg-[#E3EEFE]/70 transition-colors"
            >
              Knowledge Admin
            </Link>
            <Link
              href="/chat"
              className="md:hidden inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0E245E] text-white text-xs font-semibold shadow-sm"
            >
              <MessageCircle size={14} />
              Chat
            </Link>
          </div>
        </motion.header>

        {/* ── HERO MAIN ROW ── */}
        <section className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 md:px-12 pt-4 sm:pt-8 md:pt-10 pb-4 flex flex-col lg:flex-row items-center justify-between gap-4 sm:gap-6">
          {/* Left Copy */}
          <motion.div
            initial={{ x: -24, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.55 }}
            className="max-w-[560px] w-full"
          >
            <h1 className="text-[28px] sm:text-[44px] lg:text-[48px] font-extrabold text-[#0E245E] leading-[1.12] tracking-tight">
              Hi, I&apos;m NSU WINGMAN!
            </h1>

            <h2 className="mt-2 text-[22px] sm:text-[34px] lg:text-[38px] font-medium text-[#0E245E] leading-[1.18] tracking-tight">
              Your AI Assistant at
              <br />
              North South{" "}
              <span className="relative inline-block">
                University
                {/* Hand-drawn sky-blue curved brushstroke underline */}
                <svg
                  viewBox="0 0 210 18"
                  fill="none"
                  className="absolute -bottom-2.5 left-0 w-full h-3.5 pointer-events-none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 11 C62 3, 148 3, 206 10"
                    stroke="#1D9BF0"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h2>

            <p className="mt-6 text-[#334B77] text-base sm:text-[17px] leading-relaxed max-w-[440px]">
              Ask anything about NSU — from academics and admissions to campus life.
              I&apos;m here to help, 24/7!
            </p>

            {/* Primary CTA + Learn More */}
            <div className="mt-7 flex flex-wrap items-center gap-6">
              <Link
                href="/chat"
                className="group inline-flex items-center gap-3 px-6 py-3.5 rounded-full bg-[#0E245E] text-white text-[15px] font-semibold shadow-lg shadow-[#0E245E]/25 hover:bg-[#16388A] hover:scale-[1.02] active:scale-100 transition-all"
              >
                <span className="w-6 h-6 rounded-full border border-white/40 flex items-center justify-center">
                  <MessageCircle size={13} />
                </span>
                Start Chatting
                <ChevronRight
                  size={16}
                  className="text-white/80 group-hover:translate-x-0.5 transition-transform"
                />
              </Link>

              <a
                href="#about"
                className="inline-flex items-center gap-1.5 text-[15px] font-medium text-[#0E245E] underline underline-offset-4 decoration-[#0E245E]/60 hover:text-[#1689D8] hover:decoration-[#1689D8] transition-colors"
              >
                Learn More
                <ArrowRight size={15} />
              </a>
            </div>
          </motion.div>

          {/* Right Mascot + Building Illustration */}
          <motion.div
            initial={{ x: 24, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="w-full flex justify-center lg:justify-end"
          >
            <CampusHeroIllustration />
          </motion.div>
        </section>

        {/* ── 4 FEATURE PILLS ROW (sitting on horizon band) ── */}
        <section id="features" className="relative z-20 max-w-6xl mx-auto px-6 md:px-12 pt-4 pb-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {HERO_PILLS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.label}
                  initial={{ y: 18, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.4, delay: 0.25 + idx * 0.07 }}
                >
                  <Link
                    href={`/chat?q=${encodeURIComponent(item.query)}`}
                    className="group flex items-center gap-3.5 bg-white/95 hover:bg-white rounded-2xl px-5 py-4 border border-[#DCE8FA] hover:border-[#1689D8]/50 shadow-[0_6px_22px_rgba(14,36,94,0.06)] hover:shadow-[0_10px_28px_rgba(14,36,94,0.12)] transition-all duration-200 h-full"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-105 ${
                        item.filled
                          ? "bg-[#0E245E] text-white rounded-full"
                          : "bg-[#EEF4FE] text-[#0E245E]"
                      }`}
                    >
                      <Icon size={20} strokeWidth={2} />
                    </div>
                    <div className="text-[14px] font-medium text-[#0E245E] leading-snug">
                      {item.label}
                      {item.sublabel && (
                        <>
                          <br />
                          {item.sublabel}
                        </>
                      )}
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* ── TAGLINE + SIGNATURE BOTTOM WAVE (matching image bottom bar) ── */}
        <div className="relative z-20 max-w-7xl mx-auto px-6 md:px-12 pb-6 pt-1 flex items-center">
          <div className="flex items-center gap-4 text-sm text-[#0E245E]">
            <span className="hidden sm:inline-block w-14 h-[1.5px] bg-[#0E245E]" />
            <span className="font-semibold tracking-wide">NSU WINGMAN</span>
            <span className="text-[#1689D8]">•</span>
            <span className="italic font-medium text-[#1D3B7B]">Your Campus Companion</span>
          </div>
        </div>

        {/* Bottom-right sweeping two-tone navy & sky-blue wave */}
        <svg
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="pointer-events-none w-full h-16 md:h-24 block -mt-12 relative z-10"
          aria-hidden="true"
        >
          <path
            d="M520,120 C840,108 1120,40 1440,0 L1440,120 Z"
            fill="#0D7BC4"
          />
          <path
            d="M660,120 C960,105 1210,72 1440,36 L1440,120 Z"
            fill="#0A2259"
          />
        </svg>
      </div>

      {/* ━━━━━━━━━━━━━━━━━━━━━ ABOUT / CAPABILITIES SECTION ━━━━━━━━━━━━━━━━━━━━━ */}
      <section id="about" className="bg-white py-16 md:py-20 px-6 md:px-12 border-t border-[#E6EFFC]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-block px-3.5 py-1 rounded-full bg-[#EAF2FE] text-[#1689D8] text-xs font-semibold tracking-wide uppercase mb-3">
              About NSU Wingman
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0E245E]">
              Built for North South University Students
            </h2>
            <p className="mt-3 text-[#475E87] text-sm sm:text-base leading-relaxed">
              Whether you need quick clarity on university policies, help solving tough coursework,
              or explanations in Bangla or English, Wingman is designed to assist clearly and responsibly.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="rounded-2xl border border-[#DCE8FA] bg-[#F8FBFF] p-6 hover:border-[#1689D8]/50 hover:shadow-md transition-all"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#0E245E] text-white flex items-center justify-center mb-4">
                    <Icon size={18} />
                  </div>
                  <h3 className="font-semibold text-[#0E245E] text-base mb-1.5">{cap.title}</h3>
                  <p className="text-xs sm:text-sm text-[#475E87] leading-relaxed">{cap.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━ FAQ SECTION ━━━━━━━━━━━━━━━━━━━━━ */}
      <section id="faq" className="bg-[#F5F9FF] py-16 px-6 md:px-12 border-t border-[#E6EFFC]">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0E245E]">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-[#475E87]">
              Quick answers about how NSU AI Wingman works.
            </p>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, i) => {
              const isOpen = openFaq === i;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-[#DCE8FA] bg-white overflow-hidden shadow-sm"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-sm sm:text-base text-[#0E245E] hover:bg-[#F8FBFF] transition-colors"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={18}
                      className={`text-[#1689D8] flex-shrink-0 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-[#475E87] leading-relaxed border-t border-[#EEF4FE] pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ━━━━━━━━━━━━━━━━━━━━━ FOOTER & DISCLAIMER ━━━━━━━━━━━━━━━━━━━━━ */}
      <footer className="bg-[#0A2259] text-white/90 px-6 md:px-12 py-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-2xl bg-white p-1 relative flex-shrink-0">
              <Image src="/brand/nsu-logo.png" alt="NSU" fill className="object-contain p-0.5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-wide">NSU AI WINGMAN</div>
              <div className="text-xs text-blue-200">Bilingual Student Assistant</div>
            </div>
          </div>

          <p className="text-xs text-blue-100/80 text-center max-w-xl leading-relaxed">
            Disclaimer: NSU AI Wingman is an independent student project and is not affiliated with
            or endorsed by North South University unless formal permission is obtained.
          </p>

          <div className="flex items-center gap-4 text-xs text-blue-200">
            <Link href="/chat" className="hover:text-white transition-colors">
              Open Chat
            </Link>
            <Link href="/admin" className="hover:text-white transition-colors">
              Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
