"use client";

import React from "react";
import type { Trade } from "@/lib/types";
import { formatPrice, formatSize, formatTime } from "@/lib/format";

interface Props {
  trade: Trade;
}

function TradeRowInner({ trade }: Props) {
  const isBuy = trade.side === "buy";
  return (
    <div className="flex items-center h-[24px] px-2 text-xs font-mono tabular-nums hover:bg-white/5">
      <span
        className={`w-[38%] text-right ${
          isBuy ? "text-green-400" : "text-red-400"
        }`}
      >
        {formatPrice(trade.price)}
      </span>
      <span className="w-[32%] text-right text-gray-300">
        {formatSize(trade.size)}
      </span>
      <span className="w-[30%] text-right text-gray-500">
        {formatTime(trade.ts)}
      </span>
    </div>
  );
}

export const TradeRow = React.memo(TradeRowInner);
