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
