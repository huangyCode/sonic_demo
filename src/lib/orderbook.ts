import type { OrderBookLevel, DisplayLevel } from "./types";

/**
 * Round price to 1 decimal to avoid floating-point key mismatches.
 * The API occasionally sends e.g. 69298.40000000001 instead of 69298.4,
 * which creates phantom duplicate levels in the Map.
 */
function normalizePrice(p: number): number {
  return Math.round(p * 10) / 10;
}

const MAX_LEVELS = 100;

export function applyDeltas(
  levels: Map<number, number>,
  updates: OrderBookLevel[],
  side: "bid" | "ask"
): Map<number, number> {
  const next = new Map(levels);
  for (const { price, size } of updates) {
    const p = normalizePrice(price);
    if (size === 0) {
      next.delete(p);
    } else {
      next.set(p, size);
    }
  }

  // Trim stale far-away levels to prevent unbounded accumulation.
  // Keep the N most relevant: highest bids, lowest asks.
  if (next.size > MAX_LEVELS) {
    const sorted = Array.from(next.keys()).sort(
      side === "bid" ? (a, b) => b - a : (a, b) => a - b
    );
    for (let i = MAX_LEVELS; i < sorted.length; i++) {
      next.delete(sorted[i]);
    }
  }

  return next;
}

export function sortedBids(map: Map<number, number>, limit = 25): DisplayLevel[] {
  const entries = Array.from(map.entries())
    .sort((a, b) => b[0] - a[0])
    .slice(0, limit);

  let cum = 0;
  const levels: DisplayLevel[] = entries.map(([price, size]) => {
    cum += size;
    return { price, size, cumSize: cum, depthPercent: 0 };
  });

  if (levels.length > 0) {
    const maxCum = levels[levels.length - 1].cumSize;
    for (const l of levels) {
      l.depthPercent = maxCum > 0 ? (l.cumSize / maxCum) * 100 : 0;
    }
  }
  return levels;
}

export function sortedAsks(map: Map<number, number>, limit = 25): DisplayLevel[] {
  const entries = Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .slice(0, limit);

  let cum = 0;
  const levels: DisplayLevel[] = entries.map(([price, size]) => {
    cum += size;
    return { price, size, cumSize: cum, depthPercent: 0 };
  });

  if (levels.length > 0) {
    const maxCum = levels[levels.length - 1].cumSize;
    for (const l of levels) {
      l.depthPercent = maxCum > 0 ? (l.cumSize / maxCum) * 100 : 0;
    }
  }
  return levels;
}
