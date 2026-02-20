import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container">
      <div className="card" style={{ padding: 16 }}>
        <h1 className="h1">Page not found</h1>
        <div className="space" />
        <p className="muted">The page you are looking for doesn’t exist.</p>
        <div className="space" />
        <Link href="/dashboard">
          <button className="btn btnPrimary">Go to Dashboard</button>
        </Link>
      </div>
    </div>
  );
}