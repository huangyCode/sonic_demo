"use client";

import React from "react";
import { useMarketStore } from "@/stores/useMarketStore";

interface Props {
  onSwitch: (marketId: string) => void;
}

export function MarketSelector({ onSwitch }: Props) {
  const currentMarketId = useMarketStore((s) => s.currentMarketId);
  const markets = useMarketStore((s) => s.markets);

  return (
    <div className="flex items-center gap-1">
      {markets.map((m) => (
        <button
          key={m.marketId}
          onClick={() => onSwitch(m.marketId)}
          className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
            m.marketId === currentMarketId
              ? "bg-blue-600 text-white"
              : "bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-200"
          }`}
        >
          {m.base}/{m.quote}
        </button>
      ))}
    </div>
  );
}
