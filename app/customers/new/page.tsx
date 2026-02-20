"use client";

import Link from "next/link";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { db } from "@/lib/firebase";
import { useRequireAuth } from "@/lib/useRequireAuth";
import { useSimpleForm } from "@/lib/useSimpleForm";
import { onlyDigits, required, trim } from "@/lib/validators";
import { useToast } from "@/components/ToastProvider";

export default function NewCustomerPage() {
  const router = useRouter();
  const toast = useToast();
  const { uid, authLoading } = useRequireAuth("/login");

  const form = useSimpleForm({ name: "", phone: "" });

  if (authLoading) return <div className="container">Loading...</div>;
  if (!uid) return <div className="container">Redirecting...</div>;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!uid) return;

    const name = trim(form.values.name);
    const phone = onlyDigits(form.values.phone);

    const e1 = required(name, "Name is required");
    const e2 = required(phone, "Phone is required");

    if (e1 || e2) {
      form.setErrors({ name: e1, phone: e2 });
      return;
    }

    try {
      form.setLoading(true);

      const ref = collection(db, "users", uid, "customers");
      const docRef = await addDoc(ref, {
        name,
        phone,
        createdAt: serverTimestamp(),
      });

      toast.success("Customer created");
      router.push(`/customers/${docRef.id}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to create customer");
    } finally {
      form.setLoading(false);
    }
  }

  return (
    <div className="container">
      <div className="card" style={{ padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 className="h1">New Customer</h1>
            <div className="muted">Create customer with name + phone</div>
          </div>

          <Link href="/customers">
            <button className="btn">← Customers</button>
          </Link>
        </div>

        <div className="space" />

        <form onSubmit={onSubmit}>
          <div className="space" />
          <div className="muted">Name</div>
          <input
            className="input"
            value={form.values.name}
            onChange={(e) => form.set("name", e.target.value)}
            placeholder="Customer name"
          />
          {form.errors.name && (
            <div style={{ color: "var(--danger)", marginTop: 6 }}>{form.errors.name}</div>
          )}

          <div className="space" />
          <div className="muted">Phone (WhatsApp)</div>
          <input
            className="input"
            value={form.values.phone}
            onChange={(e) => form.set("phone", e.target.value)}
            placeholder="+201234567890"
          />
          {form.errors.phone && (
            <div style={{ color: "var(--danger)", marginTop: 6 }}>{form.errors.phone}</div>
          )}

          <div className="space" />
          <div className="row">
            <button className="btn btnPrimary" disabled={form.loading}>
              {form.loading ? "Saving..." : "Create"}
            </button>
            <Link href="/customers">
              <button type="button" className="btn" disabled={form.loading}>
                Cancel
              </button>
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}