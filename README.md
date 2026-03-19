# Sonic Perpetual Trading Terminal

A real-time perpetual trading UI for the Sonic Market Feed Service (SMFS), built with Next.js, TypeScript, and WebSocket streaming.

## Architecture

The application follows a strict **data layer / UI layer separation**:

```
┌─────────────────────────────────────────────────┐
│                  UI Layer (React)                │
│  OrderBook │ TradeTape │ Chart │ OrderEntry │ …  │
│          ↑ Zustand selectors (granular)          │
├─────────────────────────────────────────────────┤
│               State Layer (Zustand)              │
│  OrderBookStore │ TradeStore │ ConnectionStore   │
│          ↑ callbacks from WS client              │
├─────────────────────────────────────────────────┤
│              Data Layer (Plain TS)               │
│  MarketFeedClient │ StreamClient │ REST API      │
│  (WebSocket lifecycle, reconnect, seq tracking)  │
└─────────────────────────────────────────────────┘
```

**Key architectural decisions:**

- **`MarketFeedClient` is a plain TypeScript class** — no React dependency. It owns the WebSocket lifecycle (connect, ping/pong, reconnect with exponential backoff, sequence gap detection). It communicates upward via callback handlers, making it testable in isolation.

- **Zustand stores use selector-based subscriptions** — each component subscribes only to the slice it needs (e.g., `useOrderBookStore(s => s.bids)`), preventing cascade re-renders when unrelated state changes.

- **Order book state uses `Map<number, number>`** as the canonical data structure (price → size), converting to sorted arrays only at render time. This makes delta application O(k) where k = number of updated levels, rather than O(n) array manipulation.

- **The chart component is loaded with `next/dynamic` (ssr: false)** since TradingView Lightweight Charts requires browser APIs.

## Performance Decisions

The system must handle 20–50 book deltas/sec + 5–20 trades/sec without jank. Here are the optimizations implemented:

1. **RAF-batched state updates** — WebSocket messages are buffered and flushed once per animation frame via `requestAnimationFrame`. This caps React re-renders at ~60/sec regardless of message throughput, preventing render storms.

2. **Virtualized lists** (`@tanstack/react-virtual`) — Both the order book (~200 price levels) and trade tape (~200 trades) use windowed rendering. Only visible rows are in the DOM, reducing layout cost from O(n) to O(viewport).

3. **Memoized row components** — `OrderBookRow` and `TradeRow` are wrapped in `React.memo`. Combined with stable props from virtualization, this prevents re-rendering rows whose data hasn't changed.

4. **Granular Zustand selectors** — Components subscribe to minimal state slices. The StatusBar only subscribes to `bookRate`/`tradeRate`, not the full order book. This eliminates unnecessary re-renders across unrelated components.

5. **Map-based order book** — Using `Map<number, number>` instead of sorted arrays for the canonical state means each `book_delta` application is O(k) for k updated levels, not O(n log n) for re-sorting.

6. **Ping/pong keepalive** — A 20-second ping interval keeps the WebSocket connection alive and provides latency metrics shown in the status bar.

7. **WebSocket reconnection with exponential backoff** — On disconnect, the client waits 1s, 2s, 4s, ... up to 30s before retrying, with a fresh snapshot fetch before each reconnect.

## Bottlenecks Identified

1. **Sorted array derivation** — Converting the `Map<price, size>` to sorted display arrays runs on every RAF tick. With 200+ levels, the `Array.from().sort()` costs ~0.1ms per frame. Acceptable at 60fps but would degrade at 10x scale. Mitigation: could use a balanced BST (e.g., bintrees) for O(log n) inserts with maintained order.

2. **JSON.parse on every message** — At 50 msgs/sec, parsing adds up. Could be mitigated with a binary protocol (MessagePack/FlatBuffers), but this would require server-side changes.

3. **Single WebSocket per market** — Switching markets tears down and recreates the connection. A multi-stream multiplexed connection would reduce switching latency.

4. **Chart real-time updates** — Each trade triggers a candle update via `series.update()`. At high trade rates, this could cause chart redraws to compete with order book renders for the main thread.

## Scaling Strategy (10x Load)

At 10x load (500 book updates/sec, 200 trades/sec):

1. **Move WebSocket processing to a Web Worker** — Parse JSON and apply deltas off the main thread. Only post the final sorted arrays to the UI thread per animation frame. This eliminates main thread blocking entirely.

2. **SharedArrayBuffer for order book** — Store price levels in a typed array shared between Worker and main thread. Zero-copy updates, no serialization overhead.

3. **Replace sorted arrays with a skip list or B-tree** — Maintain sort order incrementally instead of re-sorting per frame. Reduces derivation cost from O(n log n) to O(k log n) per batch.

4. **Throttle trade tape more aggressively** — At 200 trades/sec, batch to ~10 UI updates/sec for the trade list. Users can't visually process 200 rows/sec anyway.

5. **Use binary WebSocket frames** — Switch to MessagePack or Protocol Buffers. JSON.parse at 500 msgs/sec (~5MB/sec) would become a bottleneck.

6. **Connection pooling** — If supporting multiple markets simultaneously, share a single WebSocket with server-side multiplexing rather than one connection per market.

## Tradeoffs Made

| Decision | Tradeoff |
|---|---|
| **Zustand over Redux** | Simpler API and less boilerplate, but no middleware ecosystem or devtools time-travel. Acceptable for this scope. |
| **Map-based book → sorted array per frame** | Simple to implement and reason about, but O(n log n) per frame. A persistent sorted data structure would be more efficient but adds complexity. |
| **RAF batching in WS client** | Caps at 60 renders/sec which is smooth, but introduces up to 16ms latency between message receipt and display. For a trading UI, this is imperceptible. |
| **`next/dynamic` for chart** | Avoids SSR issues with Lightweight Charts, but means the chart is not part of the initial HTML. Shows a loading state briefly on first load. |
| **happy-dom over jsdom for tests** | Faster test execution, but less accurate browser emulation. Acceptable since we test logic, not DOM behavior. |
| **Single market connection** | Simpler state management than multiplexed multi-market, but switching markets has a brief loading state. |
| **Snapshot reset on seq gap** | Simple and correct, but discards any valid deltas received between the gap and the snapshot response. A more sophisticated approach would buffer and replay. |

## Getting Started

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # Production build
npm test        # Run tests
npm run lint    # ESLint
```

## Tech Stack

- **Next.js 16** (App Router)
- **TypeScript** (strict mode)
- **Zustand** — state management with granular subscriptions
- **@tanstack/react-virtual** — virtualized lists
- **Lightweight Charts** (TradingView) — candlestick charting
- **Tailwind CSS** — styling
- **Vitest** — unit testing
- **GitHub Actions** — CI pipeline

## Data Source

All data comes from the **Sonic Market Feed Service (SMFS)**:
- REST API: `https://interviews-api.sonic.game`
- WebSocket: `wss://interviews-api.sonic.game/ws?marketId=BTC-PERP`
- Solana Stream: `wss://interviews-api.sonic.game/ws/stream`
