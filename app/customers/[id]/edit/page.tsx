"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getDoc,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthUid } from "@/lib/useAuthUid";

export default function EditCustomerPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { uid, authLoading } = useAuthUid();
  const customerId = params.id;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  async function loadCustomer(currentUid: string) {
    setLoading(true);
    setError(null);

    try {
      const ref = doc(db, "users", currentUid, "customers", customerId);
      const snap = await getDoc(ref);

      if (!snap.exists()) {
        setError("Customer not found");
        setLoading(false);
        return;
      }

      const data = snap.data() as any;
      setName(data?.name ?? "");
      setPhone(data?.phone ?? "");
    } catch (e: any) {
      setError(e?.message ?? "Failed to load customer");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!uid) return;
    loadCustomer(uid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, customerId]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!uid) return;

    if (!name.trim()) {
      setError("Name is required");
      return;
    }

    try {
      setSaving(true);
      setError(null);

      const ref = doc(db, "users", uid, "customers", customerId);

      await updateDoc(ref, {
        name: name.trim(),
        phone: phone.trim(),
        updatedAt: serverTimestamp(),
      });

      router.push(`/customers/${customerId}`);
    } catch (e: any) {
      setError(e?.message ?? "Failed to update customer");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!uid) return;

    const ok = confirm("Delete this customer? (Only allowed if no plans exist)");
    if (!ok) return;

    try {
      setDeleting(true);
      setError(null);

      // ✅ SAFE DELETE:
      // لو عنده plans → امنع الحذف
      const plansSnap = await getDocs(
        collection(db, "users", uid, "customers", customerId, "plans")
      );

      if (!plansSnap.empty) {
        setError("Cannot delete: customer has plans. Delete plans first.");
        setDeleting(false);
        return;
      }

      await deleteDoc(doc(db, "users", uid, "customers", customerId));
      router.push("/customers");
    } catch (e: any) {
      setError(e?.message ?? "Failed to delete customer");
    } finally {
      setDeleting(false);
    }
  }

  if (authLoading) return <div style={{ padding: 16 }}>Loading...</div>;
  if (!uid) return <div style={{ padding: 16 }}>Please login.</div>;
  if (loading) return <div style={{ padding: 16 }}>Loading...</div>;

  return (
    <div style={{ padding: 16, maxWidth: 600 }}>
      <h1 style={{ fontSize: 22, fontWeight: 900 }}>Edit Customer</h1>

      <form onSubmit={handleSave} style={{ marginTop: 16 }}>
        <div style={{ marginBottom: 12 }}>
          <label>Name *</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{
              width: "100%",
              padding: 10,
              borderRadius: 8,
              border: "1px solid #333",
              marginTop: 4,
              background: "transparent",
              color: "inherit",
            }}
          />
        </div>

        <div style={{ marginBottom: 12 }}>
          <label>Phone</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            style={{
              width: "100%",
              padding: 10,
              borderRadius: 8,
              border: "1px solid #333",
              marginTop: 4,
              background: "transparent",
              color: "inherit",
            }}
          />
        </div>

        {error && <p style={{ color: "crimson" }}>{error}</p>}

        <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
          <button
            type="submit"
            disabled={saving}
            style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid #111" }}
          >
            {saving ? "Saving..." : "Save"}
          </button>

          <Link href={`/customers/${customerId}`}>
            <button
              type="button"
              style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid #111" }}
            >
              Cancel
            </button>
          </Link>

          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            style={{
              padding: "10px 14px",
              borderRadius: 8,
              border: "1px solid #111",
              color: "crimson",
            }}
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </form>
    </div>
  );
}