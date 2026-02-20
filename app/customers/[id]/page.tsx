"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { collection, deleteDoc, doc, getDoc, getDocs, orderBy, query } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { db } from "@/lib/firebase";
import { useAccess } from "@/lib/useAccess";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

type Customer = {
  id: string;
  name: string;
  phone: string;
};

type PlanRow = {
  id: string;
  name: string;
  totalAmount: number;
  months: number;
  createdAt?: any;
};

export default function CustomerDetailsPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { uid, loading: authLoading, canWrite } = useAccess();
  const customerId = params.id;

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [plans, setPlans] = useState<PlanRow[]>([]);

  async function loadAll(currentUid: string) {
    setLoading(true);
    setError(null);

    try {
      // Customer
      const cRef = doc(db, "users", currentUid, "customers", customerId);
      const cSnap = await getDoc(cRef);

      if (!cSnap.exists()) {
        setCustomer(null);
        setPlans([]);
        setError("Customer not found");
        setLoading(false);
        return;
      }

      const cData = cSnap.data() as any;
      setCustomer({
        id: cSnap.id,
        name: cData?.name ?? "",
        phone: cData?.phone ?? "",
      });

      // Plans under customer
      const pQ = query(
        collection(db, "users", currentUid, "customers", customerId, "plans"),
        orderBy("createdAt", "desc")
      );
      const pSnap = await getDocs(pQ);

      const pRows: PlanRow[] = pSnap.docs.map((d) => {
        const data = d.data() as any;
        return {
          id: d.id,
          name: data?.name ?? "Plan",
          totalAmount: Number(data?.totalAmount ?? 0),
          months: Number(data?.months ?? 0),
          createdAt: data?.createdAt,
        };
      });

      setPlans(pRows);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load customer");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!uid) return;
    loadAll(uid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, customerId]);

  const waLink = useMemo(() => {
    if (!customer?.phone) return null;
    const msg = `أهلاً ${customer.name || ""}`.trim();
    return buildWhatsAppUrl(customer.phone, msg);
  }, [customer]);

  async function deleteCustomerSafe() {
    if (!uid) return;
    const ok = confirm("Delete customer? Only allowed if no plans exist.");
    if (!ok) return;

    try {
      setBusy(true);
      setError(null);

      const pSnap = await getDocs(collection(db, "users", uid, "customers", customerId, "plans"));
      if (!pSnap.empty) {
        setError("Cannot delete: customer has plans. Delete plans first.");
        setBusy(false);
        return;
      }

      await deleteDoc(doc(db, "users", uid, "customers", customerId));
      router.push("/customers");
    } catch (e: any) {
      setError(e?.message ?? "Failed to delete");
    } finally {
      setBusy(false);
    }
  }

  if (authLoading) return <div style={{ padding: 16 }}>Loading...</div>;
  if (!uid) return <div style={{ padding: 16 }}>Please login.</div>;
  if (loading) return <div style={{ padding: 16 }}>Loading customer...</div>;

  if (!customer) {
    return (
      <div style={{ padding: 16 }}>
        <p>Customer not found.</p>
        <Link href="/customers">
          <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}>
            Back
          </button>
        </Link>
      </div>
    );
  }

  return (
    <div style={{ padding: 16, maxWidth: 980 }}>
      <h1 style={{ fontSize: 22, fontWeight: 900 }}>{customer.name || "Customer"}</h1>

      <div style={{ opacity: 0.8, marginTop: 4 }}>{customer.phone}</div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <Link href="/customers">
          <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}>
            ← Customers
          </button>
        </Link>

        <Link href={`/customers/${customerId}/edit`}>
          <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}>
            Edit
          </button>
        </Link>

        <Link href={`/customers/${customerId}/plans/new`}>
          <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}>
            + New Plan
          </button>
        </Link>

        {waLink && (
          <a href={waLink} target="_blank" rel="noreferrer">
            <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}>
              WhatsApp
            </button>
          </a>
        )}

        <button
          onClick={deleteCustomerSafe}
          disabled={busy}
          style={{
            padding: "10px 12px",
            borderRadius: 8,
            border: "1px solid #111",
            color: "crimson",
            opacity: busy ? 0.6 : 1,
          }}
        >
          {busy ? "Deleting..." : "Delete"}
        </button>
      </div>

      {error && <p style={{ color: "crimson", marginTop: 12 }}>{error}</p>}

      <div style={{ marginTop: 16, border: "1px solid #eee", borderRadius: 12 }}>
        <div style={{ padding: 14, fontWeight: 900 }}>Plans</div>

        {plans.length === 0 ? (
          <div style={{ padding: 14 }}>No plans yet.</div>
        ) : (
          plans.map((p) => (
            <div
              key={p.id}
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
                <div style={{ fontWeight: 900 }}>{p.name}</div>
                <div style={{ opacity: 0.8, fontSize: 14 }}>
                  Total: {p.totalAmount.toLocaleString()} • Months: {p.months}
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Link href={`/customers/${customerId}/plans/${p.id}/installments`}>
                  <button style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #111" }}>
                    Installments
                  </button>
                </Link>

                <Link href={`/customers/${customerId}/plans/${p.id}`}>
                  <button style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #111" }}>
                    Plan Details
                  </button>
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}