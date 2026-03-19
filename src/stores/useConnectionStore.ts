import { create } from "zustand";
import type { ConnectionStatus } from "@/lib/types";

interface ConnectionState {
  status: ConnectionStatus;
  latency: number;
  bookMsgCount: number;
  tradeMsgCount: number;
  bookRate: number;
  tradeRate: number;

  setStatus: (status: ConnectionStatus) => void;
  setLatency: (ms: number) => void;
  tickBookMsg: () => void;
  tickTradeMsg: () => void;
  resetRates: () => void;
}

export const useConnectionStore = create<ConnectionState>((set) => ({
  status: "disconnected",
  latency: 0,
  bookMsgCount: 0,
  tradeMsgCount: 0,
  bookRate: 0,
  tradeRate: 0,

  setStatus: (status) => set({ status }),
  setLatency: (latency) => set({ latency }),
  tickBookMsg: () => set((s) => ({ bookMsgCount: s.bookMsgCount + 1 })),
  tickTradeMsg: () => set((s) => ({ tradeMsgCount: s.tradeMsgCount + 1 })),

  resetRates: () =>
    set((s) => ({
      bookRate: s.bookMsgCount,
      tradeRate: s.tradeMsgCount,
      bookMsgCount: 0,
      tradeMsgCount: 0,
    })),
}));
