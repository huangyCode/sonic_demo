import type {
  HealthResponse,
  MarketsResponse,
  SnapshotResponse,
  CandlesResponse,
  CandleInterval,
  OrderRequest,
  OrderResponse,
  StatsResponse,
  ApiError,
} from "./types";

const BASE_URL = "https://interviews-api.sonic.game";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, init);
  if (!res.ok) {
    const body = (await res.json().catch(() => ({ error: res.statusText }))) as ApiError;
    throw new Error(body.error ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export function fetchHealth(): Promise<HealthResponse> {
  return request<HealthResponse>("/health");
}

export function fetchMarkets(): Promise<MarketsResponse> {
  return request<MarketsResponse>("/markets");
}

export function fetchSnapshot(marketId: string): Promise<SnapshotResponse> {
  return request<SnapshotResponse>(`/markets/${encodeURIComponent(marketId)}/snapshot`);
}

export function fetchCandles(
  marketId: string,
  interval: CandleInterval = "1m",
  limit = 3600
): Promise<CandlesResponse> {
  const params = new URLSearchParams({ interval, limit: String(limit) });
  return request<CandlesResponse>(
    `/markets/${encodeURIComponent(marketId)}/candles?${params}`
  );
}

export function submitOrder(order: OrderRequest): Promise<OrderResponse> {
  return request<OrderResponse>("/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(order),
  });
}

export function fetchStats(): Promise<StatsResponse> {
  return request<StatsResponse>("/stats");
}
