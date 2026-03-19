"use client";

import dynamic from "next/dynamic";
import { useMarketFeed } from "@/hooks/useMarketFeed";
import { useStreamFeed } from "@/hooks/useStreamFeed";
import { StatusBar } from "@/components/StatusBar/StatusBar";
import { MarketSelector } from "@/components/MarketSelector/MarketSelector";
import { OrderBook } from "@/components/OrderBook/OrderBook";
import { TradeTape } from "@/components/TradeTape/TradeTape";
import { OrderEntry } from "@/components/OrderEntry/OrderEntry";
import { TransactionFeed } from "@/components/TransactionFeed/TransactionFeed";

const PriceChart = dynamic(
  () => import("@/components/Chart/PriceChart").then((m) => m.PriceChart),
  { ssr: false }
);

export default function TradingPage() {
  const { switchMarket } = useMarketFeed();
  useStreamFeed();

  return (
    <div className="flex flex-col h-screen bg-[#060a10]">
      {/* Top Bar */}
      <header className="flex items-center justify-between px-4 py-2 border-b border-gray-800 bg-[#0d1117]">
        <div className="flex items-center gap-4">
          <h1 className="text-sm font-bold text-white tracking-wide">
            SONIC<span className="text-blue-500">PERP</span>
          </h1>
          <MarketSelector onSwitch={switchMarket} />
        </div>
      </header>

      {/* Status Bar */}
      <StatusBar />

      {/* Main Content */}
      <main className="flex-1 grid grid-cols-[1fr_280px_280px] grid-rows-[1fr_1fr] gap-1 p-1 overflow-hidden" style={{ minHeight: 0 }}>
        {/* Chart - top left, spans 1 col, 2 rows */}
        <div className="row-span-2 min-h-0">
          <PriceChart />
        </div>

        {/* Order Book - top center */}
        <div className="min-h-0">
          <OrderBook />
        </div>

        {/* Trade Tape - top right */}
        <div className="min-h-0">
          <TradeTape />
        </div>

        {/* Order Entry - bottom center */}
        <div className="min-h-0">
          <OrderEntry />
        </div>

        {/* Transaction Feed - bottom right */}
        <div className="min-h-0">
          <TransactionFeed />
        </div>
      </main>
    </div>
  );
}
