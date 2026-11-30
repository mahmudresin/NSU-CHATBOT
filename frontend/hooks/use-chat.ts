// Hook for managing chat send logic
"use client";

import { useCallback, useRef, useState } from "react";
import { useAppStore } from "@/lib/store";
import { streamChat } from "@/lib/api";
import { generateId } from "@/lib/utils";

export function useChat() {
  const {
    activeConversationId,
    language,
    studyMode,
    addMessage,
    updateMessage,
    createConversation,
    setActiveConversation,
  } = useAppStore();

  const [isGenerating, setIsGenerating] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const send = useCallback(
    async (content: string) => {
      if (!content.trim() || isGenerating) return;

      let convId = activeConversationId;
      if (!convId) {
        convId = createConversation();
        setActiveConversation(convId);
      }

      addMessage(convId, { role: "user", content });

      // Placeholder streaming message
      const store = useAppStore.getState();
      store.addMessage(convId, {
        role: "assistant",
        content: "",
        isStreaming: true,
      });

      const freshConv = useAppStore.getState().conversations.find((c) => c.id === convId);
      const streamingMsgId = freshConv?.messages.at(-1)?.id ?? generateId();

      setIsGenerating(true);
      abortRef.current = new AbortController();

      const history = useAppStore
        .getState()
        .conversations.find((c) => c.id === convId)
        ?.messages.filter((m) => !m.isStreaming && !m.error && m.content.trim().length > 0)
        .slice(-20)
        .map((m) => ({ role: m.role, content: m.content })) ?? [];

      let full = "";

      try {
        await streamChat({
          conversationId: convId,
          messages: history,
          language,
          studyMode,
          signal: abortRef.current.signal,
          onMeta: (meta) => {
            updateMessage(convId!, streamingMsgId, {
              sources: meta.sources ?? [],
              language_detected: meta.language_detected,
              model: meta.model,
            });
          },
          onDelta: (delta) => {
            full += delta;
            updateMessage(convId!, streamingMsgId, { content: full });
          },
          onDone: () => {
            updateMessage(convId!, streamingMsgId, { content: full, isStreaming: false });
            setIsGenerating(false);
          },
          onError: (err) => {
            updateMessage(convId!, streamingMsgId, { content: "", error: err, isStreaming: false });
            setIsGenerating(false);
          },
        });
      } catch {
        updateMessage(convId!, streamingMsgId, { content: full || "", isStreaming: false });
        setIsGenerating(false);
      }
    },
    [activeConversationId, isGenerating, language, studyMode, addMessage, updateMessage, createConversation, setActiveConversation]
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
    setIsGenerating(false);
  }, []);

  return { send, stop, isGenerating };
}
