"use client";

import React, { useEffect, useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { ChatArea } from "@/components/chat/ChatArea";
import { useAppStore } from "@/lib/store";
import { getHealth } from "@/lib/api";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";

export function AppShell() {
  const { sidebarOpen, setHealth, setSidebarOpen } = useAppStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }, [setSidebarOpen]);

  // Health check on mount and every 30s
  useEffect(() => {
    const check = async () => {
      try {
        const health = await getHealth();
        setHealth(health);
      } catch {
        setHealth({
          status: "degraded",
          ollama_connected: false,
          ollama_mode: "unknown",
          model: "unknown",
          available_models: [],
          message: "Cannot reach the NSU AI backend. Make sure it is running.",
        });
      }
    };
    check();
    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, [setHealth]);

  if (!mounted) {
    return <div className="flex h-[100dvh] w-full overflow-hidden bg-background" />;
  }

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background">
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            className="fixed inset-0 z-20 bg-black/40 backdrop-blur-sm md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.div
            className={cn(
              "fixed md:relative z-30 md:z-auto h-full",
              "flex-shrink-0"
            )}
            initial={{ x: -280, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -280, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <Sidebar />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <ChatArea />
      </main>
    </div>
  );
}
