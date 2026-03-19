import type {
  WsIncomingMessage,
  WsBookDeltaMessage,
  WsTradeMessage,
  WsResetMessage,
  ConnectionStatus,
} from "../types";

const WS_BASE = "wss://interviews-api.sonic.game/ws";
const PING_INTERVAL_MS = 20_000;
const MAX_RECONNECT_DELAY_MS = 30_000;

export type MessageHandler = {
  onBookDelta: (msg: WsBookDeltaMessage) => void;
  onTrade: (msg: WsTradeMessage) => void;
  onReset: (msg: WsResetMessage) => void;
  onStatusChange: (status: ConnectionStatus) => void;
  onLatency: (ms: number) => void;
  onSnapshotReset: (marketId: string) => Promise<void>;
};

export class MarketFeedClient {
  private ws: WebSocket | null = null;
  private marketId: string;
  private handler: MessageHandler;
  private lastSeq = -1;
  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private pingSentAt = 0;
  private disposed = false;
  private isResetting = false;

  // RAF batching
  private buffer: WsIncomingMessage[] = [];
  private rafId: number | null = null;

  constructor(marketId: string, handler: MessageHandler) {
    this.marketId = marketId;
    this.handler = handler;
  }

  connect(): void {
    if (this.disposed) return;
    this.handler.onStatusChange("connecting");

    try {
      this.ws = new WebSocket(`${WS_BASE}?marketId=${this.marketId}`);
    } catch {
      this.scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      // hello message will confirm connection
    };

    this.ws.onmessage = (ev: MessageEvent) => {
      try {
        const msg = JSON.parse(ev.data as string) as WsIncomingMessage;
        this.buffer.push(msg);
        this.scheduleFlush();
      } catch {
        // ignore malformed messages
      }
    };

    this.ws.onclose = () => {
      this.cleanup();
      if (!this.disposed) {
        this.handler.onStatusChange("disconnected");
        this.scheduleReconnect();
      }
    };

    this.ws.onerror = () => {
      // onclose will fire after onerror
    };
  }

  private scheduleFlush(): void {
    if (this.rafId !== null) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      this.flushBuffer();
    });
  }

  private flushBuffer(): void {
    const msgs = this.buffer;
    this.buffer = [];

    for (const msg of msgs) {
      this.processMessage(msg);
    }
  }

  private processMessage(msg: WsIncomingMessage): void {
    switch (msg.type) {
      case "hello":
        this.reconnectAttempt = 0;
        this.handler.onStatusChange("connected");
        this.startPing();
        break;

      case "book_delta":
        if (this.isResetting) break;
        this.handleBookDelta(msg);
        break;

      case "trade":
        this.handler.onTrade(msg);
        break;

      case "reset":
        this.handleReset(msg);
        break;

      case "pong":
        if (this.pingSentAt > 0) {
          this.handler.onLatency(Date.now() - this.pingSentAt);
          this.pingSentAt = 0;
        }
        break;
    }
  }

  private handleBookDelta(msg: WsBookDeltaMessage): void {
    // First delta after connect or after snapshot reset -- accept unconditionally
    if (this.lastSeq === -1) {
      this.lastSeq = msg.seq;
      this.handler.onBookDelta(msg);
      return;
    }

    if (msg.seq === this.lastSeq + 1) {
      // Normal continuous sequence
      this.lastSeq = msg.seq;
      this.handler.onBookDelta(msg);
    } else if (msg.seq <= this.lastSeq) {
      // Duplicate or stale -- ignore
    } else {
      // Gap detected: msg.seq > lastSeq + 1
      // Reset seq to -1 so after snapshot reset the next delta is accepted
      this.lastSeq = -1;
      this.resetSnapshot();
    }
  }

  private async resetSnapshot(): Promise<void> {
    if (this.isResetting) return;
    this.isResetting = true;
    try {
      await this.handler.onSnapshotReset(this.marketId);
    } catch {
      // if snapshot fetch fails, try again on next gap
    } finally {
      // Reset seq so the next delta is accepted as the new baseline
      this.lastSeq = -1;
      this.isResetting = false;
    }
  }

  private handleReset(msg: WsResetMessage): void {
    this.handler.onReset(msg);
    this.lastSeq = -1;
    this.resetSnapshot();
  }

  private startPing(): void {
    this.stopPing();
    this.pingTimer = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.pingSentAt = Date.now();
        this.ws.send(JSON.stringify({ type: "ping" }));
      }
    }, PING_INTERVAL_MS);
  }

  private stopPing(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.disposed) return;
    this.handler.onStatusChange("reconnecting");

    const delay = Math.min(
      1000 * Math.pow(2, this.reconnectAttempt),
      MAX_RECONNECT_DELAY_MS
    );
    this.reconnectAttempt++;

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.lastSeq = -1;
      // Fetch fresh snapshot then reconnect WS
      this.handler
        .onSnapshotReset(this.marketId)
        .catch(() => {})
        .finally(() => this.connect());
    }, delay);
  }

  private cleanup(): void {
    this.stopPing();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.buffer = [];
  }

  switchMarket(newMarketId: string): void {
    this.marketId = newMarketId;
    this.lastSeq = -1;
    this.reconnectAttempt = 0;
    this.dispose();
    this.disposed = false;
    this.connect();
  }

  dispose(): void {
    this.disposed = true;
    this.cleanup();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.onerror = null;
      this.ws.onmessage = null;
      this.ws.close();
      this.ws = null;
    }
  }
}
