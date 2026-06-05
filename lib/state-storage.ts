// Client-side persistence backend for the Zustand store. Swaps the old
// localStorage for the server-backed /api/state route (which maps onto the
// Mongo collections). Implements the zustand StateStorage string interface;
// wrap with createJSONStorage in the store.

import type { StateStorage } from "zustand/middleware";

export const serverStateStorage: StateStorage = {
  getItem: async (): Promise<string | null> => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) return null;
      // The route returns the persisted shape ({ state, version }); zustand
      // expects that object as a JSON string.
      const data = await res.json();
      return JSON.stringify(data);
    } catch {
      // Offline / API down → fall back to the store's seed initial state.
      return null;
    }
  },

  setItem: async (_name: string, value: string): Promise<void> => {
    // `value` is already the stringified { state, version } blob.
    await fetch("/api/state", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: value,
    });
  },

  removeItem: async (): Promise<void> => {
    // No server-side clear exposed; reset() in the store re-seeds via setItem.
  },
};
