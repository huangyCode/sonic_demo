"use client";

import { useEffect, useRef } from "react";
import { StreamClient } from "@/lib/ws/StreamClient";
import { useStreamStore } from "@/stores/useStreamStore";

export function useStreamFeed() {
  const clientRef = useRef<StreamClient | null>(null);
  const addTransaction = useStreamStore((s) => s.addTransaction);
  const removeAfterSlot = useStreamStore((s) => s.removeAfterSlot);
  const setStatus = useStreamStore((s) => s.setStatus);

  useEffect(() => {
    const client = new StreamClient({
      onTransaction: addTransaction,
      onReorg: (msg) => removeAfterSlot(msg.rollbackSlot),
      onStatusChange: setStatus,
    });

    clientRef.current = client;
    client.connect();

    return () => {
      client.dispose();
      clientRef.current = null;
    };
  }, [addTransaction, removeAfterSlot, setStatus]);
}
