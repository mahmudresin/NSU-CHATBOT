"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Plus,
  MessageSquare,
  BookOpen,
  Database,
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
} from "lucide-react";
import { useTheme } from "next-themes";
import { useAppStore } from "@/lib/store";
import { getDocuments } from "@/lib/api";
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
    language,
    studyMode,
    health,
    setSidebarOpen,
    setActiveConversation,
    createConversation,
    deleteConversation,
    renameConversation,
    setLanguage,
    setStudyMode,
  } = useAppStore();

  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [activeSection, setActiveSection] = useState<"chat" | "study" | "knowledge" | "settings">("chat");
  const [knowledgeDocs, setKnowledgeDocs] = useState<Document[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);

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

  const handleNewChat = () => {
    const id = createConversation();
    setActiveConversation(id);
    setActiveSection("chat");
    if (window.innerWidth < 768) setSidebarOpen(false);
  };

  const handleStudyTopicClick = (topic: string) => {
    setStudyMode(true);
    const id = createConversation();
    setActiveConversation(id);
    setActiveSection("chat");
    window.dispatchEvent(
      new CustomEvent("nsu-ai-prefill", {
        detail: `In Study Mode, help me learn ${topic} with a clear introduction, real-life analogy, and a practice question.`,
      })
    );
    if (window.innerWidth < 768) setSidebarOpen(false);
  };

  const handleClearAllHistory = () => {
    if (conversations.length === 0) return;
    if (!confirm("Clear all conversation history from this browser?")) return;
    conversations.forEach((c) => deleteConversation(c.id));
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
    <aside className="sidebar w-[260px] h-full flex flex-col select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-[hsl(var(--sidebar-border))]">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="relative w-8 h-8 flex-shrink-0 rounded-md bg-white/95 p-0.5">
            <Image
              src="/brand/nsu-logo.png"
              alt="NSU Logo"
              fill
              className="object-contain"
              priority
            />
          </div>
          <div>
            <div className="text-sm font-semibold text-[hsl(var(--sidebar-fg))] group-hover:text-white leading-tight transition-colors">NSU Wingman</div>
            <div className="text-[10px] text-[hsl(var(--sidebar-muted))] leading-tight">Home · North South University</div>
          </div>
        </Link>
        <button
          onClick={() => setSidebarOpen(false)}
          className="md:hidden p-1.5 rounded hover:bg-[hsl(var(--sidebar-hover))] text-[hsl(var(--sidebar-muted))] transition-colors"
          aria-label="Close sidebar"
        >
          <X size={16} />
        </button>
      </div>

      {/* New Chat Button */}
      <div className="px-3 pt-3 pb-2">
        <button
          onClick={handleNewChat}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors bg-[hsl(var(--sidebar-active)/0.15)] hover:bg-[hsl(var(--sidebar-active)/0.25)] text-[hsl(var(--sidebar-active))]"
        >
          <Plus size={16} />
          New Chat
        </button>
      </div>

      {/* Nav Sections */}
      <div className="px-3 pb-2 flex flex-col gap-0.5">
        <SidebarNavItem
          icon={<MessageSquare size={15} />}
          label="Chat History"
          active={activeSection === "chat"}
          onClick={() => setActiveSection("chat")}
        />
        <SidebarNavItem
          icon={<GraduationCap size={15} />}
          label="Study Mode"
          active={activeSection === "study"}
          badge={studyMode ? "On" : undefined}
          onClick={() => setActiveSection(activeSection === "study" ? "chat" : "study")}
        />
        <SidebarNavItem
          icon={<Database size={15} />}
          label="NSU Knowledge"
          active={activeSection === "knowledge"}
          onClick={() => setActiveSection(activeSection === "knowledge" ? "chat" : "knowledge")}
        />
      </div>

      <div className="mx-3 border-t border-[hsl(var(--sidebar-border))]" />

      {/* Conversation list */}
      {activeSection === "chat" && (
        <div className="flex-1 flex flex-col min-h-0 mt-2">
          <div className="px-3 pb-2">
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-[hsl(var(--sidebar-hover))]">
              <Search size={13} className="text-[hsl(var(--sidebar-muted))]" />
              <input
                className="flex-1 bg-transparent text-xs text-[hsl(var(--sidebar-fg))] placeholder:text-[hsl(var(--sidebar-muted))] outline-none"
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-0.5">
            {filteredConversations.length === 0 ? (
              <div className="text-center text-[hsl(var(--sidebar-muted))] text-xs py-6">
                {searchQuery ? "No conversations found" : "No recent conversations"}
              </div>
            ) : (
              filteredConversations.map((conv) => (
                <div
                  key={conv.id}
                  className={cn(
                    "group relative flex items-center rounded-md px-2.5 py-2 cursor-pointer transition-colors",
                    conv.id === activeConversationId
                      ? "bg-[hsl(var(--sidebar-hover))]"
                      : "hover:bg-[hsl(var(--sidebar-hover)/0.6)]"
                  )}
                  onClick={() => {
                    setActiveConversation(conv.id);
                    setActiveSection("chat");
                    if (window.innerWidth < 768) setSidebarOpen(false);
                  }}
                >
                  {renamingId === conv.id ? (
                    <input
                      autoFocus
                      className="flex-1 bg-transparent text-xs text-[hsl(var(--sidebar-fg))] outline-none border-b border-[hsl(var(--sidebar-active))]"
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
                      <MessageSquare size={12} className="text-[hsl(var(--sidebar-muted))] flex-shrink-0 mr-2" />
                      <div className="flex-1 min-w-0">
                        <div className="text-xs text-[hsl(var(--sidebar-fg))] truncate leading-relaxed">
                          {truncateText(conv.title, 30)}
                        </div>
                        <div className="text-[10px] text-[hsl(var(--sidebar-muted))]">
                          {formatTime(conv.updatedAt)}
                        </div>
                      </div>
                      <div className="hidden group-hover:flex items-center gap-1 ml-1">
                        <button
                          className="p-1 rounded hover:bg-[hsl(var(--sidebar-hover))] text-[hsl(var(--sidebar-muted))] hover:text-[hsl(var(--sidebar-fg))]"
                          onClick={(e) => { e.stopPropagation(); handleRenameStart(conv.id, conv.title); }}
                          aria-label="Rename conversation"
                        >
                          <Pencil size={11} />
                        </button>
                        <button
                          className="p-1 rounded hover:bg-destructive/20 text-[hsl(var(--sidebar-muted))] hover:text-destructive"
                          onClick={(e) => { e.stopPropagation(); deleteConversation(conv.id); }}
                          aria-label="Delete conversation"
                        >
                          <Trash2 size={11} />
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

      {/* Study Mode section */}
      {activeSection === "study" && (
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
          <button
            onClick={() => setStudyMode(!studyMode)}
            className={cn(
              "w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-colors",
              studyMode
                ? "bg-[hsl(var(--sidebar-active)/0.2)] text-[hsl(var(--sidebar-active))]"
                : "bg-[hsl(var(--sidebar-hover))] text-[hsl(var(--sidebar-fg))]"
            )}
          >
            <span className="flex items-center gap-2">
              <BookOpen size={13} />
              Tutor Mode
            </span>
            <span>{studyMode ? "ON" : "OFF"}</span>
          </button>

          <div className="text-[10px] uppercase tracking-wider text-[hsl(var(--sidebar-muted))] px-1 pt-1">
            Quick Study Starters
          </div>
          <div className="space-y-1.5">
            {STUDY_TOPICS.map((t) => (
              <button
                key={t.label}
                onClick={() => handleStudyTopicClick(t.label)}
                className="w-full text-left px-2.5 py-2 rounded-md hover:bg-[hsl(var(--sidebar-hover))] transition-colors"
              >
                <div className="text-xs font-medium text-[hsl(var(--sidebar-fg))] flex items-center gap-1.5">
                  <Sparkles size={11} className="text-[hsl(var(--sidebar-active))]" />
                  {t.label}
                </div>
                <div className="text-[10px] text-[hsl(var(--sidebar-muted))] mt-0.5 pl-4">
                  {t.desc}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* NSU Knowledge section */}
      {activeSection === "knowledge" && (
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] uppercase tracking-wider text-[hsl(var(--sidebar-muted))]">
              Indexed Sources ({knowledgeDocs.length})
            </span>
            <Link
              href="/admin"
              className="text-[10px] text-[hsl(var(--sidebar-active))] hover:underline flex items-center gap-1"
            >
              Manage <ExternalLink size={9} />
            </Link>
          </div>

          {loadingDocs ? (
            <div className="text-xs text-[hsl(var(--sidebar-muted))] py-4 text-center">Loading sources...</div>
          ) : knowledgeDocs.length === 0 ? (
            <div className="text-xs text-[hsl(var(--sidebar-muted))] py-4 px-2 text-center space-y-2">
              <p>No NSU knowledge documents indexed yet.</p>
              <Link
                href="/admin"
                className="inline-block text-[hsl(var(--sidebar-active))] hover:underline"
              >
                Add sources in Admin Panel →
              </Link>
            </div>
          ) : (
            <div className="space-y-1.5">
              {knowledgeDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="px-2.5 py-2 rounded-md bg-[hsl(var(--sidebar-hover)/0.5)] text-xs"
                >
                  <div className="text-[hsl(var(--sidebar-fg))] font-medium truncate">{doc.title}</div>
                  <div className="flex items-center justify-between text-[10px] text-[hsl(var(--sidebar-muted))] mt-0.5">
                    <span>{doc.category}</span>
                    <span>{doc.chunk_count} chunks</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Settings section */}
      {activeSection === "settings" && (
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[hsl(var(--sidebar-muted))] mb-2 px-1">Language</div>
            <div className="grid grid-cols-2 gap-1.5">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setLanguage(opt.value)}
                  className={cn(
                    "flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs transition-colors",
                    language === opt.value
                      ? "bg-[hsl(var(--sidebar-active)/0.2)] text-[hsl(var(--sidebar-active))]"
                      : "text-[hsl(var(--sidebar-fg))] hover:bg-[hsl(var(--sidebar-hover))]"
                  )}
                >
                  <span>{opt.flag}</span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[hsl(var(--sidebar-muted))] mb-2 px-1">Study Mode</div>
            <button
              onClick={() => setStudyMode(!studyMode)}
              className={cn(
                "w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs transition-colors",
                studyMode
                  ? "bg-[hsl(var(--sidebar-active)/0.2)] text-[hsl(var(--sidebar-active))]"
                  : "text-[hsl(var(--sidebar-fg))] hover:bg-[hsl(var(--sidebar-hover))]"
              )}
            >
              <BookOpen size={13} />
              {studyMode ? "Study Mode: ON" : "Study Mode: OFF"}
            </button>
          </div>
          <div className="pt-2 border-t border-[hsl(var(--sidebar-border))] space-y-1.5">
            <Link
              href="/admin"
              className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs text-[hsl(var(--sidebar-fg))] hover:bg-[hsl(var(--sidebar-hover))] transition-colors"
            >
              <ShieldCheck size={13} />
              Knowledge Admin Panel
            </Link>
            <button
              onClick={handleClearAllHistory}
              disabled={conversations.length === 0}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs text-red-400 hover:bg-destructive/15 disabled:opacity-40 transition-colors"
            >
              <Trash2 size={13} />
              Clear All History
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="px-3 pb-3 pt-2 border-t border-[hsl(var(--sidebar-border))] space-y-0.5">
        <SidebarNavItem
          icon={<Settings size={15} />}
          label="Settings"
          active={activeSection === "settings"}
          onClick={() => setActiveSection(activeSection === "settings" ? "chat" : "settings")}
        />
        <SidebarNavItem
          icon={<ThemeIcon size={15} />}
          label={`Theme: ${currentTheme === "system" ? "System" : currentTheme === "dark" ? "Dark" : "Light"}`}
          onClick={cycleTheme}
        />
        {health && (
          <div
            className="flex items-center gap-2 px-3 py-2 text-xs text-[hsl(var(--sidebar-muted))]"
            title={health.message || (health.ollama_connected ? `Connected (${health.ollama_mode})` : "Disconnected")}
          >
            <div className={cn(
              "w-1.5 h-1.5 rounded-full flex-shrink-0",
              health.ollama_connected ? "bg-green-500" : "bg-red-500"
            )} />
            <span className="truncate">
              {health.ollama_connected ? `${health.model}` : "Ollama Offline"}
            </span>
          </div>
        )}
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
        "sidebar-item w-full text-left",
        active && "active"
      )}
    >
      {icon}
      <span className="flex-1 truncate">{label}</span>
      {badge && (
        <span className="text-[9px] px-1.5 py-0.5 rounded bg-[hsl(var(--sidebar-active)/0.2)] text-[hsl(var(--sidebar-active))] font-medium">
          {badge}
        </span>
      )}
    </button>
  );
}
