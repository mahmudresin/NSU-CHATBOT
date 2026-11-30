import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function formatTime(timestamp: number): string {
  const d = new Date(timestamp);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  
  if (diff < 60000) return "just now";
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + "…";
}

export function getConversationTitle(firstMessage: string): string {
  const cleaned = firstMessage.trim().replace(/\n+/g, " ");
  return truncateText(cleaned, 48);
}

export function copyToClipboard(text: string): Promise<void> {
  return navigator.clipboard.writeText(text);
}

export function detectLanguageClient(text: string): string {
  const banglaPattern = /[\u0980-\u09FF]/;
  const banglishWords = /\b(ami|tumi|amar|apni|ki|ke|keno|bolo|dao|korbo|korte|hobe|eta|ota|ar|er)\b/i;
  
  if (banglaPattern.test(text) && /[a-zA-Z]/.test(text)) return "mixed";
  if (banglaPattern.test(text)) return "bn";
  if ((text.match(banglishWords) || []).length >= 2) return "banglish";
  return "en";
}

/**
 * Safely normalize API/Pydantic errors (which may be a string, array of validation
 * objects `{type, loc, msg, input, ctx}`, or arbitrary object) into a plain string.
 */
export function formatErrorMessage(detail: unknown, fallback = "An error occurred."): string {
  if (!detail) return fallback;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const parts = detail
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object" && "msg" in item) {
          return String((item as { msg?: unknown }).msg || "");
        }
        try {
          return JSON.stringify(item);
        } catch {
          return String(item);
        }
      })
      .filter(Boolean);
    return parts.length > 0 ? parts.join("; ") : fallback;
  }
  if (typeof detail === "object") {
    const obj = detail as Record<string, unknown>;
    if (typeof obj.msg === "string") return obj.msg;
    if (typeof obj.message === "string") return obj.message;
    if (typeof obj.detail === "string") return obj.detail;
    try {
      return JSON.stringify(detail);
    } catch {
      return fallback;
    }
  }
  return String(detail);
}
