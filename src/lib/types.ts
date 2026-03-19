// ── REST Response Types ──

export interface HealthResponse {
  ok: boolean;
  serverTime: number;
  markets: string[];
  wsUrl: string;
}

export interface MarketInfo {
  marketId: string;
  base: string;
  quote: string;
}

export interface MarketsResponse {
  markets: MarketInfo[];
}

export interface OrderBookLevel {
  price: number;
  size: number;
}

export interface Trade {
  tradeId: string;
  ts: number;
  price: number;
  size: number;
  side: "buy" | "sell";
}

export interface SnapshotResponse {
  marketId: string;
  ts: number;
  midPrice: number;
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
  recentTrades: Trade[];
}

export interface Candle {
  time: number; // Unix SECONDS
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  trades: number;
}

export type CandleInterval = "1s" | "1m" | "5m" | "15m";

export interface CandlesResponse {
  marketId: string;
  interval: string;
  candles: Candle[];
}

export interface OrderRequest {
  marketId: string;
  side: "buy" | "sell";
  type: "limit" | "market";
  price?: number;
  size: number;
}

export interface OrderResponse {
  accepted: boolean;
  orderId: string;
  ts: number;
}

export interface MarketStats {
  bookUpdatesPerSecond: number;
  tradesPerSecond: number;
  currentSeq: number;
}

export interface StatsResponse {
  markets: Record<string, MarketStats>;
  connectedClients: number;
}

export interface ApiError {
  error: string;
}

// ── WebSocket Message Types (Market Feed) ──

export interface WsHelloMessage {
  type: "hello";
  serverTime: number;
  marketId: string;
}

export interface WsBookDeltaMessage {
  type: "book_delta";
  marketId: string;
  ts: number;
  seq: number;
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
}

export interface WsTradeMessage {
  type: "trade";
  marketId: string;
  ts: number;
  tradeId: string;
  price: number;
  size: number;
  side: "buy" | "sell";
}

export interface WsResetMessage {
  type: "reset";
  reason: string;
  ts: number;
}

export interface WsPongMessage {
  type: "pong";
  ts: number;
}

export interface WsPingMessage {
  type: "ping";
}

export type WsIncomingMessage =
  | WsHelloMessage
  | WsBookDeltaMessage
  | WsTradeMessage
  | WsResetMessage
  | WsPongMessage;

// ── WebSocket Message Types (Solana Stream) ──

export interface StreamFilters {
  programs: string[];
  accounts: string[];
}

export interface StreamHelloMessage {
  type: "stream_hello";
  serverTime: number;
  filters: StreamFilters;
}

export interface StreamInstruction {
  programId: string;
  accounts: string[];
  data: string;
}

export interface StreamTransactionMessage {
  type: "transaction";
  signature: string;
  slot: number;
  blockTime: number | null;
  fee: number;
  computeUnitsConsumed: number;
  err: Record<string, unknown> | null;
  accounts: string[];
  programIds: string[];
  instructions: StreamInstruction[];
  seq: number;
}

export interface StreamReorgMessage {
  type: "reorg";
  rollbackSlot: number;
  ts: number;
}

export type StreamIncomingMessage =
  | StreamHelloMessage
  | StreamTransactionMessage
  | StreamReorgMessage
  | WsPongMessage;

// ── Store Types ──

export type ConnectionStatus = "disconnected" | "connecting" | "connected" | "reconnecting";

export interface DisplayLevel extends OrderBookLevel {
  cumSize: number;
  depthPercent: number;
}
