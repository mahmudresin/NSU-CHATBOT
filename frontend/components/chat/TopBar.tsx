"use client";

import React from "react";
import { Menu, GraduationCap, Zap } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function TopBar() {
  const { sidebarOpen, setSidebarOpen, studyMode, setStudyMode, activeConversation, health } = useAppStore();
  const conv = activeConversation();

  return (
    <header className="flex items-center gap-3 px-4 py-3 border-b border-border bg-background/90 backdrop-blur-sm flex-shrink-0">
      {/* Sidebar toggle */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="p-2 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
        aria-label="Toggle sidebar"
      >
        <Menu size={18} />
      </button>

      {/* Title */}
      <div className="flex-1 min-w-0">
        <h1 className="text-sm font-medium text-foreground truncate">
          {conv ? conv.title : "NSU AI Wingman"}
        </h1>
        {conv && (
          <div className="text-xs text-muted-foreground">
            {conv.messages.length} message{conv.messages.length !== 1 ? "s" : ""}
          </div>
        )}
      </div>

      {/* Study mode toggle */}
      <button
        onClick={() => setStudyMode(!studyMode)}
        className={cn(
          "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors",
          studyMode
            ? "bg-primary/10 text-primary hover:bg-primary/20"
            : "bg-muted text-muted-foreground hover:bg-muted/80"
        )}
        title="Toggle Study Mode"
      >
        <GraduationCap size={13} />
        <span className="hidden sm:inline">{studyMode ? "Study Mode" : "Study"}</span>
      </button>

      {/* Connection status dot */}
      <div
        className={cn(
          "flex items-center gap-1.5 text-xs",
          health?.ollama_connected ? "text-green-600 dark:text-green-400" : "text-red-500"
        )}
        title={health?.message || (health?.ollama_connected ? "Connected" : "Disconnected")}
      >
        <div className={cn(
          "w-2 h-2 rounded-full",
          health?.ollama_connected
            ? "bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.6)]"
            : "bg-red-500"
        )} />
        <span className="hidden lg:inline text-xs text-muted-foreground">
          {health?.ollama_connected ? health.model : "Offline"}
        </span>
      </div>
    </header>
  );
}
