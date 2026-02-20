"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
  Timestamp,
  writeBatch,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useRequireAuth } from "@/lib/useRequireAuth";
import { useSimpleForm } from "@/lib/useSimpleForm";
import { isPositiveNumber, required, trim } from "@/lib/validators";
import { useToast } from "@/components/ToastProvider";

type Customer = {
  name: string;
  phone: string;
};

function addMonths(base: Date, monthsToAdd: number) {
  const d = new Date(base);
  const day = d.getDate();
  d.setMonth(d.getMonth() + monthsToAdd);
  if (d.getDate() < day) d.setDate(0);
  return d;
}

export default function NewPlanPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const toast = useToast();
  const { uid, authLoading } = useRequireAuth("/login");

  const customerId = params.id;

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [pageLoading, setPageLoading] = useState(true);

  const form = useSimpleForm({
    name: "",
    totalAmount: "",
    months: "",
    firstDueDate: "",
  });

  useEffect(() => {
    if (!uid) return; // ✅ guard
    const safeUid = uid; // ✅ THIS fixes TS (no more string|null)

    async function loadCustomer() {
      setPageLoading(true);
      try {
        const cRef = doc(db, "users", safeUid, "customers", customerId);
        const cSnap = await getDoc(cRef);

        if (!cSnap.exists()) {
          setCustomer(null);
          return;
        }

        const data = cSnap.data() as any;
        setCustomer({
          name: data?.name || "",
          phone: data?.phone || "",
        });
      } finally {
        setPageLoading(false);
      }
    }

    loadCustomer();
  }, [uid, customerId]);

  if (authLoading) return <div className="container">Loading...</div>;
  if (!uid) return <div className="container">Redirecting...</div>;
  if (pageLoading) return <div className="container">Loading customer...</div>;

  if (!customer) {
    return (
      <div className="container">
        <div className="card" style={{ padding: 16 }}>
          <h1 className="h1">Customer not found</h1>
          <div className="space" />
          <Link href="/customers">
            <button className="btn btnPrimary">Go to Customers</button>
          </Link>
        </div>
      </div>
    );
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!uid) return;
    const safeUid = uid; // ✅ important here too

    const name = trim(form.values.name);
    const totalAmount = Number(form.values.totalAmount);
    const months = Number(form.values.months);
    const firstDueDate = trim(form.values.firstDueDate);

    const eName = required(name, "Plan name is required");
    const eTotal = isPositiveNumber(totalAmount)
      ? null
      : "Total amount must be greater than 0";
    const eMonths = isPositiveNumber(months) ? null : "Months must be greater than 0";
    const eDue = required(firstDueDate, "First due date is required");

    if (eName || eTotal || eMonths || eDue) {
      form.setErrors({
        name: eName,
        totalAmount: eTotal,
        months: eMonths,
        firstDueDate: eDue,
      });
      return;
    }

    try {
      form.setLoading(true);

      // 1) Create plan
      const plansCol = collection(db, "users", safeUid, "customers", customerId, "plans");

      const planRef = await addDoc(plansCol, {
        ownerId: safeUid,
        name,
        totalAmount,
        months,
        createdAt: serverTimestamp(),
      });

      // 2) Generate installments
      const batch = writeBatch(db);
      const amountPerMonth = Math.round((totalAmount / months) * 100) / 100;
      const baseDate = new Date(firstDueDate + "T00:00:00");

      const instCol = collection(
        db,
        "users",
        safeUid,
        "customers",
        customerId,
        "plans",
        planRef.id,
        "installments"
      );

      for (let i = 0; i < months; i++) {
        const due = addMonths(baseDate, i);
        const instDocRef = doc(instCol); // ✅ auto-id ok

        batch.set(instDocRef, {
          ownerId: safeUid,
          customerId,
          planId: planRef.id,
          amount: amountPerMonth,
          status: "pending",
          dueDate: Timestamp.fromDate(due),
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();

      toast.success("Plan created with installments");
      router.push(`/customers/${customerId}/plans/${planRef.id}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to create plan");
    } finally {
      form.setLoading(false);
    }
  }

  return (
    <div className="container">
      <div className="card" style={{ padding: 16 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <h1 className="h1">New Plan</h1>
            <div className="muted">
              For: <b>{customer.name}</b> • {customer.phone}
            </div>
          </div>

          <Link href={`/customers/${customerId}`}>
            <button className="btn">← Back</button>
          </Link>
        </div>

        <div className="space" />

        <form onSubmit={onSubmit}>
          <div className="muted">Plan Name</div>
          <input
            className="input"
            value={form.values.name}
            onChange={(e) => form.set("name", e.target.value)}
          />
          {form.errors.name && (
            <div style={{ color: "var(--danger)", marginTop: 6 }}>{form.errors.name}</div>
          )}

          <div className="space" />
          <div className="muted">Total Amount</div>
          <input
            className="input"
            inputMode="decimal"
            value={form.values.totalAmount}
            onChange={(e) => form.set("totalAmount", e.target.value)}
          />
          {form.errors.totalAmount && (
            <div style={{ color: "var(--danger)", marginTop: 6 }}>{form.errors.totalAmount}</div>
          )}

          <div className="space" />
          <div className="muted">Months</div>
          <input
            className="input"
            inputMode="numeric"
            value={form.values.months}
            onChange={(e) => form.set("months", e.target.value)}
          />
          {form.errors.months && (
            <div style={{ color: "var(--danger)", marginTop: 6 }}>{form.errors.months}</div>
          )}

          <div className="space" />
          <div className="muted">First Due Date</div>
          <input
            type="date"
            className="input"
            value={form.values.firstDueDate}
            onChange={(e) => form.set("firstDueDate", e.target.value)}
          />
          {form.errors.firstDueDate && (
            <div style={{ color: "var(--danger)", marginTop: 6 }}>{form.errors.firstDueDate}</div>
          )}

          <div className="space" />
          <button className="btn btnPrimary" disabled={form.loading}>
            {form.loading ? "Creating..." : "Create Plan"}
          </button>
        </form>
      </div>
    </div>
  );
}