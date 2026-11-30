"use client";

import React, { useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, StopCircle, Paperclip, Globe, GraduationCap } from "lucide-react";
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
  const { language, setLanguage, studyMode, setStudyMode } = useAppStore();
  const [value, setValue] = useState("");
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
    // Auto-resize
    const ta = e.target;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`;
  };

  return (
    <div className="input-glass border-t border-border px-3 py-3 flex-shrink-0">
      {/* Disclaimer */}
      <div className="text-center text-[10px] text-muted-foreground/60 mb-2 px-4 hidden sm:block">
        NSU AI is an independent student project, not an official North South University service.
        Always verify important information from official NSU sources.
      </div>

      <div className="max-w-3xl mx-auto">
        {/* Options row */}
        <div className="flex items-center gap-2 mb-2 px-1">
          {/* Language selector */}
          <div className="flex items-center gap-1 bg-muted rounded-full px-1 py-0.5">
            <Globe size={12} className="text-muted-foreground ml-1" />
            {LANG_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setLanguage(opt.value)}
                className={cn(
                  "text-xs px-2 py-0.5 rounded-full transition-colors",
                  language === opt.value
                    ? "bg-background text-foreground shadow-sm font-medium"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Study mode toggle */}
          <button
            onClick={() => setStudyMode(!studyMode)}
            className={cn(
              "flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border transition-colors",
              studyMode
                ? "bg-primary/10 border-primary/30 text-primary"
                : "border-border text-muted-foreground hover:text-foreground"
            )}
          >
            <GraduationCap size={11} />
            {studyMode ? "Study On" : "Study"}
          </button>
        </div>

        {/* Input box */}
        <div className={cn(
          "flex items-end gap-2 rounded-xl border bg-background shadow-soft transition-shadow",
          "focus-within:shadow-elevated focus-within:border-primary/40"
        )}>
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            placeholder="Ask anything about NSU or your studies..."
            rows={1}
            className={cn(
              "flex-1 resize-none bg-transparent px-4 py-3 text-sm text-foreground",
              "placeholder:text-muted-foreground outline-none",
              "max-h-[200px] leading-relaxed"
            )}
            style={{ scrollbarWidth: "thin" }}
          />

          <div className="flex items-center gap-1 pr-2 pb-2">
            <AnimatePresence mode="wait">
              {isGenerating ? (
                <motion.button
                  key="stop"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  onClick={onStop}
                  className="p-2 rounded-lg bg-red-50 dark:bg-red-950/30 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
                  title="Stop generating"
                >
                  <StopCircle size={18} />
                </motion.button>
              ) : (
                <motion.button
                  key="send"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  onClick={handleSend}
                  disabled={!value.trim()}
                  className={cn(
                    "p-2 rounded-lg transition-all",
                    value.trim()
                      ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                      : "bg-muted text-muted-foreground cursor-not-allowed"
                  )}
                  title="Send (Enter)"
                >
                  <Send size={16} />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="text-center text-[10px] text-muted-foreground/50 mt-1.5">
          Enter to send · Shift+Enter for new line
        </div>
      </div>
    </div>
  );
}
