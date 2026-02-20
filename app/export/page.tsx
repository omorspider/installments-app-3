"use client";

import { useState } from "react";
import Link from "next/link";
import { collection, getDocs, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAccess } from "@/lib/useAccess";
import { collectionGroup, where } from "firebase/firestore";

function toCSV(rows: Array<Record<string, any>>) {
  if (!rows.length) return "";

  // Collect headers safely without TS reduce issues
  const headerSet = new Set<string>();
  for (const r of rows) {
    Object.keys(r).forEach((k) => headerSet.add(k));
  }
  const headers = Array.from(headerSet);

  const escape = (v: any) => {
    const s = v == null ? "" : String(v);
    const safe = s.replace(/"/g, '""');
    return `"${safe}"`;
  };

  const lines: string[] = [];
  lines.push(headers.map(escape).join(","));

  for (const r of rows) {
    lines.push(headers.map((h) => escape(r[h])).join(","));
  }

  return lines.join("\n");
}

function downloadText(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ExportPage() {
  const { uid, loading: authLoading, canWrite } = useAccess();

  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function exportCustomers() {
    if (!uid) return;
    setLoading(true);
    setMsg(null);

    try {
      const snap = await getDocs(collection(db, "users", uid, "customers"));
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      downloadText("customers.csv", toCSV(rows));
      setMsg(`Exported ${rows.length} customers`);
    } catch (e: any) {
      setMsg(e?.message || "Export failed");
    } finally {
      setLoading(false);
    }
  }

  async function exportPlans() {
    if (!uid) return;
    setLoading(true);
    setMsg(null);

    try {
      const qy = query(collectionGroup(db, "plans"), where("ownerId", "==", uid));
      const snap = await getDocs(qy);
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      downloadText("plans.csv", toCSV(rows));
      setMsg(`Exported ${rows.length} plans`);
    } catch (e: any) {
      setMsg(e?.message || "Export failed");
    } finally {
      setLoading(false);
    }
  }

  async function exportInstallments() {
    if (!uid) return;
    setLoading(true);
    setMsg(null);

    try {
      const qy = query(
        collectionGroup(db, "installments"),
        where("ownerId", "==", uid)
      );
      const snap = await getDocs(qy);
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      downloadText("installments.csv", toCSV(rows));
      setMsg(`Exported ${rows.length} installments`);
    } catch (e: any) {
      setMsg(e?.message || "Export failed");
    } finally {
      setLoading(false);
    }
  }

  if (authLoading) return <div className="container">Loading...</div>;
  if (!uid) return <div className="container">Please login.</div>;

  return (
    <div className="container">
      <div className="card" style={{ padding: 16 }}>
        <h1 className="h1">Export / Backup</h1>
        <div className="space" />
        <p className="muted">
          Download CSV backups for customers, plans, and installments.
        </p>

        <div className="space" />
        <div className="row">
          <button className="btn btnPrimary" onClick={exportCustomers} disabled={loading}>
            Export Customers
          </button>
          <button className="btn btnPrimary" onClick={exportPlans} disabled={loading}>
            Export Plans
          </button>
          <button className="btn btnPrimary" onClick={exportInstallments} disabled={loading}>
            Export Installments
          </button>

          <Link href="/dashboard">
            <button className="btn">← Dashboard</button>
          </Link>
        </div>

        <div className="space" />
        {msg && <div className="muted">{msg}</div>}
      </div>
    </div>
  );
}