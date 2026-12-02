// Zustand store for chat conversations and application state
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { formatErrorMessage, generateId, getConversationTitle } from "@/lib/utils";
import type { Conversation, Message, Language, OllamaHealth, FeedbackRating } from "@/types";

interface AppState {
  // Conversations
  conversations: Conversation[];
  activeConversationId: string | null;
  
  // UI state
  sidebarOpen: boolean;
  language: Language;
  studyMode: boolean;
  health: OllamaHealth | null;
  healthCheckedAt: number | null;
  
  // Admin
  adminKey: string;
  
  // Actions
  createConversation: () => string;
  setActiveConversation: (id: string | null) => void;
  deleteConversation: (id: string) => void;
  clearAllConversations: () => void;
  renameConversation: (id: string, title: string) => void;
  clearConversation: (id: string) => void;
  addMessage: (conversationId: string, message: Omit<Message, "id" | "timestamp">) => string;
  updateMessage: (conversationId: string, messageId: string, updates: Partial<Message>) => void;
  setMessageFeedback: (conversationId: string, messageId: string, rating: FeedbackRating) => void;
  
  // Settings
  setSidebarOpen: (open: boolean) => void;
  setLanguage: (lang: Language) => void;
  setStudyMode: (enabled: boolean) => void;
  setHealth: (health: OllamaHealth) => void;
  setAdminKey: (key: string) => void;
  
  // Computed
  activeConversation: () => Conversation | null;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      conversations: [],
      activeConversationId: null,
      sidebarOpen: true,
      language: "auto",
      studyMode: false,
      health: null,
      healthCheckedAt: null,
      adminKey: "",
      
      createConversation: () => {
        const id = generateId();
        const now = Date.now();
        const conv: Conversation = {
          id,
          title: "New Conversation",
          messages: [],
          createdAt: now,
          updatedAt: now,
          language: get().language,
          studyMode: get().studyMode,
        };
        set((s) => ({
          conversations: [conv, ...s.conversations],
          activeConversationId: id,
        }));
        return id;
      },
      
      setActiveConversation: (id) => set({ activeConversationId: id }),
      
      deleteConversation: (id) =>
        set((s) => {
          const remaining = s.conversations.filter((c) => c.id !== id);
          return {
            conversations: remaining,
            activeConversationId:
              s.activeConversationId === id
                ? remaining[0]?.id ?? null
                : s.activeConversationId,
          };
        }),

      clearAllConversations: () =>
        set({
          conversations: [],
          activeConversationId: null,
        }),
      
      renameConversation: (id, title) =>
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === id ? { ...c, title, updatedAt: Date.now() } : c
          ),
        })),
      
      clearConversation: (id) =>
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id === id
              ? { ...c, messages: [], title: "New Conversation", updatedAt: Date.now() }
              : c
          ),
        })),
      
      addMessage: (conversationId, message) => {
        const id = generateId();
        const msg: Message = { ...message, id, timestamp: Date.now() };
        set((s) => ({
          conversations: s.conversations.map((c) => {
            if (c.id !== conversationId) return c;
            const updated = { ...c, messages: [...c.messages, msg], updatedAt: Date.now() };
            // Auto-title from first user message
            if (c.messages.length === 0 && msg.role === "user") {
              updated.title = getConversationTitle(msg.content);
            }
            return updated;
          }),
        }));
        return id;
      },
      
      updateMessage: (conversationId, messageId, updates) =>
        set((s) => ({
          conversations: s.conversations.map((c) =>
            c.id !== conversationId
              ? c
              : {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === messageId ? { ...m, ...updates } : m
                  ),
                  updatedAt: Date.now(),
                }
          ),
        })),
      
      setMessageFeedback: (conversationId, messageId, rating) =>
        get().updateMessage(conversationId, messageId, { feedback: rating }),
      
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      setLanguage: (lang) => set({ language: lang }),
      setStudyMode: (enabled) => set({ studyMode: enabled }),
      setHealth: (health) => set({ health, healthCheckedAt: Date.now() }),
      setAdminKey: (key) => set({ adminKey: key }),
      
      activeConversation: () => {
        const { conversations, activeConversationId } = get();
        return conversations.find((c) => c.id === activeConversationId) ?? null;
      },
    }),
    {
      name: "nsu-ai-store",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        conversations: s.conversations,
        activeConversationId: s.activeConversationId,
        language: s.language,
        studyMode: s.studyMode,
        sidebarOpen: s.sidebarOpen,
        adminKey: s.adminKey,
      }),
      merge: (persistedState, currentState) => {
        const persisted = (persistedState as Partial<AppState> | undefined) ?? {};
        const conversations = Array.isArray(persisted.conversations)
          ? persisted.conversations.map((conv) => ({
              ...conv,
              messages: Array.isArray(conv.messages)
                ? conv.messages.map((msg) => {
                    const content = typeof msg.content === "string" ? msg.content : String(msg.content ?? "");
                    const normalizedError = msg.error
                      ? formatErrorMessage(msg.error)
                      : msg.role === "assistant" && !content.trim()
                        ? "No response received from AI. Click Retry to try again."
                        : undefined;
                    return {
                      ...msg,
                      content,
                      isStreaming: false,
                      error: normalizedError,
                    };
                  })
                : [],
            }))
          : currentState.conversations;
        return {
          ...currentState,
          ...persisted,
          conversations,
        };
      },
    }
  )
);
