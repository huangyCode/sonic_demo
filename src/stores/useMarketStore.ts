import { create } from "zustand";
import type { MarketInfo } from "@/lib/types";

interface MarketState {
  currentMarketId: string;
  markets: MarketInfo[];

  setMarkets: (markets: MarketInfo[]) => void;
  setCurrentMarket: (marketId: string) => void;
}

export const useMarketStore = create<MarketState>((set) => ({
  currentMarketId: "BTC-PERP",
  markets: [],

  setMarkets: (markets) => set({ markets }),
  setCurrentMarket: (currentMarketId) => set({ currentMarketId }),
}));
