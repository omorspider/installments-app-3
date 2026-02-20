"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAccess } from "@/lib/useAccess";
import { useToast } from "@/components/ToastProvider";
import { useDebounce } from "@/lib/useDebounce";

type Customer = {
  id: string;
  name: string;
  phone: string;
};

export default function CustomersPage() {
  const router = useRouter();
  const { uid, loading: authLoading, canWrite } = useAccess();
  const safeUid = useMemo(() => uid, [uid]);

  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Customer[]>([]);
  const [qText, setQText] = useState("");

  const qDebounced = useDebounce(qText, 250);

  useEffect(() => {
    if (authLoading) return;
    if (!safeUid) return;
    setLoading(true);

    const colRef = collection(db, `users/${safeUid}/customers`);
    const q = query(colRef, orderBy("createdAt", "desc"));

    // ✅ Point 53 — Real-time listener
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows: Customer[] = snap.docs.map((d) => {
          const data = d.data() as any;
          return {
            id: d.id,
            name: data?.name ?? "",
            phone: data?.phone ?? "",
          };
        });
        setItems(rows);
        setLoading(false);
      },
      (err) => {
        toast.error(err?.message || "Failed to load customers", "Error");
        setLoading(false);
      }
    );

    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, safeUid]);

  const filtered = useMemo(() => {
    const t = qDebounced.trim().toLowerCase();
    if (!t) return items;
    return items.filter(
      (c) =>
        c.name.toLowerCase().includes(t) || c.phone.toLowerCase().includes(t)
    );
  }, [items, qDebounced]);

  if (authLoading) return <div style={{ padding: 16 }}>Loading...</div>;

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 16 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <h1 style={{ fontSize: 22, fontWeight: 900, margin: 0 }}>Customers</h1>

        <div style={{ display: "flex", gap: 10 }}>
          {canWrite && (
          <button
            onClick={() => router.push("/customers/new")}
            style={{
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid #111",
              background: "#111",
              color: "white",
              cursor: "pointer",
              fontWeight: 800,
            }}
          >
            + New Customer
          </button>
          )}

          <button
            onClick={() => toast.success("Realtime is ON ✅", "Info")}
            style={{
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid #ddd",
              background: "white",
              cursor: "pointer",
              fontWeight: 700,
            }}
          >
            Refresh
          </button>
        </div>
      </div>

      <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
        <input
          value={qText}
          onChange={(e) => setQText(e.target.value)}
          placeholder="Search by name or phone..."
          style={{
            padding: 10,
            borderRadius: 12,
            border: "1px solid #ddd",
          }}
        />
      </div>

      <div style={{ marginTop: 12 }}>
        {loading ? (
          <div>Loading...</div>
        ) : filtered.length === 0 ? (
          <div style={{ color: "#666" }}>No customers yet.</div>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {filtered.map((c) => (
              <div
                key={c.id}
                onClick={() => router.push(`/customers/${c.id}`)}
                style={{
                  border: "1px solid #eee",
                  borderRadius: 14,
                  padding: 12,
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <div style={{ display: "grid", gap: 4 }}>
                  <div style={{ fontWeight: 900 }}>{c.name}</div>
                  <div style={{ fontSize: 13, color: "#666" }}>{c.phone}</div>
                </div>

                <div style={{ fontSize: 12, color: "#666" }}>Open →</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}