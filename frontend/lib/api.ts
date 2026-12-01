// API client — all backend communication goes through here
// Never exposes Ollama credentials to the browser

import { formatErrorMessage } from "@/lib/utils";
import type {
  ChatStreamEvent,
  CitationSource,
  OllamaHealth,
  Document,
  FeedbackRating,
  Language,
  Message,
} from "@/types";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, "");

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(formatErrorMessage(err?.detail, `Request failed: ${res.status}`));
  }
  return res.json();
}

export async function getHealth(): Promise<OllamaHealth> {
  return request<OllamaHealth>("/api/health");
}

export interface StreamChatOptions {
  conversationId?: string;
  messages: { role: string; content: string }[];
  language?: Language;
  studyMode?: boolean;
  onMeta?: (meta: Partial<ChatStreamEvent>) => void;
  onDelta?: (content: string) => void;
  onDone?: () => void;
  onError?: (message: string) => void;
  signal?: AbortSignal;
}

export async function streamChat(opts: StreamChatOptions): Promise<void> {
  const url = `${API_BASE}/api/chat`;
  const body = JSON.stringify({
    conversation_id: opts.conversationId,
    messages: opts.messages,
    language: opts.language || "auto",
    study_mode: opts.studyMode || false,
    stream: true,
  });

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      signal: opts.signal,
    });
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      throw err;
    }
    opts.onError?.(`Cannot reach the NSU AI backend at ${API_BASE}. Make sure it is running and accessible.`);
    return;
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    opts.onError?.(formatErrorMessage(err?.detail, `Chat failed: ${res.status}`));
    return;
  }

  const reader = res.body?.getReader();
  if (!reader) {
    opts.onError?.("No response stream available.");
    return;
  }

  const decoder = new TextDecoder();
  let buffer = "";
  let doneCalled = false;
  let errorCalled = false;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const jsonStr = line.slice(6).trim();
        if (!jsonStr) continue;

        try {
          const event: ChatStreamEvent = JSON.parse(jsonStr);
          switch (event.type) {
            case "meta":
              opts.onMeta?.(event);
              break;
            case "delta":
              opts.onDelta?.(event.content || "");
              break;
            case "done":
              doneCalled = true;
              opts.onDone?.();
              break;
            case "error":
              errorCalled = true;
              opts.onError?.(event.message || "Unknown error from AI");
              break;
          }
        } catch {
          // malformed JSON line — skip
        }
      }
    }
    if (!doneCalled && !errorCalled) {
      opts.onDone?.();
    }
  } catch (err: unknown) {
    if (err instanceof Error && err.name !== "AbortError") {
      opts.onError?.(err.message);
    } else if (err instanceof Error && err.name === "AbortError") {
      throw err;
    }
  } finally {
    reader.releaseLock();
  }
}

export async function submitFeedback(
  conversationId: string,
  messageId: string,
  rating: FeedbackRating,
  comment?: string
): Promise<void> {
  await request("/api/feedback", {
    method: "POST",
    body: JSON.stringify({ conversation_id: conversationId, message_id: messageId, rating, comment }),
  });
}

export async function getDocuments(): Promise<Document[]> {
  return request<Document[]>("/api/documents");
}

// Admin API calls — require X-Admin-Key header
export async function adminGetStatus(adminKey: string) {
  return request("/api/admin/status", {
    headers: { "X-Admin-Key": adminKey },
  });
}

export async function adminGetDocuments(adminKey: string): Promise<Document[]> {
  return request<Document[]>("/api/admin/documents", {
    headers: { "X-Admin-Key": adminKey },
  });
}

export async function adminIngestUrl(
  adminKey: string,
  url: string,
  category: string,
  title?: string
) {
  const form = new FormData();
  form.append("url", url);
  form.append("category", category);
  if (title) form.append("title", title);

  const res = await fetch(`${API_BASE}/api/admin/ingest-url`, {
    method: "POST",
    headers: { "X-Admin-Key": adminKey },
    body: form,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(formatErrorMessage(err?.detail, "Ingestion failed"));
  }
  return res.json();
}

export async function adminUploadDocument(
  adminKey: string,
  file: File,
  category: string
) {
  const form = new FormData();
  form.append("file", file);
  form.append("category", category);

  const res = await fetch(`${API_BASE}/api/admin/upload`, {
    method: "POST",
    headers: { "X-Admin-Key": adminKey },
    body: form,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(formatErrorMessage(err?.detail, "Upload failed"));
  }
  return res.json();
}

export async function adminDeleteDocument(adminKey: string, id: number) {
  return request(`/api/admin/documents/${id}`, {
    method: "DELETE",
    headers: { "X-Admin-Key": adminKey },
  });
}

export async function adminReindexDocument(adminKey: string, id: number) {
  return request<{
    document_id: number;
    status: string;
    chunk_count: number;
    version: number;
    error_message?: string | null;
  }>(`/api/admin/documents/${id}/reindex`, {
    method: "POST",
    headers: { "X-Admin-Key": adminKey },
  });
}
