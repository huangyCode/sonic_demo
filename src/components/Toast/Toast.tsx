"use client";

import React, { useEffect, useCallback } from "react";

export type ToastType = "success" | "error" | "warning";

interface ToastProps {
  type: ToastType;
  message: string;
  visible: boolean;
  onClose: () => void;
  duration?: number;
}

const ICONS: Record<ToastType, string> = {
  success: "✓",
  error: "✕",
  warning: "!",
};

const STYLES: Record<ToastType, string> = {
  success: "border-green-500/40 bg-green-950/90 text-green-300",
  error: "border-red-500/40 bg-red-950/90 text-red-300",
  warning: "border-yellow-500/40 bg-yellow-950/90 text-yellow-300",
};

const ICON_STYLES: Record<ToastType, string> = {
  success: "bg-green-500/20 text-green-400",
  error: "bg-red-500/20 text-red-400",
  warning: "bg-yellow-500/20 text-yellow-400",
};

export function Toast({ type, message, visible, onClose, duration = 3000 }: ToastProps) {
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [visible, onClose, duration]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pointer-events-none pt-4">
      <div
        role="alert"
        onKeyDown={handleKeyDown}
        className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-lg border shadow-lg backdrop-blur-sm
          animate-toast-in ${STYLES[type]} max-w-sm`}
      >
        <span
          className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${ICON_STYLES[type]}`}
        >
          {ICONS[type]}
        </span>
        <span className="text-xs font-medium leading-snug">{message}</span>
        <button
          onClick={onClose}
          className="flex-shrink-0 ml-2 text-gray-500 hover:text-gray-300 transition-colors text-sm"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
