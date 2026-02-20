"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import AuthGuard from "@/components/AuthGuard";
import { auth, db } from "@/lib/firebase";
import { useAccess } from "@/lib/useAccess";
import { useToast } from "@/components/ToastProvider";
import { useConfirm } from "@/components/ConfirmProvider";
import { deleteInstallmentSafe, markInstallmentPaidSafe } from "@/lib/installmentsActions";
import {
  doc,
  getDoc,
  serverTimestamp,
  updateDoc,
  Timestamp,
} from "firebase/firestore";

type InstDoc = {
  ownerId?: string;
  customerId?: string;
  planId?: string;
  amount?: number;
  status?: "pending" | "paid";
  dueDate?: Timestamp;
};

export default function InstallmentDetailsPage() {
  const router = useRouter();
  const { uid, canWrite } = useAccess();
  const toast = useToast();
  const confirm = useConfirm();
  const { id, planId, instId } = useParams() as {
    id: string;
    planId: string;
    instId: string;
  };

  const [amount, setAmount] = useState<string>("");
  const [dueDate, setDueDate] = useState<string>(""); // YYYY-MM-DD
  const [status, setStatus] = useState<"pending" | "paid">("pending");
  const [loading, setLoading] = useState(true);

  const fmtToInputDate = (ts?: Timestamp) => {
    if (!ts) return "";
    const d = ts.toDate();
    return d.toISOString().slice(0, 10);
  };

  const refPath = () => {
    const user = auth.currentUser;
    if (!user || !uid) return null;
    return doc(
      db,
      "users",
      uid,
      "customers",
      id,
      "plans",
      planId,
      "installments",
      instId
    );
  };

  useEffect(() => {
    const load = async () => {
      const user = auth.currentUser;
      const ref = refPath();

      // لو مش logged in: متفضلش Loading للأبد
      if (!user || !ref) {
        setLoading(false);
        return;
      }

      const snap = await getDoc(ref);
      if (!snap.exists()) {
        toast.error("Installment not found", "Missing");
        router.back();
        return;
      }

      const data = snap.data() as InstDoc;

      // ✅ Point 33.1 — Guard ضد mismatch
      if (data.ownerId && data.ownerId !== uid) {
        toast.error("Access denied", "Error");
        router.replace("/dashboard");
        return;
      }

      if (
        (data.customerId && data.customerId !== id) ||
        (data.planId && data.planId !== planId)
      ) {
        toast.error("Mismatch plan/customer", "Error");
        router.replace(`/customers/${id}/plans/${planId}/installments`);
        return;
      }

      setAmount(String(data.amount ?? ""));
      setStatus((data.status ?? "pending") as any);
      setDueDate(fmtToInputDate(data.dueDate));
      setLoading(false);
    };

    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, planId, instId]);

  const handleSave = async () => {
    const user = auth.currentUser;
    const ref = refPath();
    if (!user || !ref || !uid) return;
    if (!canWrite) return toast.error("Read-only access", "Viewer");

    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) return toast.error("Enter valid amount", "Validation");
    if (!dueDate) return toast.error("Choose due date", "Validation");
    if (status !== "pending" && status !== "paid") return toast.error("Invalid status", "Validation");

    const due = Timestamp.fromDate(new Date(`${dueDate}T00:00:00`));

    // ✅ Point 33.2 — updatedAt موحّد + حفظ المفاتيح الأساسية
    // ✅ لو status pending يبقى paidAt لازم يتشال (Data consistency)
    await updateDoc(ref, {
      ownerId: uid,
      customerId: id,
      planId,
      amount: amt,
      status,
      dueDate: due,
      paidAt: status === "paid" ? serverTimestamp() : null,
      updatedAt: serverTimestamp(),
    });

    toast.success("Saved ✅", "Done");
  };

  const handleMarkPaid = async () => {
    const user = auth.currentUser;
    const ref = refPath();
    if (!user || !ref || !uid) return;
    if (!canWrite) return toast.error("Read-only access", "Viewer");

    try {
      await markInstallmentPaidSafe(ref, uid);
      setStatus("paid");
      toast.success("Marked as paid ✅", "Done");
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to mark paid", "Error");
    }
  };

  const handleDelete = async () => {
    const user = auth.currentUser;
    const ref = refPath();
    if (!user || !ref || !uid) return;
    if (!canWrite) return toast.error("Read-only access", "Viewer");

    const ok = await confirm({
      title: "Delete installment?",
      message: "This cannot be undone.",
      confirmText: "Delete",
      danger: true,
    });
    if (!ok) return;

    try {
      await deleteInstallmentSafe(ref, uid);
      toast.success("Deleted ✅", "Done");
    } catch (e: any) {
      toast.error(e?.message ?? "Delete failed", "Error");
      return;
    }
    router.push(`/customers/${id}/plans/${planId}/installments`);
  };

  return (
    <AuthGuard>
      <div style={{ padding: 50, color: "white" }}>
        <h1>Installment Details</h1>

        {loading ? (
          <p>Loading...</p>
        ) : (
          <div style={{ maxWidth: 420 }}>
            <div style={{ marginTop: 10 }}>
              <div>Amount</div>
              <input
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                style={{ width: "100%", padding: 8, marginTop: 6 }}
              />
            </div>

            <div style={{ marginTop: 10 }}>
              <div>Due Date</div>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                style={{ width: "100%", padding: 8, marginTop: 6 }}
              />
            </div>

            <div style={{ marginTop: 10 }}>
              <div>Status</div>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                style={{ width: "100%", padding: 8, marginTop: 6 }}
              >
                <option value="pending">pending</option>
                <option value="paid">paid</option>
              </select>
            </div>

            <div style={{ marginTop: 16 }}>
              <button onClick={handleSave} style={{ padding: "8px 16px" }}>
                Save
              </button>

              {status !== "paid" && (
                <button
                  onClick={handleMarkPaid}
                  style={{ padding: "8px 16px", marginLeft: 10 }}
                >
                  Mark Paid
                </button>
              )}

              <button
                onClick={handleDelete}
                style={{ padding: "8px 16px", marginLeft: 10 }}
              >
                Delete
              </button>

              <button
                onClick={() => router.back()}
                style={{ padding: "8px 16px", marginLeft: 10 }}
              >
                Back
              </button>
            </div>
          </div>
        )}
      </div>
    </AuthGuard>
  );
}