"use client";

import React from "react";
import { AlertTriangle, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";

export function ConnectionBanner({ message }: { message?: string | null }) {
  return (
    <motion.div
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      className="bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800 px-4 py-2.5 flex items-center gap-3 text-sm"
    >
      <AlertTriangle size={15} className="text-amber-600 flex-shrink-0" />
      <div className="flex-1 text-amber-800 dark:text-amber-300">
        <span className="font-medium">AI Offline — </span>
        {message || "Cannot connect to the AI backend. Make sure Ollama is running and the backend server is started."}
      </div>
      <a
        href="https://ollama.com"
        target="_blank"
        rel="noopener noreferrer"
        className="text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1 text-xs whitespace-nowrap"
      >
        Get Ollama <ExternalLink size={11} />
      </a>
    </motion.div>
  );
}
