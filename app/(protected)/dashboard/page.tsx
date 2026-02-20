"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  collection,
  collectionGroup,
  getCountFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAccess } from "@/lib/useAccess";
import { toYMD } from "@/lib/date";
import SelfCheckPanel from "@/components/SelfCheckPanel";
import { backfillPlansOwnerId, backfillInstallmentsKeys } from "@/lib/backfill";

type InstallmentLite = {
  id: string;
  customerId: string;
  planId: string;
  amount: number;
  status: "pending" | "paid";
  dueDate: any; // Timestamp
};

export default function DashboardPage() {
  const { uid, loading: authLoading, canWrite } = useAccess();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [totalCustomers, setTotalCustomers] = useState(0);
  const [totalPlans, setTotalPlans] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [paidCount, setPaidCount] = useState(0);
  const [next5, setNext5] = useState<InstallmentLite[]>([]);

  async function loadDashboard(currentUid: string, aliveRef?: { alive: boolean }) {
    setLoading(true);
    setError(null);

    try {
      // A) Total customers: users/{uid}/customers
      const customersQ = query(collection(db, "users", currentUid, "customers"));
      const customersCountSnap = await getCountFromServer(customersQ);
      if (aliveRef && !aliveRef.alive) return;
      setTotalCustomers(customersCountSnap.data().count);

      // B) Total plans: collectionGroup("plans") where ownerId==uid
      const plansQ = query(collectionGroup(db, "plans"), where("ownerId", "==", currentUid));
      const plansCountSnap = await getCountFromServer(plansQ);
      if (aliveRef && !aliveRef.alive) return;
      setTotalPlans(plansCountSnap.data().count);

      // C) Pending installments count
      const pendingQ = query(
        collectionGroup(db, "installments"),
        where("ownerId", "==", currentUid),
        where("status", "==", "pending")
      );
      const pendingCountSnap = await getCountFromServer(pendingQ);
      if (aliveRef && !aliveRef.alive) return;
      setPendingCount(pendingCountSnap.data().count);

      // D) Paid installments count
      const paidQ = query(
        collectionGroup(db, "installments"),
        where("ownerId", "==", currentUid),
        where("status", "==", "paid")
      );
      const paidCountSnap = await getCountFromServer(paidQ);
      if (aliveRef && !aliveRef.alive) return;
      setPaidCount(paidCountSnap.data().count);

      // E) Next 5 is real-time (handled by listener below)
    } catch (e: any) {
      if (aliveRef && !aliveRef.alive) return;
      setError(e?.message ?? "Failed to load dashboard");
    } finally {
      if (aliveRef && !aliveRef.alive) return;
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!uid) return;

    const aliveRef = { alive: true };
    loadDashboard(uid, aliveRef);

    // ✅ Point 53 — Real-time next 5 pending
    const next5Q = query(
      collectionGroup(db, "installments"),
      where("ownerId", "==", uid),
      where("status", "==", "pending"),
      orderBy("dueDate", "asc"),
      limit(5)
    );

    const unsub = onSnapshot(
      next5Q,
      (snap) => {
        if (!aliveRef.alive) return;
        const rows: InstallmentLite[] = snap.docs.map((d) => {
          const data = d.data() as any;
          return {
            id: d.id,
            customerId: data.customerId,
            planId: data.planId,
            amount: Number(data.amount ?? 0),
            status: (data.status ?? "pending") as any,
            dueDate: data.dueDate,
          };
        });
        setNext5(rows);
      },
      (err) => {
        if (!aliveRef.alive) return;
        setError(err?.message ?? "Failed to listen");
      }
    );

    return () => {
      aliveRef.alive = false;
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  const paidPct = useMemo(() => {
    const total = pendingCount + paidCount;
    if (total === 0) return 0;
    return Math.round((paidCount / total) * 100);
  }, [pendingCount, paidCount]);

  if (authLoading) return <div style={{ padding: 16 }}>Loading...</div>;
  if (!uid) return <div style={{ padding: 16 }}>Please login.</div>;

  return (
    <div style={{ padding: 16, maxWidth: 980 }}>
      <h1 style={{ fontSize: 22, fontWeight: 900 }}>Dashboard</h1>

      {/* Top buttons */}
      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <Link href="/customers">
          <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}>
            Customers
          </button>
        </Link>

        <Link href="/due">
          <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}>
            Due
          </button>
        </Link>
        <Link href="/admin">
  <button style={{ padding:"10px 12px", borderRadius:8, border:"1px solid #111" }}>Admin</button>
</Link>

        <button
          onClick={() => loadDashboard(uid)}
          disabled={loading}
          style={{
            padding: "10px 12px",
            borderRadius: 8,
            border: "1px solid #111",
            opacity: loading ? 0.7 : 1,
            cursor: loading ? "not-allowed" : "pointer",
          }}
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>

        <Link href="/dashboard">
          <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}>
            Home
          </button>
        </Link>
      </div>

      {/* 🔴 DEV BACKFILL BUTTON - REMOVE AFTER USE */}
      <div style={{ marginTop: 12 }}>
        <button
          onClick={async () => {
            if (!uid) return;
            if (!confirm("Run Backfill? (Dev only)")) return;

            try {
              const a = await backfillPlansOwnerId(uid);
              const b = await backfillInstallmentsKeys(uid);

              alert(
                `Backfill done ✅\nPlans updated: ${a.updated}\nInstallments updated: ${b.updated}`
              );

              // refresh dashboard بعد الإصلاح
              await loadDashboard(uid);
            } catch (e: any) {
              alert(e?.message ?? "Backfill failed");
            }
          }}
          style={{
            padding: "8px 12px",
            borderRadius: 8,
            border: "1px solid crimson",
            background: "#fff0f0",
            color: "crimson",
            fontWeight: 700,
          }}
        >
          Run Backfill (DEV)
        </button>
      </div>

      {error && <p style={{ color: "crimson", marginTop: 12 }}>{error}</p>}

      {/* Summary Cards */}
      <div
        style={{
          marginTop: 16,
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 12,
        }}
      >
        <div style={{ border: "1px solid #eee", borderRadius: 12, padding: 14 }}>
          <div style={{ opacity: 0.75 }}>Total Customers</div>
          <div style={{ fontSize: 26, fontWeight: 900 }}>{loading ? "…" : totalCustomers}</div>
        </div>

        <div style={{ border: "1px solid #eee", borderRadius: 12, padding: 14 }}>
          <div style={{ opacity: 0.75 }}>Total Plans</div>
          <div style={{ fontSize: 26, fontWeight: 900 }}>{loading ? "…" : totalPlans}</div>
        </div>

        <div style={{ border: "1px solid #eee", borderRadius: 12, padding: 14 }}>
          <div style={{ opacity: 0.75 }}>Pending Installments</div>
          <div style={{ fontSize: 26, fontWeight: 900 }}>{loading ? "…" : pendingCount}</div>
        </div>

        <div style={{ border: "1px solid #eee", borderRadius: 12, padding: 14 }}>
          <div style={{ opacity: 0.75 }}>Paid Installments</div>
          <div style={{ fontSize: 26, fontWeight: 900 }}>{loading ? "…" : paidCount}</div>
          <div style={{ marginTop: 6, opacity: 0.75, fontSize: 13 }}>
            Paid rate: {loading ? "…" : `${paidPct}%`}
          </div>
        </div>
      </div>

      {/* ✅ Self-Check */}
      <SelfCheckPanel />

      {/* Next 5 */}
      <div style={{ marginTop: 16, border: "1px solid #eee", borderRadius: 12 }}>
        <div style={{ padding: 14, fontWeight: 900 }}>Next 5 Pending</div>

        {loading ? (
          <div style={{ padding: 14 }}>Loading...</div>
        ) : next5.length === 0 ? (
          <div style={{ padding: 14 }}>No pending installments.</div>
        ) : (
          next5.map((i) => (
            <div
              key={i.id}
              style={{
                padding: 14,
                borderTop: "1px solid #eee",
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <div>
                <div style={{ fontWeight: 800 }}>{i.amount.toLocaleString()}</div>
                <div style={{ opacity: 0.8, fontSize: 14 }}>Due: {toYMD(i.dueDate)}</div>
              </div>

              <Link href={`/customers/${i.customerId}/plans/${i.planId}/installments/${i.id}`}>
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