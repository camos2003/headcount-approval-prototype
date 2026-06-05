// Next.js boot hook — runs once when the server process starts, before it
// handles requests. We use it as the app's pre-start migration: ensure the
// Mongo (Cosmos) collections + indexes exist. Best-effort — if Cosmos is
// briefly unreachable at boot we log and continue; the API route re-runs
// ensureSchema() (cached) on first request as a fallback.

export async function register() {
  // Only the Node.js server runtime can talk to Mongo (not the edge runtime).
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureSchema } = await import("@/lib/migrate");
    const { redactMongoError } = await import("@/lib/mongo");
    try {
      await ensureSchema();
      console.log("[migrate] hr schema ensured (collections + indexes)");
    } catch (e) {
      // Redacted — a boot failure is usually a connection error, which the
      // driver stamps with the credentialed URI. Never log the raw error.
      console.error(
        "[migrate] ensureSchema failed at boot; will retry on first request:",
        redactMongoError(e),
      );
    }
  }
}
