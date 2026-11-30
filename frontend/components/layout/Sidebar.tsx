"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Plus,
  MessageSquare,
  BookOpen,
  Database,
  Settings,
  Sun,
  Moon,
  Monitor,
  ChevronRight,
  Trash2,
  Pencil,
  Search,
  GraduationCap,
  ShieldCheck,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useAppStore } from "@/lib/store";
import { cn, formatTime, truncateText } from "@/lib/utils";
import type { Language } from "@/types";

const LANGUAGE_OPTIONS: { value: Language; label: string; flag: string }[] = [
  { value: "auto", label: "Auto", flag: "🌐" },
  { value: "en", label: "English", flag: "🇬🇧" },
  { value: "bn", label: "বাংলা", flag: "🇧🇩" },
  { value: "banglish", label: "Banglish", flag: "✍️" },
];

export function Sidebar() {
  const {
    conversations,
    activeConversationId,
    sidebarOpen,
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
  const [searchQuery, setSearchQuery] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [activeSection, setActiveSection] = useState<"chat" | "study" | "knowledge" | "settings">("chat");

  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleNewChat = () => {
    const id = createConversation();
    setActiveConversation(id);
    setActiveSection("chat");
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

  const ThemeIcon = theme === "dark" ? Moon : theme === "system" ? Monitor : Sun;

  return (
    <aside className="sidebar w-[260px] h-full flex flex-col select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-[hsl(var(--sidebar-border))]">
        <div className="flex items-center gap-2.5">
          <div className="relative w-8 h-8 flex-shrink-0">
            <Image
              src="/brand/nsu-logo.png"
              alt="NSU Logo"
              fill
              className="object-contain"
              priority
            />
          </div>
          <div>
            <div className="text-sm font-semibold text-[hsl(var(--sidebar-fg))] leading-tight">NSU AI</div>
            <div className="text-[10px] text-[hsl(var(--sidebar-muted))] leading-tight">Wingman</div>
          </div>
        </div>
        <button
          onClick={() => setSidebarOpen(false)}
          className="md:hidden p-1.5 rounded hover:bg-[hsl(var(--sidebar-hover))] text-[hsl(var(--sidebar-muted))] transition-colors"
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
          label="Conversations"
          active={activeSection === "chat"}
          onClick={() => setActiveSection("chat")}
        />
        <SidebarNavItem
          icon={<GraduationCap size={15} />}
          label="Study Mode"
          active={activeSection === "study"}
          badge={studyMode ? "On" : undefined}
          onClick={() => { setActiveSection("study"); setStudyMode(!studyMode); }}
        />
        <SidebarNavItem
          icon={<Database size={15} />}
          label="NSU Knowledge"
          active={activeSection === "knowledge"}
          onClick={() => setActiveSection("knowledge")}
        />
      </div>

      <div className="mx-3 border-t border-[hsl(var(--sidebar-border))]" />

      {/* Conversation list */}
      {activeSection === "chat" && (
        <div className="flex-1 flex flex-col min-h-0 mt-2">
          {/* Search */}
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

          {/* Conversations scroll */}
          <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-0.5">
            {filteredConversations.length === 0 ? (
              <div className="text-center text-[hsl(var(--sidebar-muted))] text-xs py-6">
                {searchQuery ? "No conversations found" : "No conversations yet"}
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
                  onClick={() => { setActiveConversation(conv.id); setActiveSection("chat"); }}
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
                        >
                          <Pencil size={11} />
                        </button>
                        <button
                          className="p-1 rounded hover:bg-destructive/20 text-[hsl(var(--sidebar-muted))] hover:text-destructive"
                          onClick={(e) => { e.stopPropagation(); deleteConversation(conv.id); }}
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

      {/* Settings section */}
      {activeSection === "settings" && (
        <div className="flex-1 px-3 py-3 space-y-4">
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
        </div>
      )}

      {/* Spacer for non-chat sections */}
      {activeSection !== "chat" && <div className="flex-1" />}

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
          label={`Theme: ${theme === "system" ? "System" : theme === "dark" ? "Dark" : "Light"}`}
          onClick={cycleTheme}
        />
        {/* Connection indicator */}
        {health && (
          <div className="flex items-center gap-2 px-3 py-2 text-xs text-[hsl(var(--sidebar-muted))]">
            <div className={cn(
              "w-1.5 h-1.5 rounded-full",
              health.ollama_connected ? "bg-green-500" : "bg-red-500"
            )} />
            {health.ollama_connected ? `${health.model}` : "Disconnected"}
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
