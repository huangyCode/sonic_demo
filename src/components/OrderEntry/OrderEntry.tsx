"use client";

import React, { useState, useCallback, useMemo } from "react";
import { submitOrder } from "@/lib/api";
import { useMarketStore } from "@/stores/useMarketStore";
import { useOrderBookStore } from "@/stores/useOrderBookStore";
import { Toast, type ToastType } from "@/components/Toast/Toast";

const TICK_SIZE = 0.1;
const MIN_SIZE = 0.001;
const MAX_DEVIATION = 0.1;

export function OrderEntry() {
  const marketId = useMarketStore((s) => s.currentMarketId);
  const midPrice = useOrderBookStore((s) => s.midPrice);
  const bestBid = useOrderBookStore((s) => s.bids[0]?.price ?? 0);
  const bestAsk = useOrderBookStore((s) => s.asks[0]?.price ?? 0);

  const base = marketId.split("-")[0];
  const quote = "USDT";

  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [orderType, setOrderType] = useState<"limit" | "market">("limit");
  const [price, setPrice] = useState("");
  const [amount, setAmount] = useState("");
  const [unit, setUnit] = useState<"base" | "quote">("base");
  const [submitting, setSubmitting] = useState(false);

  const [toast, setToast] = useState<{ type: ToastType; message: string; visible: boolean }>({
    type: "success",
    message: "",
    visible: false,
  });

  const showToast = useCallback((type: ToastType, message: string) => {
    setToast({ type, message, visible: true });
  }, []);

  const hideToast = useCallback(() => {
    setToast((prev) => ({ ...prev, visible: false }));
  }, []);

  const computedSize = useMemo((): number => {
    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) return 0;
    if (unit === "base") return val;
    const refPrice =
      orderType === "limit" && parseFloat(price) > 0 ? parseFloat(price) : midPrice;
    return refPrice > 0 ? val / refPrice : 0;
  }, [amount, unit, price, orderType, midPrice]);

  const validateOrder = useCallback((): string | null => {
    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) return "Please enter the order amount.";

    if (unit === "base" && val < MIN_SIZE) {
      return `Minimum order size is ${MIN_SIZE} ${base}.`;
    }
    if (unit === "quote") {
      if (midPrice <= 0) return "Market price unavailable. Please try again later.";
      if (val / midPrice < MIN_SIZE) return `Order value too small (min ${MIN_SIZE} ${base}).`;
    }
    if (computedSize <= 0) return "Unable to calculate order size. No price available.";

    if (orderType === "limit") {
      const priceNum = parseFloat(price);
      if (isNaN(priceNum) || priceNum <= 0) return "Please enter the limit price.";

      const remainder = Math.abs((priceNum * 10) % 1);
      if (remainder > 0.01 && remainder < 0.99) {
        return `Price must be a multiple of ${TICK_SIZE}.`;
      }

      if (midPrice > 0) {
        const deviation = Math.abs(priceNum - midPrice) / midPrice;
        if (deviation > MAX_DEVIATION) {
          return `Price deviates ${(deviation * 100).toFixed(1)}% from market price. Maximum allowed: ${(MAX_DEVIATION * 100).toFixed(0)}%.`;
        }
      }
    }

    return null;
  }, [amount, unit, price, orderType, midPrice, base, computedSize]);

  const getCrossingWarning = useCallback((): string | null => {
    if (orderType !== "limit") return null;
    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum <= 0) return null;

    if (side === "buy" && bestAsk > 0 && priceNum >= bestAsk) {
      return `Buy price ≥ best ask (${bestAsk.toFixed(1)}). Order will be filled immediately as a taker.`;
    }
    if (side === "sell" && bestBid > 0 && priceNum <= bestBid) {
      return `Sell price ≤ best bid (${bestBid.toFixed(1)}). Order will be filled immediately as a taker.`;
    }
    return null;
  }, [orderType, price, side, bestAsk, bestBid]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();

      const error = validateOrder();
      if (error) {
        showToast("error", error);
        return;
      }

      const crossing = getCrossingWarning();
      if (crossing) {
        showToast("warning", crossing);
      }

      const sizeNum = parseFloat(computedSize.toFixed(6));
      setSubmitting(true);
      try {
        const resp = await submitOrder({
          marketId,
          side,
          type: orderType,
          size: sizeNum,
          ...(orderType === "limit" ? { price: parseFloat(price) } : {}),
        });
        showToast(
          "success",
          `Order submitted successfully. ID: ${resp.orderId}`
        );
        setAmount("");
        setPrice("");
      } catch (err) {
        showToast(
          "error",
          err instanceof Error ? err.message : "Order submission failed. Please try again."
        );
      } finally {
        setSubmitting(false);
      }
    },
    [marketId, side, orderType, price, computedSize, validateOrder, getCrossingWarning, showToast]
  );

  const isBuy = side === "buy";

  return (
    <>
      <Toast
        type={toast.type}
        message={toast.message}
        visible={toast.visible}
        onClose={hideToast}
      />

      <div className="flex flex-col h-full bg-[#0d1117] border border-gray-800 rounded-lg overflow-hidden">
        <div className="px-3 py-2 border-b border-gray-800">
          <h3 className="text-sm font-semibold text-gray-200">Place Order</h3>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3 p-3">
          {/* Side Toggle */}
          <div className="grid grid-cols-2 gap-1 p-0.5 bg-gray-900 rounded">
            <button
              type="button"
              onClick={() => setSide("buy")}
              className={`py-1.5 text-xs font-semibold rounded transition-colors ${
                isBuy ? "bg-green-600 text-white" : "text-gray-400 hover:text-gray-200"
              }`}
            >
              Buy / Long
            </button>
            <button
              type="button"
              onClick={() => setSide("sell")}
              className={`py-1.5 text-xs font-semibold rounded transition-colors ${
                !isBuy ? "bg-red-600 text-white" : "text-gray-400 hover:text-gray-200"
              }`}
            >
              Sell / Short
            </button>
          </div>

          {/* Order Type */}
          <div className="grid grid-cols-2 gap-1 p-0.5 bg-gray-900 rounded">
            <button
              type="button"
              onClick={() => setOrderType("limit")}
              className={`py-1 text-xs rounded transition-colors ${
                orderType === "limit"
                  ? "bg-gray-700 text-white"
                  : "text-gray-400 hover:text-gray-200"
              }`}
            >
              Limit
            </button>
            <button
              type="button"
              onClick={() => setOrderType("market")}
              className={`py-1 text-xs rounded transition-colors ${
                orderType === "market"
                  ? "bg-gray-700 text-white"
                  : "text-gray-400 hover:text-gray-200"
              }`}
            >
              Market
            </button>
          </div>

          {/* Price (limit only) */}
          {orderType === "limit" && (
            <div>
              <label className="block text-[10px] text-gray-500 mb-1">Price ({quote})</label>
              <input
                type="number"
                step="0.1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder={midPrice ? midPrice.toFixed(1) : "0.0"}
                className="w-full px-2 py-1.5 text-xs font-mono bg-gray-900 border border-gray-700 rounded text-gray-200 focus:outline-none focus:border-blue-500"
              />
            </div>
          )}

          {/* Amount with currency selector */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] text-gray-500">Amount</label>
              {amount && parseFloat(amount) > 0 && unit === "quote" && computedSize > 0 && (
                <span className="text-[10px] text-gray-500 font-mono">
                  ≈ {computedSize.toFixed(6)} {base}
                </span>
              )}
              {amount && parseFloat(amount) > 0 && unit === "base" && midPrice > 0 && (
                <span className="text-[10px] text-gray-500 font-mono">
                  ≈ {(parseFloat(amount) * midPrice).toFixed(2)} {quote}
                </span>
              )}
            </div>
            <div className="flex bg-gray-900 border border-gray-700 rounded focus-within:border-blue-500 overflow-hidden">
              <input
                type="number"
                step={unit === "base" ? "0.001" : "1"}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={unit === "base" ? "0.000" : "0.00"}
                className="flex-1 min-w-0 px-2 py-1.5 text-xs font-mono bg-transparent text-gray-200 focus:outline-none"
              />
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as "base" | "quote")}
                className="px-2 py-1.5 text-xs font-semibold bg-gray-800 text-gray-300 border-l border-gray-700 cursor-pointer focus:outline-none hover:bg-gray-700 transition-colors"
              >
                <option value="base">{base}</option>
                <option value="quote">{quote}</option>
              </select>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className={`w-full py-2 text-xs font-bold rounded transition-colors ${
              isBuy
                ? "bg-green-600 hover:bg-green-500 text-white"
                : "bg-red-600 hover:bg-red-500 text-white"
            } disabled:opacity-50`}
          >
            {submitting ? "Submitting..." : `${isBuy ? "Buy" : "Sell"} ${base}`}
          </button>
        </form>
      </div>
    </>
  );
}
