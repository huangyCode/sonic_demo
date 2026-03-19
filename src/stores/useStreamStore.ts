import { create } from "zustand";
import type {
  StreamTransactionMessage,
  ConnectionStatus,
} from "@/lib/types";

const MAX_TXS = 100;

interface StreamState {
  transactions: StreamTransactionMessage[];
  status: ConnectionStatus;

  addTransaction: (tx: StreamTransactionMessage) => void;
  removeAfterSlot: (rollbackSlot: number) => void;
  setStatus: (status: ConnectionStatus) => void;
  clear: () => void;
}

export const useStreamStore = create<StreamState>((set) => ({
  transactions: [],
  status: "disconnected",

  addTransaction: (tx) =>
    set((s) => ({
      transactions: [tx, ...s.transactions].slice(0, MAX_TXS),
    })),

  removeAfterSlot: (rollbackSlot) =>
    set((s) => ({
      transactions: s.transactions.filter((tx) => tx.slot <= rollbackSlot),
    })),

  setStatus: (status) => set({ status }),
  clear: () => set({ transactions: [], status: "disconnected" }),
}));
