// Minimal toast hook
import * as React from "react";

type ToastVariant = "default" | "destructive";

interface ToastData {
  id: string;
  title?: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}

type ToastState = {
  toasts: ToastData[];
};

const listeners: Array<(state: ToastState) => void> = [];
let memoryState: ToastState = { toasts: [] };

function dispatch(state: ToastState) {
  memoryState = state;
  listeners.forEach((l) => l(state));
}

let count = 0;
function genId() {
  count = (count + 1) % 999;
  return String(count);
}

export function toast(data: Omit<ToastData, "id">) {
  const id = genId();
  const duration = data.duration ?? 4000;
  
  dispatch({ toasts: [...memoryState.toasts, { ...data, id }] });
  
  setTimeout(() => {
    dispatch({ toasts: memoryState.toasts.filter((t) => t.id !== id) });
  }, duration);
  
  return id;
}

export function useToast() {
  const [state, setState] = React.useState<ToastState>(memoryState);
  
  React.useEffect(() => {
    listeners.push(setState);
    return () => {
      const idx = listeners.indexOf(setState);
      if (idx > -1) listeners.splice(idx, 1);
    };
  }, []);
  
  return state;
}
