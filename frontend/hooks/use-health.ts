// Hook to track online/offline and health polling
"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { getHealth } from "@/lib/api";

export function useHealth() {
  const { health, healthCheckedAt, setHealth } = useAppStore();

  useEffect(() => {
    const check = async () => {
      try {
        const h = await getHealth();
        setHealth(h);
      } catch {
        setHealth({
          status: "degraded",
          ollama_connected: false,
          ollama_mode: "unknown",
          model: "unknown",
          available_models: [],
          message: "Cannot reach backend. Is it running on port 8000?",
        });
      }
    };

    // Initial check (skip if checked in last 10s)
    const age = Date.now() - (healthCheckedAt ?? 0);
    if (age > 10000) check();

    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, [setHealth, healthCheckedAt]);

  return health;
}
