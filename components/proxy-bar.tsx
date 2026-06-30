"use client";

import { useProxy, useActingUser, PROXY_ENABLED } from "@/lib/proxy";
import { allApprovers, PROXY_GROUPS } from "@/lib/routing";
import { UserCog, X } from "lucide-react";

// Global top strip. Doubles as the prototype banner and the tester "View as"
// picker. Turns indigo while impersonating so it's never mistaken for real auth.
export function ProxyBar() {
  const actingUser = useActingUser();
  const setActingUser = useProxy((s) => s.setActingUser);

  const prototypeNote = (
    <span>
      <span className="font-semibold">Prototype</span> · Demo data only · Built
      for client review
    </span>
  );

  // Proxy disabled (e.g. production build) → plain prototype banner only.
  if (!PROXY_ENABLED) {
    return (
      <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900">
        {prototypeNote}
      </div>
    );
  }

  const roster = allApprovers();
  const impersonating = !!actingUser;

  return (
    <div
      className={
        impersonating
          ? "flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-indigo-700 bg-indigo-600 px-4 py-2 text-xs text-white"
          : "flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900"
      }
    >
      <div className="flex items-center gap-2">
        {impersonating ? (
          <>
            <UserCog className="h-3.5 w-3.5 shrink-0" />
            <span className="font-semibold">Testing as {actingUser!.name}</span>
            <span className="opacity-90">· {actingUser!.role}</span>
          </>
        ) : (
          prototypeNote
        )}
      </div>

      <div className="flex items-center gap-2">
        <label
          htmlFor="proxy-select"
          className={impersonating ? "text-white/90" : "text-amber-900/80"}
        >
          Viewing as
        </label>
        <select
          id="proxy-select"
          value={actingUser?.email ?? ""}
          onChange={(e) =>
            setActingUser(roster.find((r) => r.email === e.target.value) ?? null)
          }
          className="max-w-[16rem] rounded border border-black/10 bg-white px-2 py-1 text-xs text-slate-900"
        >
          <option value="">Admin · see everything</option>
          {PROXY_GROUPS.map((g) => {
            const people = roster.filter((r) => r.group === g);
            if (people.length === 0) return null;
            return (
              <optgroup key={g} label={g}>
                {people.map((r) => (
                  <option key={r.email} value={r.email}>
                    {r.name} — {r.role}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
        {impersonating && (
          <button
            onClick={() => setActingUser(null)}
            className="inline-flex items-center gap-1 rounded bg-white/15 px-2 py-1 font-medium transition-colors hover:bg-white/25"
          >
            <X className="h-3 w-3" /> Exit
          </button>
        )}
      </div>
    </div>
  );
}
