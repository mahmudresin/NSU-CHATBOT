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
        .slice(-20) // keep last 20 for context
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
              model: meta.model,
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
    <div className="flex flex-col h-full">
      <TopBar />
      {showBanner && <ConnectionBanner message={health?.message} mode={health?.ollama_mode} />}

      <div className="flex-1 overflow-y-auto">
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
