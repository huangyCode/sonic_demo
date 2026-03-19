import { describe, it, expect } from "vitest";
import { formatPrice, formatSize, formatLamports, shortenAddress } from "@/lib/format";

describe("formatPrice", () => {
  it("should format to 1 decimal by default", () => {
    expect(formatPrice(65000.5)).toBe("65000.5");
    expect(formatPrice(65000)).toBe("65000.0");
  });

  it("should support custom decimals", () => {
    expect(formatPrice(65000.123, 2)).toBe("65000.12");
  });
});

describe("formatSize", () => {
  it("should format to 4 decimals by default", () => {
    expect(formatSize(1.5)).toBe("1.5000");
    expect(formatSize(0.0001)).toBe("0.0001");
  });
});

describe("formatLamports", () => {
  it("should convert lamports to SOL", () => {
    expect(formatLamports(5000)).toBe("0.000005");
    expect(formatLamports(1_000_000_000)).toBe("1.000000");
  });
});

describe("shortenAddress", () => {
  it("should shorten long addresses", () => {
    const addr = "5VERv8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp";
    const result = shortenAddress(addr, 4);
    expect(result).toBe("5VER...JLgp");
  });

  it("should not shorten short addresses", () => {
    expect(shortenAddress("abc", 4)).toBe("abc");
  });
});
