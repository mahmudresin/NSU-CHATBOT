"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import {
  Copy,
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  CheckCheck,
  AlertCircle,
  ExternalLink,
  User,
} from "lucide-react";
import { cn, copyToClipboard, formatErrorMessage } from "@/lib/utils";
import { submitFeedback } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import { toast } from "@/hooks/use-toast";
import type { Message } from "@/types";

interface MessageBubbleProps {
  message: Message;
  conversationId: string;
  isLast: boolean;
  onRegenerate: () => void;
}

export function MessageBubble({ message, conversationId, isLast, onRegenerate }: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const { setMessageFeedback } = useAppStore();

  const isUser = message.role === "user";
  const isStreaming = message.isStreaming;

  const handleCopy = async () => {
    await copyToClipboard(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Copied to clipboard" });
  };

  const handleFeedback = async (rating: "up" | "down") => {
    if (message.feedback) return; // already rated
    setMessageFeedback(conversationId, message.id, rating);
    try {
      await submitFeedback(conversationId, message.id, rating);
      toast({ title: rating === "up" ? "👍 Thanks for the feedback!" : "👎 Feedback noted" });
    } catch {
      // silent fail
    }
  };

  return (
    <div className={cn("flex gap-2 sm:gap-3 min-w-0", isUser ? "flex-row-reverse" : "flex-row")}>
      {/* Avatar */}
      <div className="flex-shrink-0 mt-0.5">
        {isUser ? (
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-secondary flex items-center justify-center">
            <User size={14} className="text-muted-foreground" />
          </div>
        ) : (
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-white dark:bg-card border border-primary/20 flex items-center justify-center overflow-hidden shadow-sm p-1">
            <Image src="/brand/nsu-logo.png" alt="NSU AI" width={38} height={38} className="object-contain" />
          </div>
        )}
      </div>

      {/* Bubble */}
      <div className={cn("flex-1 min-w-0 max-w-[88%] sm:max-w-[85%]", isUser ? "items-end" : "items-start", "flex flex-col gap-1")}>
        {/* Label */}
        <div className={cn("text-xs text-muted-foreground px-1", isUser ? "text-right" : "text-left")}>
          {isUser ? "You" : "NSU AI"}
        </div>

        {/* Content */}
        <div
          className={cn(
            "max-w-full rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 text-sm leading-relaxed overflow-x-hidden",
            isUser
              ? "bg-primary text-primary-foreground rounded-tr-sm"
              : "bg-card border border-border rounded-tl-sm shadow-card w-full sm:w-auto"
          )}
        >
          {message.error ? (
            <div className="flex items-start gap-2.5 text-destructive">
              <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <div className="font-medium text-sm mb-1">Something went wrong</div>
                <div className="text-xs opacity-90 mb-2">{formatErrorMessage(message.error)}</div>
                {isLast && (
                  <button
                    onClick={onRegenerate}
                    className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md border border-destructive/30 hover:bg-destructive/10 transition-colors"
                  >
                    <RefreshCw size={11} />
                    Retry
                  </button>
                )}
              </div>
            </div>
          ) : isUser ? (
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          ) : isStreaming && !message.content ? (
            <TypingIndicator />
          ) : !message.content.trim() ? (
            <div className="flex items-start gap-2.5 text-destructive">
              <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <div className="font-medium text-sm mb-1">No response received</div>
                <div className="text-xs opacity-90 mb-2">
                  The backend did not return a reply. Check that the backend server is running and retry.
                </div>
                {isLast && (
                  <button
                    onClick={onRegenerate}
                    className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md border border-destructive/30 hover:bg-destructive/10 transition-colors"
                  >
                    <RefreshCw size={11} />
                    Retry
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="chat-message-content break-words overflow-x-auto">
              <ReactMarkdown
                remarkPlugins={[remarkGfm, remarkMath]}
                rehypePlugins={[rehypeKatex, rehypeHighlight]}
                components={{
                  // Custom code block with copy button
                  pre: ({ children }) => (
                    <div className="relative group/code">
                      <pre className="bg-navy-950 dark:bg-black/60 text-gray-100 rounded-lg p-3 sm:p-4 overflow-x-auto text-xs my-3">
                        {children}
                      </pre>
                    </div>
                  ),
                  table: ({ children }) => (
                    <div className="overflow-x-auto my-2">
                      <table className="min-w-full border-collapse text-xs sm:text-sm">{children}</table>
                    </div>
                  ),
                  a: ({ href, children }) => (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline underline-offset-2 inline-flex items-center gap-0.5"
                    >
                      {children}
                      <ExternalLink size={10} />
                    </a>
                  ),
                }}
              >
                {message.content}
              </ReactMarkdown>
              {isStreaming && <span className="inline-block w-0.5 h-4 bg-primary/60 ml-0.5 animate-pulse align-middle" />}
            </div>
          )}
        </div>

        {/* Sources */}
        {!isUser && message.sources && message.sources.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1.5 px-1">
            {message.sources.map((src, i) => (
              <a
                key={i}
                href={src.url || "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border border-primary/20 bg-primary/5 text-primary hover:bg-primary/10 transition-colors"
                title={src.title}
              >
                <span className="max-w-[200px] truncate">{src.title}</span>
                {src.url && <ExternalLink size={9} />}
              </a>
            ))}
          </div>
        )}

        {/* Actions (AI messages only) */}
        {!isUser && !isStreaming && message.content && (
          <div className="flex items-center gap-1 px-1 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ opacity: 1 }}>
            <ActionButton onClick={handleCopy} title="Copy response">
              {copied ? <CheckCheck size={13} className="text-green-500" /> : <Copy size={13} />}
            </ActionButton>
            <ActionButton
              onClick={() => handleFeedback("up")}
              title="Good response"
              active={message.feedback === "up"}
            >
              <ThumbsUp size={13} />
            </ActionButton>
            <ActionButton
              onClick={() => handleFeedback("down")}
              title="Bad response"
              active={message.feedback === "down"}
            >
              <ThumbsDown size={13} />
            </ActionButton>
            {isLast && (
              <ActionButton onClick={onRegenerate} title="Regenerate response">
                <RefreshCw size={13} />
              </ActionButton>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ActionButton({
  children,
  onClick,
  title,
  active,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
  active?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={cn(
        "p-1.5 rounded-md transition-colors",
        active
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:text-foreground hover:bg-muted"
      )}
    >
      {children}
    </button>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 py-1">
      <div className="typing-dot" />
      <div className="typing-dot" />
      <div className="typing-dot" />
    </div>
  );
}
