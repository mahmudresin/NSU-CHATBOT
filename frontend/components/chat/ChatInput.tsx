"use client";

import React, { useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, StopCircle, Paperclip, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import type { Language } from "@/types";

interface ChatInputProps {
  onSend: (content: string) => void;
  isGenerating: boolean;
  onStop: () => void;
}

const LANG_OPTIONS: { value: Language; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "en", label: "English" },
  { value: "bn", label: "বাংলা" },
  { value: "banglish", label: "Banglish" },
];

export function ChatInput({ onSend, isGenerating, onStop }: ChatInputProps) {
  const { language, setLanguage } = useAppStore();
  const [value, setValue] = useState("");
  const [showLangMenu, setShowLangMenu] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (detail) {
        setValue(detail);
        textareaRef.current?.focus();
      }
    };
    window.addEventListener("nsu-ai-prefill", handler);
    return () => window.removeEventListener("nsu-ai-prefill", handler);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = useCallback(() => {
    if (!value.trim() || isGenerating) return;
    onSend(value.trim());
    setValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }, [value, isGenerating, onSend]);

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value);
    const ta = e.target;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 180)}px`;
  };

  const activeLangLabel = LANG_OPTIONS.find((o) => o.value === language)?.label ?? "Auto";

  return (
    <div className="relative z-20 px-3 sm:px-8 pt-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex-shrink-0">
      <div className="max-w-4xl mx-auto">
        {/* Language selector bar */}
        <div className="flex items-center justify-center sm:justify-end gap-1.5 mb-1.5 sm:mb-2 px-1">
          <div className="inline-flex items-center gap-0.5 sm:gap-1 max-w-full overflow-x-auto bg-white/85 dark:bg-card border border-[#DCE8FA] dark:border-border rounded-full px-1.5 py-0.5 shadow-sm">
            <Globe size={11} className="text-[#5B7299] dark:text-muted-foreground ml-1 flex-shrink-0" />
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setLanguage(opt.value)}
                className={cn(
                  "text-[11px] px-2 sm:px-2.5 py-0.5 rounded-full whitespace-nowrap transition-colors",
                  language === opt.value
                    ? "bg-[#0B2259] text-white font-medium"
                    : "text-[#5B7299] dark:text-muted-foreground hover:text-[#0E245E] dark:hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Floating Pill Input matching reference */}
        <div className="relative flex items-center gap-1.5 sm:gap-2 rounded-[26px] border border-[#DCE8FA] dark:border-border bg-white dark:bg-card pl-2 sm:pl-4 pr-1.5 sm:pr-2 py-1 sm:py-1.5 shadow-[0_8px_28px_rgba(14,36,94,0.08)] focus-within:border-[#1689D8] focus-within:shadow-[0_10px_32px_rgba(22,137,216,0.14)] transition-all">
          <button
            type="button"
            onClick={() => setShowLangMenu(!showLangMenu)}
            title={`Language: ${activeLangLabel}`}
            aria-label="Knowledge Admin shortcut"
            className={cn(
              "p-1.5 sm:p-2 rounded-full transition-colors flex-shrink-0",
              showLangMenu
                ? "bg-[#EEF4FE] text-[#0E245E] dark:bg-muted dark:text-foreground"
                : "text-[#5B7299] hover:text-[#0E245E] hover:bg-[#EEF4FE] dark:text-muted-foreground dark:hover:bg-muted"
            )}
          >
            <Paperclip size={17} />
          </button>

          {showLangMenu && (
            <div className="absolute bottom-14 left-2 z-40 rounded-xl bg-white dark:bg-card border border-[#DCE8FA] dark:border-border shadow-lg p-2.5 text-xs w-56 max-w-[calc(100vw-2rem)]">
              <div className="font-semibold text-[#0E245E] dark:text-foreground mb-1">Need to add a PDF or URL?</div>
              <p className="text-[11px] text-[#5B7299] dark:text-muted-foreground mb-2">
                Upload documents to the NSU Knowledge Base via the Admin Panel.
              </p>
              <a
                href="/admin"
                className="inline-flex items-center justify-center w-full py-1.5 rounded-lg bg-[#0B2259] text-white font-medium hover:bg-[#163A8A] transition-colors"
              >
                Open Knowledge Admin
              </a>
            </div>
          )}

          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="Ask about NSU or your studies..."
            rows={1}
            className={cn(
              "flex-1 min-w-0 resize-none bg-transparent py-2 text-base sm:text-sm text-[#0E245E] dark:text-foreground",
              "placeholder:text-[#7E92B5] dark:placeholder:text-muted-foreground outline-none",
              "max-h-[150px] sm:max-h-[180px] leading-snug sm:leading-relaxed"
            )}
            style={{ scrollbarWidth: "thin" }}
          />

          <AnimatePresence mode="wait">
            {isGenerating ? (
              <motion.button
                key="stop"
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.85, opacity: 0 }}
                onClick={onStop}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-red-500 text-white hover:bg-red-600 flex items-center justify-center shadow-sm transition-colors flex-shrink-0"
                title="Stop generating"
              >
                <StopCircle size={17} />
              </motion.button>
            ) : (
              <motion.button
                key="send"
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.85, opacity: 0 }}
                onClick={handleSend}
                disabled={!value.trim()}
                className={cn(
                  "w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all flex-shrink-0",
                  value.trim()
                    ? "bg-[#0B2259] text-white hover:bg-[#163A8A] shadow-md hover:scale-105"
                    : "bg-[#0B2259]/90 text-white/90 hover:bg-[#0B2259] opacity-85 cursor-not-allowed"
                )}
                title="Send (Enter)"
              >
                <Send size={15} className="-ml-0.5" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Motto + Disclaimer */}
        <div className="mt-2 sm:mt-3 flex items-center justify-center gap-3 text-[10px] sm:text-[11px] text-[#334B77] dark:text-muted-foreground">
          <span className="hidden sm:inline-block w-16 h-px bg-[#CBD8EE] dark:bg-border" />
          <span className="text-center truncate max-w-full">
            <strong className="font-semibold text-[#0E245E] dark:text-foreground">North South University</strong>
            <span className="mx-1.5 text-[#1689D8]">•</span>
            <span className="italic">Knowledge Today, Leadership Tomorrow</span>
            <span className="hidden md:inline text-[#7E92B5] dark:text-muted-foreground/70">
              {" "}· Independent student project, not an official NSU service
            </span>
          </span>
          <span className="hidden sm:inline-block w-16 h-px bg-[#CBD8EE] dark:bg-border" />
        </div>
      </div>
    </div>
  );
}
