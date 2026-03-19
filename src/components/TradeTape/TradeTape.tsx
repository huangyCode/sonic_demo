"use client";

import React, { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useTradeStore } from "@/stores/useTradeStore";
import { TradeRow } from "./TradeRow";

export function TradeTape() {
  const trades = useTradeStore((s) => s.trades);
  const parentRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: trades.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 24,
    overscan: 10,
  });

  return (
    <div className="flex flex-col h-full bg-[#0d1117] border border-gray-800 rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-800">
        <h3 className="text-sm font-semibold text-gray-200">Trades</h3>
        <div className="flex gap-4 text-[10px] text-gray-500 font-mono">
          <span>Price</span>
          <span>Size</span>
          <span>Time</span>
        </div>
      </div>

      <div ref={parentRef} className="flex-1 overflow-auto" style={{ minHeight: 0 }}>
        <div
          className="w-full relative"
          style={{ height: `${virtualizer.getTotalSize()}px` }}
        >
          {virtualizer.getVirtualItems().map((vi) => {
            const trade = trades[vi.index];
            return (
              <div
                key={trade.tradeId}
                className="absolute left-0 w-full"
                style={{ top: vi.start, height: vi.size }}
              >
                <TradeRow trade={trade} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
