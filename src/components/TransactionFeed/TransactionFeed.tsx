"use client";

import React, { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useStreamStore } from "@/stores/useStreamStore";
import { shortenAddress, formatLamports } from "@/lib/format";

export function TransactionFeed() {
  const transactions = useStreamStore((s) => s.transactions);
  const status = useStreamStore((s) => s.status);
  const parentRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: transactions.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 36,
    overscan: 5,
  });

  const statusColor = status === "connected" ? "text-green-400" : "text-gray-500";

  return (
    <div className="flex flex-col h-full bg-[#0d1117] border border-gray-800 rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-800">
        <h3 className="text-sm font-semibold text-gray-200">Solana Transactions</h3>
        <span className={`text-[10px] font-mono ${statusColor}`}>
          {status === "connected" ? "LIVE" : status.toUpperCase()}
        </span>
      </div>

      <div className="flex items-center gap-3 px-3 py-1 border-b border-gray-800/50 text-[10px] text-gray-500 font-mono">
        <span className="w-[35%]">Signature</span>
        <span className="w-[15%] text-right">Slot</span>
        <span className="w-[20%] text-right">Fee (SOL)</span>
        <span className="w-[30%] text-right">Programs</span>
      </div>

      <div ref={parentRef} className="flex-1 overflow-auto" style={{ minHeight: 0 }}>
        <div
          className="w-full relative"
          style={{ height: `${virtualizer.getTotalSize()}px` }}
        >
          {virtualizer.getVirtualItems().map((vi) => {
            const tx = transactions[vi.index];
            const isErr = tx.err !== null;
            return (
              <div
                key={tx.signature}
                className="absolute left-0 w-full flex items-center gap-3 px-3 h-[36px] text-xs font-mono hover:bg-white/5"
                style={{ top: vi.start, height: vi.size }}
              >
                <a
                  href={`https://explorer.sonic.game/tx/${tx.signature}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-[35%] text-blue-400 hover:text-blue-300 truncate"
                >
                  {shortenAddress(tx.signature, 6)}
                </a>
                <span className="w-[15%] text-right text-gray-400">
                  {tx.slot}
                </span>
                <span className={`w-[20%] text-right ${isErr ? "text-red-400" : "text-gray-300"}`}>
                  {formatLamports(tx.fee)}
                </span>
                <span className="w-[30%] text-right text-gray-500 truncate">
                  {tx.programIds.length > 0
                    ? tx.programIds.map((p) => shortenAddress(p, 3)).join(", ")
                    : "--"}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
