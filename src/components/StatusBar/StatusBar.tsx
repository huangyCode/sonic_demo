"use client";

import React from "react";
import { useConnectionStore } from "@/stores/useConnectionStore";
import { useOrderBookStore } from "@/stores/useOrderBookStore";
import { useTradeStore } from "@/stores/useTradeStore";
import { formatPrice } from "@/lib/format";

export function StatusBar() {
  const status = useConnectionStore((s) => s.status);
  const latency = useConnectionStore((s) => s.latency);
  const bookRate = useConnectionStore((s) => s.bookRate);
  const tradeRate = useConnectionStore((s) => s.tradeRate);
  const midPrice = useOrderBookStore((s) => s.midPrice);
  const lastPrice = useTradeStore((s) => s.lastPrice);
  const lastSide = useTradeStore((s) => s.lastSide);

  const statusColor = {
    connected: "bg-green-500",
    connecting: "bg-yellow-500",
    reconnecting: "bg-yellow-500",
    disconnected: "bg-red-500",
  }[status];

  const statusLabel = {
    connected: "Connected",
    connecting: "Connecting...",
    reconnecting: "Reconnecting...",
    disconnected: "Disconnected",
  }[status];

  return (
    <div className="flex items-center gap-4 px-4 py-1.5 bg-[#0d1117] border-b border-gray-800 text-xs font-mono">
      {/* Connection status */}
      <div className="flex items-center gap-1.5">
        <div className={`w-2 h-2 rounded-full ${statusColor} ${
          status === "connecting" || status === "reconnecting" ? "animate-pulse" : ""
        }`} />
        <span className="text-gray-400">{statusLabel}</span>
      </div>

      {/* Mid price */}
      {midPrice > 0 && (
        <div className="flex items-center gap-1">
          <span className="text-gray-500">Mid:</span>
          <span className="text-gray-200">{formatPrice(midPrice)}</span>
        </div>
      )}

      {/* Last trade */}
      {lastPrice > 0 && (
        <div className="flex items-center gap-1">
          <span className="text-gray-500">Last:</span>
          <span className={lastSide === "buy" ? "text-green-400" : "text-red-400"}>
            {formatPrice(lastPrice)}
          </span>
        </div>
      )}

      <div className="flex-1" />

      {/* Message rates */}
      <div className="flex items-center gap-3 text-gray-500">
        <span>Book: <span className="text-gray-300">{bookRate}</span>/s</span>
        <span>Trades: <span className="text-gray-300">{tradeRate}</span>/s</span>
        {latency > 0 && (
          <span>Ping: <span className="text-gray-300">{latency}</span>ms</span>
        )}
      </div>
    </div>
  );
}
