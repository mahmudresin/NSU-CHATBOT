"use client";

import React from "react";
import { AlertTriangle, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";

const PROVIDER_LINKS: Record<string, { label: string; href: string }> = {
  groq: { label: "Get Free Groq Key", href: "https://console.groq.com/keys" },
  openrouter: { label: "Get Free OpenRouter Key", href: "https://openrouter.ai/keys" },
  cerebras: { label: "Get Free Cerebras Key", href: "https://cloud.cerebras.ai" },
  local: { label: "Get Ollama", href: "https://ollama.com" },
  cloud: { label: "Ollama Plans", href: "https://ollama.com/plans" },
};

export function ConnectionBanner({
  message,
  mode,
}: {
  message?: string | null;
  mode?: string | null;
}) {
  const normalizedMode = (mode || "").toLowerCase();
  const link = PROVIDER_LINKS[normalizedMode];

  return (
    <motion.div
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      className="bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm"
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <AlertTriangle size={15} className="text-amber-600 flex-shrink-0" />
        <div className="text-amber-800 dark:text-amber-300 text-xs sm:text-sm truncate sm:whitespace-normal">
          <span className="font-medium">AI Offline — </span>
          {message || "Cannot connect to the AI provider. Make sure the backend server and configured model are ready."}
        </div>
      </div>
      {link && (
        <a
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1 text-xs whitespace-nowrap font-medium flex-shrink-0"
        >
          {link.label} <ExternalLink size={11} />
        </a>
      )}
    </motion.div>
  );
}
