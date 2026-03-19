import type {
  StreamIncomingMessage,
  StreamTransactionMessage,
  StreamReorgMessage,
  ConnectionStatus,
} from "../types";

const STREAM_WS_URL = "wss://interviews-api.sonic.game/ws/stream";
const PING_INTERVAL_MS = 20_000;
const MAX_RECONNECT_DELAY_MS = 30_000;

export type StreamHandler = {
  onTransaction: (msg: StreamTransactionMessage) => void;
  onReorg: (msg: StreamReorgMessage) => void;
  onStatusChange: (status: ConnectionStatus) => void;
};

export class StreamClient {
  private ws: WebSocket | null = null;
  private handler: StreamHandler;
  private reconnectAttempt = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private disposed = false;

  constructor(handler: StreamHandler) {
    this.handler = handler;
  }

  connect(): void {
    if (this.disposed) return;
    this.handler.onStatusChange("connecting");

    try {
      this.ws = new WebSocket(STREAM_WS_URL);
    } catch {
      this.scheduleReconnect();
      return;
    }

    this.ws.onmessage = (ev: MessageEvent) => {
      try {
        const msg = JSON.parse(ev.data as string) as StreamIncomingMessage;
        this.processMessage(msg);
      } catch {
        // ignore malformed
      }
    };

    this.ws.onclose = () => {
      this.cleanup();
      if (!this.disposed) {
        this.handler.onStatusChange("disconnected");
        this.scheduleReconnect();
      }
    };

    this.ws.onerror = () => {};
  }

  private processMessage(msg: StreamIncomingMessage): void {
    switch (msg.type) {
      case "stream_hello":
        this.reconnectAttempt = 0;
        this.handler.onStatusChange("connected");
        this.startPing();
        break;
      case "transaction":
        this.handler.onTransaction(msg);
        break;
      case "reorg":
        this.handler.onReorg(msg);
        break;
      case "pong":
        break;
    }
  }

  private startPing(): void {
    this.stopPing();
    this.pingTimer = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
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
      this.connect();
    }, delay);
  }

  private cleanup(): void {
    this.stopPing();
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
