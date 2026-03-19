"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  createChart,
  CandlestickSeries,
  type IChartApi,
  type ISeriesApi,
  type CandlestickData,
  type Time,
  ColorType,
} from "lightweight-charts";
import { fetchCandles } from "@/lib/api";
import { useMarketStore } from "@/stores/useMarketStore";
import { useTradeStore } from "@/stores/useTradeStore";
import type { CandleInterval } from "@/lib/types";

const INTERVALS: CandleInterval[] = ["1s", "1m", "5m", "15m"];
const INTERVAL_SECONDS: Record<CandleInterval, number> = {
  "1s": 1,
  "1m": 60,
  "5m": 300,
  "15m": 900,
};

export function PriceChart() {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const currentCandleRef = useRef<CandlestickData<Time> | null>(null);
  const lastLoadedTimeRef = useRef<number>(0);
  const intervalRef = useRef<CandleInterval>("1m");
  const dataReadyRef = useRef(false);

  const [interval, setInterval_] = useState<CandleInterval>("1m");
  const marketId = useMarketStore((s) => s.currentMarketId);
  const lastPrice = useTradeStore((s) => s.lastPrice);

  const loadCandles = useCallback(
    async (iv: CandleInterval) => {
      dataReadyRef.current = false;
      try {
        const resp = await fetchCandles(marketId, iv, 3600);
        const data: CandlestickData<Time>[] = resp.candles.map((c) => ({
          time: c.time as Time,
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        }));
        if (seriesRef.current) {
          seriesRef.current.setData(data);
          const lastCandle = data[data.length - 1] ?? null;
          currentCandleRef.current = lastCandle;
          lastLoadedTimeRef.current = lastCandle
            ? (lastCandle.time as number)
            : 0;
          dataReadyRef.current = true;
        }
      } catch {
        // ignore fetch errors
      }
    },
    [marketId]
  );

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "#0d1117" },
        textColor: "#9ca3af",
        fontFamily: "'Geist Mono', monospace",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: "#1e293b" },
        horzLines: { color: "#1e293b" },
      },
      crosshair: {
        mode: 0,
      },
      rightPriceScale: {
        borderColor: "#1e293b",
      },
      timeScale: {
        borderColor: "#1e293b",
        timeVisible: true,
        secondsVisible: true,
      },
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#22c55e",
      downColor: "#ef4444",
      borderUpColor: "#22c55e",
      borderDownColor: "#ef4444",
      wickUpColor: "#22c55e",
      wickDownColor: "#ef4444",
    });

    chartRef.current = chart;
    seriesRef.current = series;

    loadCandles(intervalRef.current);

    const handleResize = () => {
      if (containerRef.current) {
        chart.applyOptions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
      dataReadyRef.current = false;
    };
  }, [marketId, loadCandles]);

  // Update current candle with live trade price
  useEffect(() => {
    if (!lastPrice || !seriesRef.current || !dataReadyRef.current) return;

    const intervalSec = INTERVAL_SECONDS[intervalRef.current];
    const now = Math.floor(Date.now() / 1000);
    const candleTimeNum = Math.floor(now / intervalSec) * intervalSec;

    // Never update with a time older than the last loaded candle
    if (candleTimeNum < lastLoadedTimeRef.current) return;

    const candleTime = candleTimeNum as Time;
    const prev = currentCandleRef.current;
    const prevTimeNum = prev ? (prev.time as number) : 0;

    try {
      if (prev && prevTimeNum === candleTimeNum) {
        const updated: CandlestickData<Time> = {
          time: candleTime,
          open: prev.open,
          high: Math.max(prev.high, lastPrice),
          low: Math.min(prev.low, lastPrice),
          close: lastPrice,
        };
        seriesRef.current.update(updated);
        currentCandleRef.current = updated;
      } else {
        const newCandle: CandlestickData<Time> = {
          time: candleTime,
          open: lastPrice,
          high: lastPrice,
          low: lastPrice,
          close: lastPrice,
        };
        seriesRef.current.update(newCandle);
        currentCandleRef.current = newCandle;
        lastLoadedTimeRef.current = candleTimeNum;
      }
    } catch {
      // Silently handle edge cases where chart time ordering is violated
    }
  }, [lastPrice]);

  const handleIntervalChange = (iv: CandleInterval) => {
    setInterval_(iv);
    intervalRef.current = iv;
    loadCandles(iv);
  };

  return (
    <div className="flex flex-col h-full bg-[#0d1117] border border-gray-800 rounded-lg overflow-hidden">
      <div className="flex items-center gap-1 px-3 py-1.5 border-b border-gray-800">
        {INTERVALS.map((iv) => (
          <button
            key={iv}
            onClick={() => handleIntervalChange(iv)}
            className={`px-2 py-0.5 text-xs rounded font-mono transition-colors ${
              interval === iv
                ? "bg-blue-600 text-white"
                : "text-gray-400 hover:text-gray-200 hover:bg-gray-800"
            }`}
          >
            {iv}
          </button>
        ))}
      </div>
      <div ref={containerRef} className="flex-1" style={{ minHeight: 0 }} />
    </div>
  );
}
