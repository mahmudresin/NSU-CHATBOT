// Core TypeScript types for NSU AI frontend

export type Language = "auto" | "en" | "bn" | "banglish";
export type MessageRole = "user" | "assistant" | "system";
export type FeedbackRating = "up" | "down";

export interface CitationSource {
  title: string;
  url?: string | null;
  category?: string | null;
  section?: string | null;
}

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: number;
  sources?: CitationSource[];
  language_detected?: string;
  model?: string;
  feedback?: FeedbackRating;
  isStreaming?: boolean;
  error?: string;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
  language: Language;
  studyMode: boolean;
}

export interface OllamaHealth {
  status: "ok" | "degraded" | "unknown";
  ollama_connected: boolean;
  ollama_mode: string;
  model: string;
  available_models: string[];
  message?: string | null;
}

export interface Document {
  id: number;
  title: string;
  source_url?: string | null;
  category: string;
  chunk_count: number;
  created_at?: string | null;
  last_verified_at?: string | null;
  status?: string;
  error_message?: string | null;
  version?: number;
}

export interface ChatStreamEvent {
  type: "meta" | "delta" | "done" | "error";
  conversation_id?: string;
  message_id?: string;
  language_detected?: string;
  sources?: CitationSource[];
  model?: string;
  content?: string;
  message?: string;
}

export type SidebarMode = "chat" | "study" | "knowledge" | "settings" | "admin";
