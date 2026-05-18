"use client";

import { useEffect } from "react";

/**
 * Global error boundary — catches errors thrown inside the root layout itself
 * (e.g. the <Nav> component or the layout wrapper). Because it replaces the
 * entire document, it must render its own <html> and <body> tags.
 *
 * P1-07 remediation: critical errors are logged here as a last-resort catch.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[HeadcountPortal] Critical global error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          display: "flex",
          minHeight: "100vh",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#fef2f2",
          fontFamily: "system-ui, sans-serif",
          padding: "1.5rem",
          textAlign: "center",
        }}
      >
        <div
          style={{
            border: "1px solid #fecaca",
            borderRadius: "0.5rem",
            backgroundColor: "#fff1f2",
            padding: "2rem",
            maxWidth: "28rem",
            width: "100%",
          }}
        >
          <h2
            style={{
              fontSize: "1.125rem",
              fontWeight: 600,
              color: "#991b1b",
              marginBottom: "0.5rem",
            }}
          >
            Something went wrong
          </h2>
          <p
            style={{
              fontSize: "0.875rem",
              color: "#b91c1c",
              marginBottom: "0.25rem",
            }}
          >
            A critical error occurred. Please refresh the page.
          </p>
          <p
            style={{
              fontSize: "0.75rem",
              color: "#ef4444",
              marginBottom: "1.5rem",
            }}
          >
            If the problem persists, contact{" "}
            <a
              href="mailto:chuck.amos@vomela.com"
              style={{ color: "#b91c1c", textDecoration: "underline" }}
            >
              chuck.amos@vomela.com
            </a>
            .
          </p>
          <button
            onClick={reset}
            style={{
              borderRadius: "0.375rem",
              backgroundColor: "#b91c1c",
              padding: "0.5rem 1.25rem",
              fontSize: "0.875rem",
              fontWeight: 500,
              color: "#fff",
              cursor: "pointer",
              border: "none",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
