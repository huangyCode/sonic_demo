"use client";

import React, { useRef, useMemo, useEffect } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useOrderBookStore } from "@/stores/useOrderBookStore";
import { OrderBookRow } from "./OrderBookRow";
import { formatPrice } from "@/lib/format";

export function OrderBook() {
  const bids = useOrderBookStore((s) => s.bids);
  const asks = useOrderBookStore((s) => s.asks);
  const spread = useOrderBookStore((s) => s.spread);
  const spreadPercent = useOrderBookStore((s) => s.spreadPercent);

  // Reversed asks: highest at index 0, lowest (best ask) at end.
  // This way the best ask appears at the bottom, closest to spread.
  const reversedAsks = useMemo(() => [...asks].reverse(), [asks]);

  const asksParent = useRef<HTMLDivElement>(null);
  const bidsParent = useRef<HTMLDivElement>(null);

  const maxAskSize = useMemo(
    () => (asks.length > 0 ? Math.max(...asks.map((a) => a.size)) : 1),
    [asks]
  );
  const maxBidSize = useMemo(
    () => (bids.length > 0 ? Math.max(...bids.map((b) => b.size)) : 1),
    [bids]
  );

  const asksVirtualizer = useVirtualizer({
    count: reversedAsks.length,
    getScrollElement: () => asksParent.current,
    estimateSize: () => 24,
    overscan: 5,
  });

  const bidsVirtualizer = useVirtualizer({
    count: bids.length,
    getScrollElement: () => bidsParent.current,
    estimateSize: () => 24,
    overscan: 5,
  });

  // Auto-scroll asks to bottom so best ask is visible near the spread
  useEffect(() => {
    if (reversedAsks.length > 0 && asksParent.current) {
      asksParent.current.scrollTop = asksParent.current.scrollHeight;
    }
  }, [reversedAsks.length]);

  const absSpread = Math.abs(spread);
  const absSpreadPercent = Math.abs(spreadPercent);

  return (
    <div className="flex flex-col h-full bg-[#0d1117] border border-gray-800 rounded-lg overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-800 shrink-0">
        <h3 className="text-sm font-semibold text-gray-200">Order Book</h3>
      </div>

      {/* Column labels */}
      <div className="flex items-center px-2 py-1 border-b border-gray-800/50 text-[10px] text-gray-500 font-mono shrink-0">
        <span className="w-[36%] text-right">Price</span>
        <span className="w-[32%] text-right">Size</span>
        <span className="w-[32%] text-right">Total</span>
      </div>

      {/* Asks (reversed so best ask at bottom, near spread) */}
      <div
        ref={asksParent}
        className="flex-1 overflow-auto"
        style={{ minHeight: 0 }}
      >
        <div
          className="w-full relative"
          style={{ height: `${asksVirtualizer.getTotalSize()}px` }}
        >
          {asksVirtualizer.getVirtualItems().map((vi) => {
            const level = reversedAsks[vi.index];
            return (
              <div
                key={vi.index}
                className="absolute left-0 w-full"
                style={{
                  top: `${vi.start}px`,
                  height: `${vi.size}px`,
                }}
              >
                <OrderBookRow level={level} side="ask" maxSize={maxAskSize} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Spread bar */}
      <div className="flex items-center justify-center py-1.5 border-y border-gray-800 bg-[#0a0e14] shrink-0">
        <span className="text-xs font-mono text-gray-400">
          Spread: {formatPrice(absSpread)} ({absSpreadPercent.toFixed(3)}%)
        </span>
      </div>

      {/* Bids (highest bid at top, near spread) */}
      <div
        ref={bidsParent}
        className="flex-1 overflow-auto"
        style={{ minHeight: 0 }}
      >
        <div
          className="w-full relative"
          style={{ height: `${bidsVirtualizer.getTotalSize()}px` }}
        >
          {bidsVirtualizer.getVirtualItems().map((vi) => {
            const level = bids[vi.index];
            return (
              <div
                key={vi.index}
                className="absolute left-0 w-full"
                style={{
                  top: `${vi.start}px`,
                  height: `${vi.size}px`,
                }}
              >
                <OrderBookRow level={level} side="bid" maxSize={maxBidSize} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
