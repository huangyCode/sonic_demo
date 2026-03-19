import { create } from "zustand";
import type {
  OrderBookLevel,
  DisplayLevel,
  SnapshotResponse,
  WsBookDeltaMessage,
} from "@/lib/types";
import { applyDeltas, sortedBids, sortedAsks } from "@/lib/orderbook";

interface OrderBookState {
  bidsMap: Map<number, number>;
  asksMap: Map<number, number>;
  bids: DisplayLevel[];
  asks: DisplayLevel[];
  midPrice: number;
  spread: number;
  spreadPercent: number;
  isCrossed: boolean;

  setSnapshot: (snap: SnapshotResponse) => void;
  applyDelta: (msg: WsBookDeltaMessage) => void;
  clear: () => void;
}

function deriveDisplay(bidsMap: Map<number, number>, asksMap: Map<number, number>) {
  const bids = sortedBids(bidsMap);
  const asks = sortedAsks(asksMap);
  const bestBid = bids[0]?.price ?? 0;
  const bestAsk = asks[0]?.price ?? 0;

  // Detect crossed book (stale levels accumulated). Signal caller via isCrossed.
  const isCrossed = bestBid > 0 && bestAsk > 0 && bestBid >= bestAsk;

  const midPrice = bestBid && bestAsk ? (bestBid + bestAsk) / 2 : bestBid || bestAsk;
  const rawSpread = bestAsk && bestBid ? bestAsk - bestBid : 0;
  const spread = Math.round(rawSpread * 10) / 10;
  const spreadPercent = midPrice > 0 ? (spread / midPrice) * 100 : 0;
  return { bids, asks, midPrice, spread, spreadPercent, isCrossed };
}

function normalizePrice(p: number): number {
  return Math.round(p * 10) / 10;
}

function mapFromLevels(levels: OrderBookLevel[]): Map<number, number> {
  const m = new Map<number, number>();
  for (const { price, size } of levels) {
    if (size > 0) m.set(normalizePrice(price), size);
  }
  return m;
}

export const useOrderBookStore = create<OrderBookState>((set) => ({
  bidsMap: new Map(),
  asksMap: new Map(),
  bids: [],
  asks: [],
  midPrice: 0,
  spread: 0,
  spreadPercent: 0,
  isCrossed: false,

  setSnapshot: (snap) => {
    const bidsMap = mapFromLevels(snap.bids);
    const asksMap = mapFromLevels(snap.asks);
    set({ bidsMap, asksMap, ...deriveDisplay(bidsMap, asksMap) });
  },

  applyDelta: (msg) =>
    set((state) => {
      const bidsMap = msg.bids.length > 0 ? applyDeltas(state.bidsMap, msg.bids, "bid") : state.bidsMap;
      const asksMap = msg.asks.length > 0 ? applyDeltas(state.asksMap, msg.asks, "ask") : state.asksMap;
      return { bidsMap, asksMap, ...deriveDisplay(bidsMap, asksMap) };
    }),

  clear: () =>
    set({
      bidsMap: new Map(),
      asksMap: new Map(),
      bids: [],
      asks: [],
      midPrice: 0,
      spread: 0,
      spreadPercent: 0,
      isCrossed: false,
    }),
}));
