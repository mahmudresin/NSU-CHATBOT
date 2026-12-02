"use client";

import React, { useRef, useEffect, useCallback, useState } from "react";
import { useAppStore } from "@/lib/store";
import { streamChat } from "@/lib/api";
import { formatErrorMessage, generateId } from "@/lib/utils";
import { WelcomeScreen } from "@/components/chat/WelcomeScreen";
import { MessageList } from "@/components/chat/MessageList";
import { ChatInput } from "@/components/chat/ChatInput";
import { ConnectionBanner } from "@/components/chat/ConnectionBanner";
import { TopBar } from "@/components/chat/TopBar";
import type { Message } from "@/types";

export function ChatArea() {
  const {
    activeConversationId,
    activeConversation,
    addMessage,
    updateMessage,
    language,
    studyMode,
    health,
    createConversation,
    setActiveConversation,
  } = useAppStore();

  const [isGenerating, setIsGenerating] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const conv = activeConversation();
  const messages = conv?.messages ?? [];

  const scrollToBottom = useCallback((smooth = true) => {
    messagesEndRef.current?.scrollIntoView({ behavior: smooth ? "smooth" : "instant" });
  }, []);

  useEffect(() => {
    scrollToBottom(false);
  }, [messages.length, scrollToBottom]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    if (q) {
      window.dispatchEvent(new CustomEvent("nsu-ai-prefill", { detail: q }));
      window.history.replaceState({}, "", "/chat");
    }
  }, []);

  const handleSend = useCallback(
    async (content: string) => {
      if (!content.trim() || isGenerating) return;

      // Ensure there's an active conversation
      let convId = activeConversationId;
      if (!convId) {
        convId = createConversation();
        setActiveConversation(convId);
      }

      // Add user message
      addMessage(convId, { role: "user", content });

      // Create placeholder AI message
      const aiMsgId = generateId();
      const aiMsg: Omit<Message, "id" | "timestamp"> = {
        role: "assistant",
        content: "",
        isStreaming: true,
      };

      // We need to add a streaming placeholder
      const store = useAppStore.getState();
      store.addMessage(convId, { ...aiMsg });

      // Find the actual id — it was just added as last message
      const freshConv = useAppStore.getState().conversations.find((c) => c.id === convId);
      const lastMsg = freshConv?.messages.at(-1);
      const streamingMsgId = lastMsg?.id ?? aiMsgId;

      setIsGenerating(true);
      abortRef.current = new AbortController();

      const historyMessages = useAppStore
        .getState()
        .conversations.find((c) => c.id === convId)
        ?.messages.filter((m) => !m.isStreaming && !m.error && m.content.trim().length > 0)
        .slice(-10) // keep last 10 for context without blowing free-tier TPM limits
        .map((m) => ({ role: m.role, content: m.content })) ?? [];

      let fullContent = "";
      let metaReceived = false;

      try {
        await streamChat({
          conversationId: convId,
          messages: historyMessages,
          language,
          studyMode,
          signal: abortRef.current.signal,
          onMeta: (meta) => {
            metaReceived = true;
            updateMessage(convId!, streamingMsgId, {
              sources: meta.sources ?? [],
              language_detected: meta.language_detected,
            });
          },
          onDelta: (delta) => {
            fullContent += delta;
            updateMessage(convId!, streamingMsgId, { content: fullContent });
            scrollToBottom(false);
          },
          onDone: () => {
            updateMessage(convId!, streamingMsgId, {
              content: fullContent,
              isStreaming: false,
            });
            setIsGenerating(false);
          },
          onError: (errorMsg) => {
            updateMessage(convId!, streamingMsgId, {
              content: "",
              error: errorMsg,
              isStreaming: false,
            });
            setIsGenerating(false);
          },
        });
      } catch (err: unknown) {
        const isAbort = err instanceof Error && err.name === "AbortError";
        updateMessage(convId!, streamingMsgId, {
          content: fullContent || "",
          error: isAbort
            ? fullContent ? undefined : "Generation stopped."
            : formatErrorMessage(err, "Cannot reach the NSU AI backend. Make sure it is running."),
          isStreaming: false,
        });
        setIsGenerating(false);
      }
    },
    [
      activeConversationId,
      isGenerating,
      language,
      studyMode,
      addMessage,
      updateMessage,
      createConversation,
      setActiveConversation,
      scrollToBottom,
    ]
  );

  const handleStop = useCallback(() => {
    abortRef.current?.abort();
    setIsGenerating(false);
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (detail?.trim()) {
        handleSend(detail.trim());
      }
    };
    window.addEventListener("nsu-ai-send", handler);
    return () => window.removeEventListener("nsu-ai-send", handler);
  }, [handleSend]);

  const handleRegenerate = useCallback(async () => {
    if (!conv || conv.messages.length < 1) return;
    // Find last user message
    const lastUser = [...conv.messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    await handleSend(lastUser.content);
  }, [conv, handleSend]);

  const showWelcome = messages.length === 0;
  const showBanner = health && !health.ollama_connected;

  return (
    <div className="relative flex flex-col h-full bg-gradient-to-br from-[#F3F8FF] via-[#F9FBFF] to-[#EAF2FE] dark:from-[#081126] dark:via-[#0A1632] dark:to-[#081126] overflow-hidden">
      {/* Subtle bottom-corner decorative ocean waves */}
      <svg
        viewBox="0 0 1440 90"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 left-0 w-full h-14 z-0 opacity-85 dark:opacity-25"
        aria-hidden="true"
      >
        <path d="M0,90 L0,45 C180,85 380,65 560,90 Z" fill="#8CC5F8" fillOpacity="0.45" />
        <path d="M980,90 C1160,65 1300,35 1440,12 L1440,90 Z" fill="#0B2259" fillOpacity="0.85" />
        <path d="M860,90 C1060,72 1260,55 1440,36 L1440,90 Z" fill="#2A8AE2" fillOpacity="0.45" />
      </svg>

      <TopBar />
      {showBanner && <ConnectionBanner message={health?.message} mode={health?.ollama_mode} />}

      <div className="relative z-10 flex-1 overflow-y-auto">
        {showWelcome ? (
          <WelcomeScreen onSend={handleSend} />
        ) : (
          <MessageList
            messages={messages}
            conversationId={conv?.id ?? ""}
            isGenerating={isGenerating}
            onRegenerate={handleRegenerate}
          />
        )}
        <div ref={messagesEndRef} />
      </div>

      <ChatInput
        onSend={handleSend}
        isGenerating={isGenerating}
        onStop={handleStop}
      />
    </div>
  );
}
