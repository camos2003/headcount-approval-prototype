"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ActingUser } from "./routing";

// ---------------------------------------------------------------------------
// Client-side "Act as / View as" proxy — lets HR testers view and approve AS
// any approver without signing in as that person.
//
// TEST AFFORDANCE ONLY. It changes the in-app view and the name recorded on
// actions; it does NOT touch real Entra/oauth2-proxy auth, and it does NOT
// expand data access (every signed-in tester already sees all sample data).
// Before production with real HR data + per-user restrictions, gate this to
// admins or remove it — and consider flagging proxied approvals in the audit
// trail. Disable at build time with NEXT_PUBLIC_PROXY_ENABLED=false.
// ---------------------------------------------------------------------------
export const PROXY_ENABLED =
  (process.env.NEXT_PUBLIC_PROXY_ENABLED ?? "true").toLowerCase() !== "false";

type ProxyStore = {
  actingUser: ActingUser | null; // null = Admin (see everything; no impersonation)
  setActingUser: (u: ActingUser | null) => void;
};

// Persisted per-browser to localStorage (separate from the shared app data in
// Cosmos) so a tester's chosen identity survives reloads but is theirs alone.
export const useProxy = create<ProxyStore>()(
  persist(
    (set) => ({
      actingUser: null,
      setActingUser: (u) => set({ actingUser: u }),
    }),
    { name: "headcount-proxy" },
  ),
);

// Read the acting user safely across SSR/hydration: returns null on the first
// render (matching the server) and the persisted value after mount.
export function useActingUser(): ActingUser | null {
  const actingUser = useProxy((s) => s.actingUser);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? actingUser : null;
}
