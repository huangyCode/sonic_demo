"use client";

import { useEffect, useRef, useCallback } from "react";
import { MarketFeedClient } from "@/lib/ws/MarketFeedClient";
import { fetchSnapshot, fetchMarkets } from "@/lib/api";
import { useOrderBookStore } from "@/stores/useOrderBookStore";
import { useTradeStore } from "@/stores/useTradeStore";
import { useConnectionStore } from "@/stores/useConnectionStore";
import { useMarketStore } from "@/stores/useMarketStore";

const SNAPSHOT_REFRESH_MS = 30_000;
const CROSS_CHECK_MS = 2_000;

export function useMarketFeed() {
  const clientRef = useRef<MarketFeedClient | null>(null);
  const rateIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const setSnapshot = useOrderBookStore((s) => s.setSnapshot);
  const applyDelta = useOrderBookStore((s) => s.applyDelta);
  const clearBook = useOrderBookStore((s) => s.clear);

  const addTrade = useTradeStore((s) => s.addTrade);
  const setTrades = useTradeStore((s) => s.setTrades);
  const clearTrades = useTradeStore((s) => s.clear);

  const setStatus = useConnectionStore((s) => s.setStatus);
  const setLatency = useConnectionStore((s) => s.setLatency);
  const tickBook = useConnectionStore((s) => s.tickBookMsg);
  const tickTrade = useConnectionStore((s) => s.tickTradeMsg);
  const resetRates = useConnectionStore((s) => s.resetRates);

  const currentMarketId = useMarketStore((s) => s.currentMarketId);
  const setMarkets = useMarketStore((s) => s.setMarkets);
  const setCurrentMarket = useMarketStore((s) => s.setCurrentMarket);

  const refreshSnapshot = useCallback(
    async (marketId: string) => {
      const snap = await fetchSnapshot(marketId);
      setSnapshot(snap);
      setTrades(snap.recentTrades);
    },
    [setSnapshot, setTrades]
  );

  // Initialize markets
  useEffect(() => {
    fetchMarkets()
      .then((resp) => setMarkets(resp.markets))
      .catch(() => {});
  }, [setMarkets]);

  // Rate counter interval
  useEffect(() => {
    rateIntervalRef.current = setInterval(resetRates, 1000);
    return () => {
      if (rateIntervalRef.current) clearInterval(rateIntervalRef.current);
    };
  }, [resetRates]);

  // Periodic snapshot refresh to prevent stale level accumulation
  useEffect(() => {
    const timer = setInterval(() => {
      refreshSnapshot(currentMarketId).catch(() => {});
    }, SNAPSHOT_REFRESH_MS);
    return () => clearInterval(timer);
  }, [currentMarketId, refreshSnapshot]);

  // Cross detection: if book becomes crossed, immediately re-fetch snapshot
  useEffect(() => {
    const timer = setInterval(() => {
      const { isCrossed } = useOrderBookStore.getState();
      if (isCrossed) {
        refreshSnapshot(currentMarketId).catch(() => {});
      }
    }, CROSS_CHECK_MS);
    return () => clearInterval(timer);
  }, [currentMarketId, refreshSnapshot]);

  // Main WS lifecycle
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const snap = await fetchSnapshot(currentMarketId);
        if (cancelled) return;
        setSnapshot(snap);
        setTrades(snap.recentTrades);
      } catch {
        // will retry via WS reconnect
      }

      if (cancelled) return;

      const client = new MarketFeedClient(currentMarketId, {
        onBookDelta: (msg) => {
          applyDelta(msg);
          tickBook();
        },
        onTrade: (msg) => {
          addTrade(msg);
          tickTrade();
        },
        onReset: () => {
          clearBook();
        },
        onStatusChange: setStatus,
        onLatency: setLatency,
        onSnapshotReset: refreshSnapshot,
      });

      clientRef.current = client;
      client.connect();
    }

    init();

    return () => {
      cancelled = true;
      clientRef.current?.dispose();
      clientRef.current = null;
    };
  }, [
    currentMarketId,
    setSnapshot,
    setTrades,
    applyDelta,
    addTrade,
    tickBook,
    tickTrade,
    clearBook,
    setStatus,
    setLatency,
    refreshSnapshot,
  ]);

  const switchMarket = useCallback(
    (newMarketId: string) => {
      if (newMarketId === currentMarketId) return;
      clearBook();
      clearTrades();
      setCurrentMarket(newMarketId);
    },
    [currentMarketId, clearBook, clearTrades, setCurrentMarket]
  );

  return { switchMarket };
}
