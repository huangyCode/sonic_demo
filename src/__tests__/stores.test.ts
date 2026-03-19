import { describe, it, expect, beforeEach } from "vitest";
import { useOrderBookStore } from "@/stores/useOrderBookStore";
import { useTradeStore } from "@/stores/useTradeStore";
import { useConnectionStore } from "@/stores/useConnectionStore";
import { useStreamStore } from "@/stores/useStreamStore";
import type { SnapshotResponse, WsBookDeltaMessage, StreamTransactionMessage } from "@/lib/types";

describe("useOrderBookStore", () => {
  beforeEach(() => {
    useOrderBookStore.getState().clear();
  });

  it("should initialize from snapshot", () => {
    const snap: SnapshotResponse = {
      marketId: "BTC-PERP",
      ts: Date.now(),
      midPrice: 65000,
      bids: [
        { price: 64999, size: 1.0 },
        { price: 64998, size: 2.0 },
      ],
      asks: [
        { price: 65001, size: 0.5 },
        { price: 65002, size: 1.5 },
      ],
      recentTrades: [],
    };

    useOrderBookStore.getState().setSnapshot(snap);
    const state = useOrderBookStore.getState();

    expect(state.bids.length).toBe(2);
    expect(state.asks.length).toBe(2);
    expect(state.bids[0].price).toBe(64999);
    expect(state.asks[0].price).toBe(65001);
    expect(state.midPrice).toBeCloseTo(65000, 0);
  });

  it("should apply book delta - add level", () => {
    useOrderBookStore.getState().setSnapshot({
      marketId: "BTC-PERP",
      ts: Date.now(),
      midPrice: 100,
      bids: [{ price: 99, size: 1 }],
      asks: [{ price: 101, size: 1 }],
      recentTrades: [],
    });

    const delta: WsBookDeltaMessage = {
      type: "book_delta",
      marketId: "BTC-PERP",
      ts: Date.now(),
      seq: 1,
      bids: [{ price: 98, size: 2 }],
      asks: [],
    };

    useOrderBookStore.getState().applyDelta(delta);
    expect(useOrderBookStore.getState().bids.length).toBe(2);
  });

  it("should apply book delta - remove level with size 0", () => {
    useOrderBookStore.getState().setSnapshot({
      marketId: "BTC-PERP",
      ts: Date.now(),
      midPrice: 100,
      bids: [
        { price: 99, size: 1 },
        { price: 98, size: 2 },
      ],
      asks: [{ price: 101, size: 1 }],
      recentTrades: [],
    });

    useOrderBookStore.getState().applyDelta({
      type: "book_delta",
      marketId: "BTC-PERP",
      ts: Date.now(),
      seq: 1,
      bids: [{ price: 99, size: 0 }],
      asks: [],
    });

    expect(useOrderBookStore.getState().bids.length).toBe(1);
    expect(useOrderBookStore.getState().bids[0].price).toBe(98);
  });
});

describe("useTradeStore", () => {
  beforeEach(() => {
    useTradeStore.getState().clear();
  });

  it("should add trades in newest-first order", () => {
    useTradeStore.getState().addTrade({
      type: "trade",
      marketId: "BTC-PERP",
      ts: 1000,
      tradeId: "t1",
      price: 100,
      size: 1,
      side: "buy",
    });
    useTradeStore.getState().addTrade({
      type: "trade",
      marketId: "BTC-PERP",
      ts: 2000,
      tradeId: "t2",
      price: 101,
      size: 2,
      side: "sell",
    });

    const state = useTradeStore.getState();
    expect(state.trades.length).toBe(2);
    expect(state.trades[0].tradeId).toBe("t2");
    expect(state.lastPrice).toBe(101);
    expect(state.lastSide).toBe("sell");
  });

  it("should cap trades at 200", () => {
    for (let i = 0; i < 250; i++) {
      useTradeStore.getState().addTrade({
        type: "trade",
        marketId: "BTC-PERP",
        ts: i,
        tradeId: `t${i}`,
        price: 100,
        size: 1,
        side: "buy",
      });
    }
    expect(useTradeStore.getState().trades.length).toBe(200);
  });
});

describe("useConnectionStore", () => {
  it("should track message rates", () => {
    const store = useConnectionStore.getState();
    store.tickBookMsg();
    store.tickBookMsg();
    store.tickBookMsg();
    store.tickTradeMsg();

    expect(useConnectionStore.getState().bookMsgCount).toBe(3);
    expect(useConnectionStore.getState().tradeMsgCount).toBe(1);

    useConnectionStore.getState().resetRates();
    expect(useConnectionStore.getState().bookRate).toBe(3);
    expect(useConnectionStore.getState().tradeRate).toBe(1);
    expect(useConnectionStore.getState().bookMsgCount).toBe(0);
    expect(useConnectionStore.getState().tradeMsgCount).toBe(0);
  });
});

describe("useStreamStore (reorg)", () => {
  beforeEach(() => {
    useStreamStore.getState().clear();
  });

  it("should remove transactions after rollback slot", () => {
    const tx = (slot: number): StreamTransactionMessage => ({
      type: "transaction",
      signature: `sig_${slot}`,
      slot,
      blockTime: slot * 1000,
      fee: 5000,
      computeUnitsConsumed: 200000,
      err: null,
      accounts: [],
      programIds: [],
      instructions: [],
      seq: slot,
    });

    useStreamStore.getState().addTransaction(tx(10));
    useStreamStore.getState().addTransaction(tx(11));
    useStreamStore.getState().addTransaction(tx(12));
    useStreamStore.getState().addTransaction(tx(13));

    expect(useStreamStore.getState().transactions.length).toBe(4);

    useStreamStore.getState().removeAfterSlot(11);
    const remaining = useStreamStore.getState().transactions;
    expect(remaining.length).toBe(2);
    expect(remaining.every((tx) => tx.slot <= 11)).toBe(true);
  });
});
