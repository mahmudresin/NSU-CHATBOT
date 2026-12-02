"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Menu,
  GraduationCap,
  Eraser,
  Search,
  ChevronDown,
  ShieldCheck,
  Home,
  Trash2,
  Plus,
} from "lucide-react";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

export function TopBar() {
  const {
    sidebarOpen,
    setSidebarOpen,
    studyMode,
    setStudyMode,
    activeConversation,
    createConversation,
    deleteConversation,
    clearConversation,
    health,
  } = useAppStore();
  const conv = activeConversation();
  const [searchText, setSearchText] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [menuOpen]);

  const handleClear = () => {
    if (!conv || conv.messages.length === 0) return;
    clearConversation(conv.id);
    setMenuOpen(false);
    toast({ title: "Conversation cleared" });
  };

  const handleDeleteCurrentChat = () => {
    if (!conv) return;
    if (conv.messages.length > 0 && !confirm("Delete this chat conversation?")) return;
    deleteConversation(conv.id);
    setMenuOpen(false);
    toast({ title: "Chat deleted" });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchText.trim();
    if (!q) return;
    window.dispatchEvent(new CustomEvent("nsu-ai-send", { detail: q }));
    setSearchText("");
    inputRef.current?.blur();
  };

  return (
    <header className="relative z-20 flex items-center gap-1.5 sm:gap-3 px-2.5 sm:px-6 py-2 sm:py-3 flex-shrink-0 bg-white/55 dark:bg-card/70 backdrop-blur-md border-b border-[#DCE8FA]/70 dark:border-border">
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="p-2 rounded-xl hover:bg-[#E7F0FD] dark:hover:bg-muted transition-colors text-[#0E245E] dark:text-foreground flex-shrink-0"
        aria-label="Toggle sidebar"
      >
        <Menu size={18} />
      </button>

      {/* Search pill matching reference */}
      <form
        onSubmit={handleSearchSubmit}
        className="flex-1 min-w-0 max-w-md flex items-center gap-1.5 sm:gap-2.5 bg-white/95 dark:bg-background border border-[#DCE8FA] dark:border-border rounded-full px-2.5 sm:px-3.5 py-1.5 shadow-[0_2px_10px_rgba(14,36,94,0.04)] focus-within:border-[#1689D8] transition-colors"
      >
        <Search size={14} className="text-[#5B7299] dark:text-muted-foreground flex-shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Search NSU..."
          className="flex-1 bg-transparent text-xs sm:text-sm text-[#0E245E] dark:text-foreground placeholder:text-[#7E92B5] dark:placeholder:text-muted-foreground outline-none min-w-0"
        />
        <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 text-[10px] font-medium text-[#5B7299] dark:text-muted-foreground bg-[#EEF4FE] dark:bg-muted border border-[#DCE8FA] dark:border-border rounded-md flex-shrink-0">
          Ctrl + K
        </kbd>
      </form>

      {/* Active chat indicator on wider screens */}
      {conv && conv.messages.length > 0 && (
        <div className="hidden xl:flex items-center gap-2 min-w-0 max-w-[200px] px-2">
          <span className="text-xs font-medium text-[#475E87] dark:text-muted-foreground truncate">
            {conv.title}
          </span>
        </div>
      )}

      <div className="ml-auto flex items-center gap-1 sm:gap-2 flex-shrink-0">
        {conv && conv.messages.length > 0 && (
          <>
            <button
              onClick={handleClear}
              className="hidden sm:inline-flex p-2 rounded-full hover:bg-[#E7F0FD] dark:hover:bg-muted text-[#5B7299] hover:text-[#0E245E] dark:text-muted-foreground transition-colors"
              title="Clear messages"
              aria-label="Clear conversation"
            >
              <Eraser size={15} />
            </button>
            <button
              onClick={handleDeleteCurrentChat}
              className="p-2 rounded-full hover:bg-red-50 dark:hover:bg-red-950/30 text-[#5B7299] hover:text-red-600 dark:text-muted-foreground transition-colors"
              title="Delete chat"
              aria-label="Delete current chat"
            >
              <Trash2 size={15} />
            </button>
          </>
        )}

        {/* Study Mode pill matching reference */}
        <button
          onClick={() => setStudyMode(!studyMode)}
          className={cn(
            "flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all shadow-sm",
            studyMode
              ? "bg-white dark:bg-primary/15 border-[#B7D4FB] dark:border-primary/40 text-[#0E245E] dark:text-primary"
              : "bg-white/80 dark:bg-muted border-[#DCE8FA] dark:border-border text-[#5B7299] dark:text-muted-foreground hover:text-[#0E245E]"
          )}
          title="Toggle Study Mode"
        >
          <GraduationCap size={14} className="text-[#0E245E] dark:text-primary" />
          <span className="hidden sm:inline">Study Mode</span>
          <span
            className={cn(
              "w-2 h-2 rounded-full transition-colors",
              studyMode ? "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.7)]" : "bg-slate-300 dark:bg-slate-600"
            )}
          />
        </button>

        {/* Quick menu pill with NSU logo */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-1 pl-0.5 pr-1 sm:pr-2 py-0.5 sm:py-1 rounded-full hover:bg-white/80 dark:hover:bg-muted transition-colors"
            title={health?.ollama_connected ? "AI Connected" : "AI Disconnected"}
            aria-label="Open menu"
          >
            <span className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-white border border-[#DCE8FA] dark:border-border flex items-center justify-center overflow-hidden shadow-sm">
              <Image
                src="/brand/nsu-logo.png"
                alt="NSU"
                fill
                className="object-contain p-0.5"
              />
            </span>
            <ChevronDown size={13} className="text-[#475E87] dark:text-muted-foreground" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-1.5 w-48 rounded-xl bg-white dark:bg-card border border-[#DCE8FA] dark:border-border shadow-lg py-1.5 z-50 text-xs">
              <button
                onClick={() => {
                  createConversation();
                  setMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3.5 py-2 text-[#0E245E] dark:text-foreground hover:bg-[#EEF4FE] dark:hover:bg-muted transition-colors text-left"
              >
                <Plus size={13} />
                New Chat
              </button>
              {conv && conv.messages.length > 0 && (
                <>
                  <button
                    onClick={handleClear}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-[#0E245E] dark:text-foreground hover:bg-[#EEF4FE] dark:hover:bg-muted transition-colors text-left sm:hidden"
                  >
                    <Eraser size={13} />
                    Clear Messages
                  </button>
                  <button
                    onClick={handleDeleteCurrentChat}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors text-left"
                  >
                    <Trash2 size={13} />
                    Delete This Chat
                  </button>
                </>
              )}
              <Link
                href="/"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 px-3.5 py-2 text-[#0E245E] dark:text-foreground hover:bg-[#EEF4FE] dark:hover:bg-muted transition-colors"
              >
                <Home size={13} />
                Landing Page
              </Link>
              <Link
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 px-3.5 py-2 text-[#0E245E] dark:text-foreground hover:bg-[#EEF4FE] dark:hover:bg-muted transition-colors"
              >
                <ShieldCheck size={13} />
                Knowledge Admin
              </Link>
              <div className="my-1 border-t border-[#EEF4FE] dark:border-border" />
              <div className="px-3.5 py-1.5 flex items-center gap-2 text-[11px] text-[#5B7299] dark:text-muted-foreground">
                <span
                  className={cn(
                    "w-2 h-2 rounded-full",
                    health?.ollama_connected ? "bg-emerald-500" : "bg-red-500"
                  )}
                />
                {health?.ollama_connected ? "Online" : "Offline"}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
