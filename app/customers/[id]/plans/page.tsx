"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { listPlans } from "@/lib/plans";
import type { Plan } from "@/lib/types";

export default function CustomerPlansPage({ params }: { params: { id: string } }) {
  const customerId = params.id;

  const [uid, setUid] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Plan[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function load(u: string) {
    try {
      setLoading(true);
      setError(null);
      const data = await listPlans(u, customerId);
      setRows(data);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load plans");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) {
        setUid(null);
        setLoading(false);
        return;
      }
      setUid(u.uid);
      await load(u.uid);
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerId]);

  if (loading) return <div style={{ padding: 16 }}>Loading...</div>;
  if (!uid) return <div style={{ padding: 16 }}>Please login.</div>;

  return (
    <div style={{ padding: 16, maxWidth: 720 }}>
      <h1 style={{ fontSize: 22, fontWeight: 700 }}>Plans</h1>

      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <Link href={`/customers/${customerId}/plans/new`}>
          <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}>
            + New Plan
          </button>
        </Link>

        <Link href={`/customers/${customerId}`}>
          <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}>
            ← Back to Customer
          </button>
        </Link>

        <button
          onClick={() => load(uid)}
          style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}
        >
          Refresh
        </button>
      </div>

      {error && <p style={{ color: "crimson", marginTop: 12 }}>{error}</p>}

      <div style={{ marginTop: 16, border: "1px solid #eee", borderRadius: 12 }}>
        {rows.length === 0 ? (
          <div style={{ padding: 16 }}>No plans yet.</div>
        ) : (
          rows.map((p) => (
            <div
              key={p.id}
              style={{
                padding: 14,
                borderTop: "1px solid #eee",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {p.name}
                </div>
                <div style={{ opacity: 0.8, fontSize: 14 }}>
                  Total: {Number(p.totalAmount ?? 0).toLocaleString()} • Months: {p.months ?? "-"}
                </div>
              </div>

              <Link href={`/customers/${customerId}/plans/${p.id}`}>
                <button style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #111" }}>
                  Open
                </button>
              </Link>
            </div>
          ))
        )}
      </div>
    </div>
  );
}