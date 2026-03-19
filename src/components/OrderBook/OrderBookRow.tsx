"use client";

import React from "react";
import type { DisplayLevel } from "@/lib/types";
import { formatPrice, formatSize } from "@/lib/format";

interface Props {
  level: DisplayLevel;
  side: "bid" | "ask";
  maxSize: number;
}

function OrderBookRowInner({ level, side, maxSize }: Props) {
  const isBid = side === "bid";
  const barWidth = maxSize > 0 ? (level.size / maxSize) * 100 : 0;

  return (
    <div className="relative flex items-center h-[24px] px-2 text-xs font-mono tabular-nums hover:bg-white/5">
      {/* Depth bar -- always grows from right for both sides */}
      <div
        className="absolute inset-y-0 right-0 opacity-15"
        style={{
          width: `${Math.min(barWidth, 100)}%`,
          backgroundColor: isBid ? "#22c55e" : "#ef4444",
        }}
      />
      {/* Price | Size | Total -- uniform column layout */}
      <span
        className={`w-[36%] text-right z-10 font-medium ${
          isBid ? "text-green-400" : "text-red-400"
        }`}
      >
        {formatPrice(level.price)}
      </span>
      <span className="w-[32%] text-right z-10 text-gray-300">
        {formatSize(level.size)}
      </span>
      <span className="w-[32%] text-right z-10 text-gray-500">
        {formatSize(level.cumSize)}
      </span>
    </div>
  );
}

export const OrderBookRow = React.memo(OrderBookRowInner);
