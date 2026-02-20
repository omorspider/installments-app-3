"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import AuthGuard from "@/components/AuthGuard";
import { auth, db } from "@/lib/firebase";
import { useAccess } from "@/lib/useAccess";
import { useToast } from "@/components/ToastProvider";
import { addDoc, collection, serverTimestamp, Timestamp } from "firebase/firestore";

export default function NewInstallmentPage() {
  const router = useRouter();
  const params = useParams();
  const { uid, canWrite } = useAccess();
  const toast = useToast();

  // ✅ Next App Router params: /customers/[id]/plans/[planId]/installments/new
  const customerId = params?.id as string;
  const planId = params?.planId as string;

  const [amount, setAmount] = useState<string>("1000");
  const [status, setStatus] = useState<"pending" | "paid">("pending");
  const [dueDate, setDueDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    // YYYY-MM-DD for input[type="date"]
    return d.toISOString().slice(0, 10);
  });

  const handleCreate = async () => {
    try {
      const user = auth.currentUser;
      if (!user) return toast.error("Not logged in", "Auth");
      if (!uid) return toast.error("Missing uid", "Auth");
      if (!canWrite) return toast.error("Read-only access", "Viewer");
      if (!customerId || !planId) return alert("Missing customerId/planId");

      const amt = Number(amount);
      if (!Number.isFinite(amt) || amt <= 0) return alert("Amount must be a positive number");

      // ✅ convert YYYY-MM-DD -> Firestore Timestamp
      const due = Timestamp.fromDate(new Date(`${dueDate}T00:00:00`));

      await addDoc(
        collection(db, "users", uid, "customers", customerId, "plans", planId, "installments"),
        {
          ownerId: uid,                   // ✅ owner for analytics
          customerId,                     // ✅ يساعد في Dashboard queries
          planId,                         // ✅ يساعد في Dashboard queries
          amount: amt,
          status,                         // "pending" | "paid"
          dueDate: due,                   // Firestore Timestamp
          createdAt: serverTimestamp(),   // أفضل من new Date()
          updatedAt: serverTimestamp(),
        }
      );

      toast.success("Installment created ✅", "Done");
      router.push(`/customers/${customerId}/plans/${planId}/installments`);
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || "Failed to create installment", "Error");
    }
  };

  return (
    <AuthGuard>
      <div style={{ padding: 50, color: "white" }}>
        <h1>New Installment</h1>

        <p style={{ opacity: 0.8 }}>
          Customer: <b>{customerId}</b> — Plan: <b>{planId}</b>
        </p>

        <div style={{ marginTop: 16 }}>
          <label style={{ display: "block", marginBottom: 6 }}>Amount</label>
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 1000"
            style={{ width: 320, padding: 8 }}
            inputMode="numeric"
          />
        </div>

        <div style={{ marginTop: 16 }}>
          <label style={{ display: "block", marginBottom: 6 }}>Due Date</label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            style={{ width: 320, padding: 8 }}
          />
        </div>

        <div style={{ marginTop: 16 }}>
          <label style={{ display: "block", marginBottom: 6 }}>Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "pending" | "paid")}
            style={{ width: 320, padding: 8 }}
          >
            <option value="pending">pending</option>
            <option value="paid">paid</option>
          </select>
        </div>

        <div style={{ marginTop: 22 }}>
          <button onClick={handleCreate} style={{ padding: "8px 16px" }}>
            Create Installment
          </button>

          <button
            onClick={() => router.push(`/customers/${customerId}/plans/${planId}/installments`)}
            style={{ padding: "8px 16px", marginLeft: 10 }}
          >
            Cancel
          </button>
        </div>
      </div>
    </AuthGuard>
  );
}