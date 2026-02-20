"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthUid } from "@/lib/useAuthUid";
import { toYMD } from "@/lib/date";

type Plan = {
  id: string;
  ownerId: string;
  name: string;
  totalAmount: number;
  months: number;
  createdAt?: any;
};

type Installment = {
  id: string;
  amount: number;
  status: "pending" | "paid";
  dueDate: Timestamp;
  paidAt?: Timestamp;
};

export default function PlanDetailsPage({
  params,
}: {
  params: { id: string; planId: string };
}) {
  const router = useRouter();
  const { uid, authLoading } = useAuthUid();

  const customerId = params.id;
  const planId = params.planId;

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [plan, setPlan] = useState<Plan | null>(null);
  const [installments, setInstallments] = useState<Installment[]>([]);

  async function loadAll(currentUid: string) {
    setLoading(true);
    setError(null);

    try {
      // Plan
      const pRef = doc(
        db,
        "users",
        currentUid,
        "customers",
        customerId,
        "plans",
        planId
      );
      const pSnap = await getDoc(pRef);

      if (!pSnap.exists()) {
        setPlan(null);
        setInstallments([]);
        setError("Plan not found");
        setLoading(false);
        return;
      }

      const pData = pSnap.data() as any;
      setPlan({
        id: pSnap.id,
        ownerId: pData?.ownerId,
        name: pData?.name ?? "Plan",
        totalAmount: Number(pData?.totalAmount ?? 0),
        months: Number(pData?.months ?? 0),
        createdAt: pData?.createdAt,
      });

      // Installments (latest first or dueDate asc - here: dueDate asc)
      const iQ = query(
        collection(
          db,
          "users",
          currentUid,
          "customers",
          customerId,
          "plans",
          planId,
          "installments"
        ),
        orderBy("dueDate", "asc")
      );

      const iSnap = await getDocs(iQ);

      const iRows: Installment[] = iSnap.docs.map((d) => {
        const data = d.data() as any;
        return {
          id: d.id,
          amount: Number(data?.amount ?? 0),
          status: data?.status ?? "pending",
          dueDate: data?.dueDate,
          paidAt: data?.paidAt,
        };
      });

      setInstallments(iRows);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load plan");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!uid) return;
    loadAll(uid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, customerId, planId]);

  const stats = useMemo(() => {
    const paid = installments.filter((x) => x.status === "paid");
    const pending = installments.filter((x) => x.status === "pending");
    const paidSum = paid.reduce((a, b) => a + (b.amount || 0), 0);
    const pendingSum = pending.reduce((a, b) => a + (b.amount || 0), 0);
    return { paidCount: paid.length, pendingCount: pending.length, paidSum, pendingSum };
  }, [installments]);

  async function togglePaid(inst: Installment) {
    if (!uid) return;

    try {
      setBusy(true);
      setError(null);

      const ref = doc(
        db,
        "users",
        uid,
        "customers",
        customerId,
        "plans",
        planId,
        "installments",
        inst.id
      );

      const nextStatus = inst.status === "paid" ? "pending" : "paid";

      await updateDoc(ref, {
        status: nextStatus,
        updatedAt: Timestamp.now(),
        ...(nextStatus === "paid"
          ? { paidAt: Timestamp.now() }
          : { paidAt: null }),
      });

      // UI update
      setInstallments((prev) =>
        prev.map((x) =>
          x.id === inst.id ? { ...x, status: nextStatus as any } : x
        )
      );
    } catch (e: any) {
      setError(e?.message ?? "Failed to update installment");
    } finally {
      setBusy(false);
    }
  }

  async function deletePlanCascade() {
    if (!uid) return;

    const ok = confirm(
      "Delete plan and ALL installments inside it? This cannot be undone."
    );
    if (!ok) return;

    try {
      setBusy(true);
      setError(null);

      // 1) delete installments
      const iCol = collection(
        db,
        "users",
        uid,
        "customers",
        customerId,
        "plans",
        planId,
        "installments"
      );
      const iSnap = await getDocs(iCol);

      for (const d of iSnap.docs) {
        await deleteDoc(d.ref);
      }

      // 2) delete plan doc
      const pRef = doc(
        db,
        "users",
        uid,
        "customers",
        customerId,
        "plans",
        planId
      );
      await deleteDoc(pRef);

      router.push(`/customers/${customerId}`);
    } catch (e: any) {
      setError(e?.message ?? "Failed to delete plan");
    } finally {
      setBusy(false);
    }
  }

  if (authLoading) return <div style={{ padding: 16 }}>Loading...</div>;
  if (!uid) return <div style={{ padding: 16 }}>Please login.</div>;
  if (loading) return <div style={{ padding: 16 }}>Loading plan...</div>;

  if (!plan) {
    return (
      <div style={{ padding: 16 }}>
        <p>Plan not found.</p>
        <Link href={`/customers/${customerId}`}>
          <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}>
            Back
          </button>
        </Link>
      </div>
    );
  }

  return (
    <div style={{ padding: 16, maxWidth: 980 }}>
      <h1 style={{ fontSize: 22, fontWeight: 900 }}>{plan.name}</h1>

      <div style={{ marginTop: 6, opacity: 0.85 }}>
        Total: {plan.totalAmount.toLocaleString()} • Months: {plan.months}
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <Link href={`/customers/${customerId}`}>
          <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}>
            ← Customer
          </button>
        </Link>

        <Link href={`/customers/${customerId}/plans/${planId}/installments`}>
          <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}>
            Installments List
          </button>
        </Link>

        <Link href={`/customers/${customerId}/plans/${planId}/installments/new`}>
          <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}>
            + Add Installment
          </button>
        </Link>

        <button
          onClick={() => loadAll(uid)}
          style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}
        >
          Refresh
        </button>

        <button
          onClick={deletePlanCascade}
          disabled={busy}
          style={{
            padding: "10px 12px",
            borderRadius: 8,
            border: "1px solid #111",
            color: "crimson",
            opacity: busy ? 0.6 : 1,
          }}
        >
          {busy ? "Working..." : "Delete Plan"}
        </button>
      </div>

      {error && <p style={{ color: "crimson", marginTop: 12 }}>{error}</p>}

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 16 }}>
        <div style={{ border: "1px solid #eee", borderRadius: 12, padding: 12, minWidth: 220 }}>
          <div style={{ fontWeight: 900 }}>Paid</div>
          <div style={{ fontSize: 20 }}>{stats.paidCount}</div>
          <div style={{ opacity: 0.8 }}>Sum: {stats.paidSum.toLocaleString()}</div>
        </div>

        <div style={{ border: "1px solid #eee", borderRadius: 12, padding: 12, minWidth: 220 }}>
          <div style={{ fontWeight: 900 }}>Pending</div>
          <div style={{ fontSize: 20 }}>{stats.pendingCount}</div>
          <div style={{ opacity: 0.8 }}>Sum: {stats.pendingSum.toLocaleString()}</div>
        </div>
      </div>

      <div style={{ marginTop: 16, border: "1px solid #eee", borderRadius: 12 }}>
        <div style={{ padding: 14, fontWeight: 900 }}>Installments (quick view)</div>

        {installments.length === 0 ? (
          <div style={{ padding: 14 }}>No installments yet.</div>
        ) : (
          installments.map((inst, idx) => (
            <div
              key={inst.id}
              style={{
                padding: 14,
                borderTop: idx === 0 ? "none" : "1px solid #eee",
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <div>
                <div style={{ fontWeight: 900 }}>
                  {inst.amount.toLocaleString()} • {toYMD(inst.dueDate)}
                </div>
                <div style={{ opacity: 0.8 }}>{inst.status}</div>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Link href={`/customers/${customerId}/plans/${planId}/installments/${inst.id}`}>
                  <button style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #111" }}>
                    Open
                  </button>
                </Link>

                <button
                  onClick={() => togglePaid(inst)}
                  disabled={busy}
                  style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #111" }}
                >
                  {inst.status === "paid" ? "Mark Pending" : "Mark Paid"}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}