"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Home,
  History,
  BookOpen,
  Settings,
  Sun,
  Moon,
  Monitor,
  Trash2,
  Pencil,
  Search,
  GraduationCap,
  ShieldCheck,
  X,
  ExternalLink,
  Sparkles,
  Headphones,
  ChevronRight,
  Info,
  Plus,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useAppStore } from "@/lib/store";
import { getDocuments } from "@/lib/api";
import { toast } from "@/hooks/use-toast";
import { cn, formatTime, truncateText } from "@/lib/utils";
import type { Document, Language } from "@/types";

const LANGUAGE_OPTIONS: { value: Language; label: string; flag: string }[] = [
  { value: "auto", label: "Auto", flag: "🌐" },
  { value: "en", label: "English", flag: "🇬🇧" },
  { value: "bn", label: "বাংলা", flag: "🇧🇩" },
  { value: "banglish", label: "Banglish", flag: "✍️" },
];

const STUDY_TOPICS = [
  { label: "Data Structures & Algorithms", desc: "Trees, Graphs, DP & Big-O" },
  { label: "Computer Networks", desc: "TCP/UDP, BGP, Routing" },
  { label: "Mathematics & Calculus", desc: "Step-by-step problem solving" },
  { label: "Database & SQL", desc: "Normalization, Joins, Indexing" },
  { label: "Exam Prep & Practice Quiz", desc: "Generate practice questions" },
];

export function Sidebar() {
  const {
    conversations,
    activeConversationId,
    activeConversation,
    language,
    studyMode,
    health,
    setSidebarOpen,
    setActiveConversation,
    createConversation,
    deleteConversation,
    clearAllConversations,
    renameConversation,
    setLanguage,
    setStudyMode,
  } = useAppStore();

  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [activeSection, setActiveSection] = useState<"home" | "history" | "study" | "knowledge" | "settings">("home");
  const [knowledgeDocs, setKnowledgeDocs] = useState<Document[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);

  const currentConv = activeConversation();
  const isWelcomeActive = !currentConv || currentConv.messages.length === 0;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (activeSection !== "knowledge") return;
    setLoadingDocs(true);
    getDocuments()
      .then((docs) => setKnowledgeDocs(docs))
      .catch(() => setKnowledgeDocs([]))
      .finally(() => setLoadingDocs(false));
  }, [activeSection]);

  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleHomeOrNewChat = () => {
    const id = createConversation();
    setActiveConversation(id);
    setActiveSection("home");
    if (window.innerWidth < 768) setSidebarOpen(false);
  };

  const handleStudyTopicClick = (topic: string) => {
    setStudyMode(true);
    const id = createConversation();
    setActiveConversation(id);
    setActiveSection("history");
    window.dispatchEvent(
      new CustomEvent("nsu-ai-prefill", {
        detail: `In Study Mode, help me learn ${topic} with a clear introduction, real-life analogy, and a practice question.`,
      })
    );
    if (window.innerWidth < 768) setSidebarOpen(false);
  };

  const handleQuickPrompt = (prompt: string) => {
    const id = createConversation();
    setActiveConversation(id);
    setActiveSection("history");
    window.dispatchEvent(new CustomEvent("nsu-ai-send", { detail: prompt }));
    if (window.innerWidth < 768) setSidebarOpen(false);
  };

  const handleDeleteChat = (id: string) => {
    deleteConversation(id);
    toast({ title: "Chat deleted" });
  };

  const handleClearAllHistory = () => {
    if (conversations.length === 0) return;
    if (!confirm("Clear all conversation history from this browser?")) return;
    clearAllConversations();
    toast({ title: "Chat history cleared" });
  };

  const handleRenameStart = (id: string, currentTitle: string) => {
    setRenamingId(id);
    setRenameValue(currentTitle);
  };

  const handleRenameSubmit = (id: string) => {
    if (renameValue.trim()) {
      renameConversation(id, renameValue.trim());
    }
    setRenamingId(null);
  };

  const cycleTheme = () => {
    const themes = ["light", "dark", "system"];
    const idx = themes.indexOf(theme || "light");
    setTheme(themes[(idx + 1) % themes.length]);
  };

  const currentTheme = mounted ? theme || "light" : "light";
  const ThemeIcon = currentTheme === "dark" ? Moon : currentTheme === "system" ? Monitor : Sun;

  return (
    <aside className="relative w-[82vw] max-w-[280px] sm:w-[264px] h-full flex flex-col select-none bg-gradient-to-b from-[#0A2259] via-[#081C48] to-[#061436] text-white border-r border-white/10 overflow-hidden">
      {/* Subtle NSU campus building silhouette at bottom of sidebar */}
      <svg
        viewBox="0 0 264 130"
        className="pointer-events-none absolute bottom-12 left-0 w-full opacity-[0.07]"
        aria-hidden="true"
      >
        <rect x="16" y="45" width="46" height="85" fill="white" />
        <rect x="66" y="25" width="132" height="105" fill="white" />
        <rect x="202" y="45" width="46" height="85" fill="white" />
        {[0, 1, 2, 3].map((c) => (
          <rect key={c} x={78 + c * 28} y="45" width="16" height="32" fill="#081C48" />
        ))}
      </svg>

      {/* Top University Brand */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-4 pb-3">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="relative w-14 h-14 flex-shrink-0 rounded-2xl bg-white p-1 overflow-hidden shadow-md">
            <Image
              src="/brand/nsu-logo.png"
              alt="NSU Logo"
              fill
              className="object-contain p-0.5"
              priority
            />
          </div>
          <div className="leading-tight">
            <div className="text-[14px] font-semibold text-white group-hover:text-sky-200 transition-colors">
              North South
            </div>
            <div className="text-[14px] font-semibold text-white group-hover:text-sky-200 transition-colors">
              University
            </div>
          </div>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="md:hidden p-1.5 rounded-lg hover:bg-white/10 text-blue-200 transition-colors"
          aria-label="Close sidebar"
        >
          <X size={16} />
        </button>
      </div>

      {/* Editorial Script Brand Title + Swoosh */}
      <div className="relative z-10 px-5 pt-1 pb-3">
        <div
          className="text-xl italic font-semibold tracking-wide text-white"
          style={{ fontFamily: "var(--font-serif), Georgia, serif" }}
        >
          NSU Wingman
        </div>
        <svg viewBox="0 0 130 10" className="w-28 h-2 mt-0.5" fill="none" aria-hidden="true">
          <path d="M2 6 C40 2, 90 2, 126 5" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>

      {/* Main Nav Links matching reference */}
      <div className="relative z-10 px-3 space-y-1">
        <SidebarNavItem
          icon={<Home size={16} />}
          label="Home"
          active={activeSection === "home" || isWelcomeActive}
          onClick={handleHomeOrNewChat}
        />
        <SidebarNavItem
          icon={<History size={16} />}
          label="Chat History"
          active={activeSection === "history" && !isWelcomeActive}
          onClick={() => setActiveSection("history")}
        />
        <SidebarNavItem
          icon={<GraduationCap size={16} />}
          label="Study Mode"
          active={activeSection === "study"}
          badge="Beta"
          onClick={() => setActiveSection(activeSection === "study" ? "history" : "study")}
        />
        <SidebarNavItem
          icon={<BookOpen size={16} />}
          label="NSU Knowledge"
          active={activeSection === "knowledge"}
          onClick={() => setActiveSection(activeSection === "knowledge" ? "history" : "knowledge")}
        />
      </div>

      <div className="relative z-10 mx-4 my-3 border-t border-white/10" />

      {/* Scrollable Middle Panel */}
      <div className="relative z-10 flex-1 flex flex-col min-h-0 overflow-hidden">
        {activeSection === "home" && (
          <div className="flex-1 overflow-y-auto px-3 space-y-4">
            {/* Explore section matching reference */}
            <div>
              <div className="flex items-center gap-1.5 px-2.5 pb-1.5 text-[11px] font-medium text-blue-200/80">
                <Sparkles size={11} className="text-sky-400" />
                Explore
              </div>
              <div className="space-y-0.5">
                <button
                  onClick={() => setActiveSection("knowledge")}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] text-blue-100/90 hover:bg-white/10 transition-colors text-left"
                >
                  <BookOpen size={15} className="text-blue-200" />
                  NSU Resources
                </button>
                <button
                  onClick={() =>
                    handleQuickPrompt("Tell me about North South University — history, schools, facilities, and accreditation.")
                  }
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] text-blue-100/90 hover:bg-white/10 transition-colors text-left"
                >
                  <Info size={15} className="text-blue-200" />
                  About NSU
                </button>
              </div>
            </div>

            {conversations.length > 0 && (
              <div>
                <div className="flex items-center justify-between px-2.5 pb-1">
                  <span className="text-[10px] uppercase tracking-wider text-blue-200/60">Recent Chats</span>
                  <button
                    onClick={handleHomeOrNewChat}
                    className="text-[10px] text-sky-300 hover:text-white flex items-center gap-0.5"
                  >
                    <Plus size={10} /> New
                  </button>
                </div>
                <div className="space-y-0.5">
                  {conversations.slice(0, 4).map((conv) => (
                    <div
                      key={conv.id}
                      className={cn(
                        "group flex items-center gap-1 rounded-lg transition-colors",
                        conv.id === activeConversationId
                          ? "bg-white/15 text-white font-medium"
                          : "text-blue-100/75 hover:bg-white/10"
                      )}
                    >
                      <button
                        onClick={() => {
                          setActiveConversation(conv.id);
                          setActiveSection("history");
                          if (window.innerWidth < 768) setSidebarOpen(false);
                        }}
                        className="flex-1 min-w-0 text-left px-3 py-1.5 text-xs truncate"
                      >
                        {truncateText(conv.title, 24)}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteChat(conv.id);
                        }}
                        className="p-1.5 mr-1 rounded-md text-blue-200/70 hover:text-red-300 hover:bg-red-500/20 md:opacity-0 md:group-hover:opacity-100 transition-opacity flex-shrink-0"
                        title="Delete chat"
                        aria-label={`Delete ${conv.title}`}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Chat History view */}
        {activeSection === "history" && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="px-3 pb-2 flex items-center gap-1.5">
              <div className="flex-1 min-w-0 flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white/10">
                <Search size={13} className="text-blue-200/70 flex-shrink-0" />
                <input
                  className="flex-1 min-w-0 bg-transparent text-xs text-white placeholder:text-blue-200/60 outline-none"
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <button
                onClick={handleHomeOrNewChat}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition-colors flex-shrink-0"
                title="New Chat"
                aria-label="New Chat"
              >
                <Plus size={14} />
              </button>
              {conversations.length > 0 && (
                <button
                  onClick={handleClearAllHistory}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-red-500/25 text-blue-200 hover:text-red-300 transition-colors flex-shrink-0"
                  title="Delete all chats"
                  aria-label="Delete all chats"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-2 space-y-0.5">
              {filteredConversations.length === 0 ? (
                <div className="text-center text-blue-200/60 text-xs py-6">
                  {searchQuery ? "No conversations found" : "No recent conversations"}
                </div>
              ) : (
                filteredConversations.map((conv) => (
                  <div
                    key={conv.id}
                    className={cn(
                      "group relative flex items-center rounded-xl px-2.5 py-2 cursor-pointer transition-colors",
                      conv.id === activeConversationId
                        ? "bg-white/15"
                        : "hover:bg-white/10"
                    )}
                    onClick={() => {
                      setActiveConversation(conv.id);
                      if (window.innerWidth < 768) setSidebarOpen(false);
                    }}
                  >
                    {renamingId === conv.id ? (
                      <input
                        autoFocus
                        className="flex-1 bg-transparent text-xs text-white outline-none border-b border-sky-400"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={() => handleRenameSubmit(conv.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleRenameSubmit(conv.id);
                          if (e.key === "Escape") setRenamingId(null);
                        }}
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs text-white truncate leading-relaxed">
                            {truncateText(conv.title, 28)}
                          </div>
                          <div className="text-[10px] text-blue-200/60">
                            {formatTime(conv.updatedAt)}
                          </div>
                        </div>
                        <div className="flex items-center gap-0.5 ml-1 flex-shrink-0 opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100 transition-opacity">
                          <button
                            className="p-1.5 rounded-md hover:bg-white/15 text-blue-200 hover:text-white"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRenameStart(conv.id, conv.title);
                            }}
                            title="Rename chat"
                            aria-label="Rename conversation"
                          >
                            <Pencil size={12} />
                          </button>
                          <button
                            className="p-1.5 rounded-md hover:bg-red-500/25 text-blue-200 hover:text-red-300"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteChat(conv.id);
                            }}
                            title="Delete chat"
                            aria-label="Delete conversation"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Study Mode view */}
        {activeSection === "study" && (
          <div className="flex-1 overflow-y-auto px-3 space-y-3">
            <button
              onClick={() => setStudyMode(!studyMode)}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors",
                studyMode
                  ? "bg-sky-400/20 text-sky-200 border border-sky-400/30"
                  : "bg-white/10 text-blue-100"
              )}
            >
              <span className="flex items-center gap-2">
                <BookOpen size={13} />
                Tutor Mode
              </span>
              <span>{studyMode ? "ON" : "OFF"}</span>
            </button>

            <div className="text-[10px] uppercase tracking-wider text-blue-200/60 px-1 pt-1">
              Quick Study Starters
            </div>
            <div className="space-y-1.5">
              {STUDY_TOPICS.map((t) => (
                <button
                  key={t.label}
                  onClick={() => handleStudyTopicClick(t.label)}
                  className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-white/10 transition-colors"
                >
                  <div className="text-xs font-medium text-white flex items-center gap-1.5">
                    <Sparkles size={11} className="text-sky-300" />
                    {t.label}
                  </div>
                  <div className="text-[10px] text-blue-200/70 mt-0.5 pl-4">{t.desc}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* NSU Knowledge view */}
        {activeSection === "knowledge" && (
          <div className="flex-1 overflow-y-auto px-3 space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] uppercase tracking-wider text-blue-200/70">
                Indexed Sources ({knowledgeDocs.length})
              </span>
              <Link href="/admin" className="text-[10px] text-sky-300 hover:underline flex items-center gap-1">
                Manage <ExternalLink size={9} />
              </Link>
            </div>

            {loadingDocs ? (
              <div className="text-xs text-blue-200/70 py-4 text-center">Loading sources...</div>
            ) : knowledgeDocs.length === 0 ? (
              <div className="text-xs text-blue-200/70 py-4 px-2 text-center space-y-2">
                <p>No NSU knowledge documents indexed yet.</p>
                <Link href="/admin" className="inline-block text-sky-300 hover:underline">
                  Add sources in Admin Panel →
                </Link>
              </div>
            ) : (
              <div className="space-y-1.5">
                {knowledgeDocs.map((doc) => (
                  <div key={doc.id} className="px-2.5 py-2 rounded-xl bg-white/10 text-xs">
                    <div className="text-white font-medium truncate">{doc.title}</div>
                    <div className="flex items-center justify-between text-[10px] text-blue-200/70 mt-0.5">
                      <span>{doc.category}</span>
                      <span>{doc.chunk_count} chunks</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Settings view */}
        {activeSection === "settings" && (
          <div className="flex-1 overflow-y-auto px-3 space-y-4">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-blue-200/70 mb-2 px-1">Language</div>
              <div className="grid grid-cols-2 gap-1.5">
                {LANGUAGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setLanguage(opt.value)}
                    className={cn(
                      "flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors",
                      language === opt.value
                        ? "bg-sky-400/25 text-sky-200 border border-sky-400/30"
                        : "text-blue-100 hover:bg-white/10"
                    )}
                  >
                    <span>{opt.flag}</span>
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-blue-200/70 mb-2 px-1">Appearance</div>
              <button
                onClick={cycleTheme}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-blue-100 bg-white/10 hover:bg-white/15 transition-colors"
              >
                <ThemeIcon size={13} />
                Theme: {currentTheme === "system" ? "System" : currentTheme === "dark" ? "Dark" : "Light"}
              </button>
            </div>
            <div className="pt-2 border-t border-white/10 space-y-1.5">
              <Link
                href="/admin"
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-blue-100 hover:bg-white/10 transition-colors"
              >
                <ShieldCheck size={13} />
                Knowledge Admin Panel
              </Link>
              <button
                onClick={handleClearAllHistory}
                disabled={conversations.length === 0}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-red-300 hover:bg-red-500/15 disabled:opacity-40 transition-colors"
              >
                <Trash2 size={13} />
                Clear All History
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Support Card ("Need help? We're here for you!") matching reference */}
      <div className="relative z-10 px-3 pt-2 pb-2">
        <button
          onClick={() =>
            handleQuickPrompt("How can I contact NSU offices, registrar, financial aid, or IT helpdesk?")
          }
          className="w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 transition-colors text-left group"
        >
          <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0 text-sky-300">
            <Headphones size={16} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-white">Need help?</div>
            <div className="text-[10px] text-blue-200/75">We&apos;re here for you!</div>
          </div>
          <span className="w-6 h-6 rounded-full bg-white/10 group-hover:bg-white/20 flex items-center justify-center text-white flex-shrink-0 transition-colors">
            <ChevronRight size={12} />
          </span>
        </button>
      </div>

      {/* Bottom Status + Theme + Settings bar matching reference */}
      <div className="relative z-10 px-4 py-3 border-t border-white/10 flex items-center justify-between">
        <div
          className="flex items-center gap-2 text-xs text-blue-100/90"
          title={health?.ollama_connected ? "AI Connected" : health?.message || "AI Disconnected"}
        >
          <span
            className={cn(
              "w-2 h-2 rounded-full",
              health?.ollama_connected ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.7)]" : "bg-red-400"
            )}
          />
          <span>{health?.ollama_connected ? "Online" : "Offline"}</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={cycleTheme}
            className="p-1.5 rounded-lg hover:bg-white/10 text-blue-200 hover:text-white transition-colors"
            title={`Theme: ${currentTheme}`}
            aria-label="Toggle theme"
          >
            <ThemeIcon size={15} />
          </button>
          <button
            onClick={() => setActiveSection(activeSection === "settings" ? "home" : "settings")}
            className={cn(
              "p-1.5 rounded-lg transition-colors",
              activeSection === "settings"
                ? "bg-white/20 text-white"
                : "hover:bg-white/10 text-blue-200 hover:text-white"
            )}
            title="Settings"
            aria-label="Settings"
          >
            <Settings size={15} />
          </button>
        </div>
      </div>
    </aside>
  );
}

function SidebarNavItem({
  icon,
  label,
  active,
  badge,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  badge?: string;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-medium transition-all text-left",
        active
          ? "bg-gradient-to-r from-[#1A6AC8]/85 to-[#12458C]/65 text-white shadow-sm border border-sky-400/20"
          : "text-blue-100/85 hover:bg-white/10 hover:text-white"
      )}
    >
      <span className={cn(active ? "text-white" : "text-blue-200/85")}>{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {badge && (
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-400/20 text-sky-200 border border-sky-300/25 font-medium">
          {badge}
        </span>
      )}
    </button>
  );
}
