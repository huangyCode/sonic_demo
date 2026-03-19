import { describe, it, expect } from "vitest";
import { applyDeltas, sortedBids, sortedAsks } from "@/lib/orderbook";

describe("applyDeltas", () => {
  it("should add new levels", () => {
    const map = new Map<number, number>();
    const result = applyDeltas(map, [
      { price: 100, size: 1.5 },
      { price: 200, size: 2.0 },
    ], "bid");
    expect(result.size).toBe(2);
    expect(result.get(100)).toBe(1.5);
    expect(result.get(200)).toBe(2.0);
  });

  it("should update existing levels", () => {
    const map = new Map([[100, 1.0]]);
    const result = applyDeltas(map, [{ price: 100, size: 3.0 }], "bid");
    expect(result.get(100)).toBe(3.0);
  });

  it("should remove levels with size 0", () => {
    const map = new Map([
      [100, 1.0],
      [200, 2.0],
    ]);
    const result = applyDeltas(map, [{ price: 100, size: 0 }], "bid");
    expect(result.size).toBe(1);
    expect(result.has(100)).toBe(false);
    expect(result.get(200)).toBe(2.0);
  });

  it("should not mutate original map", () => {
    const map = new Map([[100, 1.0]]);
    applyDeltas(map, [{ price: 100, size: 0 }], "bid");
    expect(map.get(100)).toBe(1.0);
  });
});

describe("sortedBids", () => {
  it("should sort by price descending", () => {
    const map = new Map([
      [100, 1.0],
      [300, 3.0],
      [200, 2.0],
    ]);
    const result = sortedBids(map);
    expect(result[0].price).toBe(300);
    expect(result[1].price).toBe(200);
    expect(result[2].price).toBe(100);
  });

  it("should calculate cumulative size", () => {
    const map = new Map([
      [100, 1.0],
      [200, 2.0],
      [300, 3.0],
    ]);
    const result = sortedBids(map);
    // Sorted: 300(3), 200(2), 100(1) -> cum: 3, 5, 6
    expect(result[0].cumSize).toBe(3.0);
    expect(result[1].cumSize).toBe(5.0);
    expect(result[2].cumSize).toBe(6.0);
  });

  it("should calculate depth percent", () => {
    const map = new Map([
      [100, 1.0],
      [200, 1.0],
    ]);
    const result = sortedBids(map);
    // 200(1) cum=1 -> 50%, 100(1) cum=2 -> 100%
    expect(result[0].depthPercent).toBe(50);
    expect(result[1].depthPercent).toBe(100);
  });

  it("should limit results", () => {
    const map = new Map<number, number>();
    for (let i = 0; i < 100; i++) map.set(i, 1);
    const result = sortedBids(map, 10);
    expect(result.length).toBe(10);
  });
});

describe("sortedAsks", () => {
  it("should sort by price ascending", () => {
    const map = new Map([
      [300, 3.0],
      [100, 1.0],
      [200, 2.0],
    ]);
    const result = sortedAsks(map);
    expect(result[0].price).toBe(100);
    expect(result[1].price).toBe(200);
    expect(result[2].price).toBe(300);
  });

  it("should calculate cumulative size ascending", () => {
    const map = new Map([
      [100, 1.0],
      [200, 2.0],
      [300, 3.0],
    ]);
    const result = sortedAsks(map);
    expect(result[0].cumSize).toBe(1.0);
    expect(result[1].cumSize).toBe(3.0);
    expect(result[2].cumSize).toBe(6.0);
  });
});
