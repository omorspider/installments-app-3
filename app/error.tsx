"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container">
      <div className="card" style={{ padding: 16 }}>
        <h1 className="h1">Something went wrong</h1>
        <div className="space" />
        <p className="muted" style={{ whiteSpace: "pre-wrap" }}>
          {error?.message || "Unknown error"}
        </p>
        <div className="space" />
        <button className="btn btnPrimary" onClick={reset}>
          Try again
        </button>
      </div>
    </div>
  );
}