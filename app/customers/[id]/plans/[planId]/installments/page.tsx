"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AuthGuard from "@/components/AuthGuard";
import { auth, db } from "@/lib/firebase";
import { useAccess } from "@/lib/useAccess";
import { useToast } from "@/components/ToastProvider";
import { downloadCSV } from "@/lib/csv";
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  doc,
  serverTimestamp,
  Timestamp,
  runTransaction,
} from "firebase/firestore";

type Inst = {
  id: string;
  amount?: number;
  status?: "pending" | "paid";
  dueDate?: Timestamp;
  createdAt?: Timestamp;
  ownerId?: string;
  customerId?: string;
  planId?: string;
};

export default function InstallmentsListPage() {
  const router = useRouter();
  const { id, planId } = useParams() as { id: string; planId: string };
  const { uid, canWrite } = useAccess();
  const toast = useToast();

  const [items, setItems] = useState<Inst[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "paid">("all");

  const fmtDate = (ts?: Timestamp) => {
    if (!ts) return "-";
    return new Intl.DateTimeFormat("en-GB").format(ts.toDate());
  };

  useEffect(() => {
    const user = auth.currentUser;
    if (!user || !uid) {
      setItems([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const q = query(
      collection(db, "users", uid, "customers", id, "plans", planId, "installments"),
      orderBy("dueDate", "asc")
    );

    // ✅ Point 53 — Real-time listener
    const unsub = onSnapshot(q, (snap) => {
      const mapped = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })) as Inst[];
      const safe = mapped.filter((x) => {
        if (x.ownerId && x.ownerId !== uid) return false;
        if (x.customerId && x.customerId !== id) return false;
        if (x.planId && x.planId !== planId) return false;
        return true;
      });
      setItems(safe);
      setLoading(false);
    });

    return () => unsub();
  }, [id, planId]);

  const filtered = useMemo(() => {
    if (filter === "all") return items;
    return items.filter((x) => (x.status || "pending") === filter);
  }, [items, filter]);

  // ✅ Transaction Mark Paid
  const markPaid = async (instId: string) => {
    const user = auth.currentUser;
    if (!user || !uid) return toast.error("Not logged in", "Auth");
    if (!canWrite) return toast.error("Read-only access", "Viewer");

    const ref = doc(
      db,
      "users",
      user.uid,
      "customers",
      id,
      "plans",
      planId,
      "installments",
      instId
    );

    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) throw new Error("Not found");

        const data = snap.data() as any;

        if (data.ownerId && data.ownerId !== uid) throw new Error("Access denied");
        if ((data.customerId && data.customerId !== id) || (data.planId && data.planId !== planId)) {
          throw new Error("Mismatch plan/customer");
        }

        if (data.status === "paid") return;

        tx.update(ref, {
          status: "paid",
          paidAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      setItems((prev) => prev.map((x) => (x.id === instId ? { ...x, status: "paid" } : x)));
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to mark paid", "Error");
    }
  };

  const exportCsv = () => {
    const rows: Record<string, any>[] = filtered.map((x) => ({
      DueDate: x.dueDate ? x.dueDate.toDate().toISOString().slice(0, 10) : "",
      Amount: x.amount ?? 0,
      Status: x.status ?? "pending",
    }));

    downloadCSV("plan-installments.csv", rows);
  };

  return (
    <AuthGuard>
      <div style={{ padding: 50, color: "white" }}>
        <h1>Installments</h1>

        <div style={{ marginTop: 12, display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            onClick={() => router.push(`/customers/${id}/plans/${planId}/installments/new`)}
            style={{ padding: "8px 16px" }}
          >
            + New Installment
          </button>

          <button
            onClick={() => router.push(`/customers/${id}/plans/${planId}`)}
            style={{ padding: "8px 16px" }}
          >
            Back to Plan
          </button>

          <button onClick={exportCsv} style={{ padding: "8px 16px" }}>
            Export CSV
          </button>

          <button onClick={() => {}} style={{ padding: "8px 16px" }}>
            Refresh
          </button>
        </div>

        <div style={{ marginTop: 14 }}>
          <label style={{ marginRight: 10 }}>Filter:</label>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            style={{ padding: 8 }}
          >
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
          </select>
        </div>

        <hr style={{ margin: "18px 0", opacity: 0.3 }} />

        {loading ? (
          <p>Loading...</p>
        ) : filtered.length === 0 ? (
          <p>No installments.</p>
        ) : (
          <div style={{ display: "grid", gap: 10, maxWidth: 760 }}>
            {filtered.map((x) => {
              const st = x.status || "pending";
              return (
                <div
                  key={x.id}
                  style={{
                    border: "1px solid rgba(255,255,255,0.15)",
                    padding: 12,
                    borderRadius: 10,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                    <div>
                      <div>
                        <b>Due:</b> {fmtDate(x.dueDate)}
                      </div>
                      <div>
                        <b>Amount:</b> {x.amount ?? 0}
                      </div>
                      <div>
                        <b>Status:</b> {st}
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <button
                        onClick={() =>
                          router.push(`/customers/${id}/plans/${planId}/installments/${x.id}`)
                        }
                        style={{ padding: "8px 12px" }}
                      >
                        Open
                      </button>

                      {st !== "paid" && (
                        <button onClick={() => markPaid(x.id)} style={{ padding: "8px 12px" }}>
                          Mark Paid
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AuthGuard>
  );
}