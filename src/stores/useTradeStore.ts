import { create } from "zustand";
import type { Trade, WsTradeMessage } from "@/lib/types";

const MAX_TRADES = 200;

interface TradeState {
  trades: Trade[];
  lastPrice: number;
  lastSide: "buy" | "sell" | null;

  addTrade: (msg: WsTradeMessage) => void;
  setTrades: (trades: Trade[]) => void;
  clear: () => void;
}

export const useTradeStore = create<TradeState>((set) => ({
  trades: [],
  lastPrice: 0,
  lastSide: null,

  addTrade: (msg) =>
    set((state) => {
      const trade: Trade = {
        tradeId: msg.tradeId,
        ts: msg.ts,
        price: msg.price,
        size: msg.size,
        side: msg.side,
      };
      const trades = [trade, ...state.trades].slice(0, MAX_TRADES);
      return { trades, lastPrice: msg.price, lastSide: msg.side };
    }),

  setTrades: (trades) =>
    set({
      trades: trades.slice(0, MAX_TRADES),
      lastPrice: trades[0]?.price ?? 0,
      lastSide: trades[0]?.side ?? null,
    }),

  clear: () => set({ trades: [], lastPrice: 0, lastSide: null }),
}));
