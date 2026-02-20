"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  collection,
  collectionGroup,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAccess } from "@/lib/useAccess";
import { toYMD } from "@/lib/date";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { buildReminderMessage } from "@/lib/whatsappTemplates";
import { useToast } from "@/components/ToastProvider";
import { useConfirm } from "@/components/ConfirmProvider";
import { markInstallmentPaidSafe } from "@/lib/installmentsActions";
import { useDebounce } from "@/lib/useDebounce";

type InstallmentRow = {
  id: string;
  ownerId: string;
  customerId: string;
  planId: string;
  amount: number;
  status: "pending" | "paid";
  dueDate: Timestamp;
};

type CustomerMini = { name: string; phone: string };

type Tab = "overdue" | "today" | "next7" | "all";

export default function DuePage() {
  const { uid, loading: authLoading, canWrite } = useAccess();
  const toast = useToast();
  const confirm = useConfirm();

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("overdue");

  const [installments, setInstallments] = useState<InstallmentRow[]>([]);
  const [customersMap, setCustomersMap] = useState<Record<string, CustomerMini>>({});
  const [plansMap, setPlansMap] = useState<Record<string, string>>({});

  const [qText, setQText] = useState("");
  const qDebounced = useDebounce(qText, 250);

  useEffect(() => {
    if (!uid) return;
    setLoading(true);
    setError(null);

    // ✅ Point 53 — Real-time: pending installments
    const instQ = query(
      collectionGroup(db, "installments"),
      where("ownerId", "==", uid),
      where("status", "==", "pending"),
      orderBy("dueDate", "asc"),
      limit(500)
    );
    const unsubInst = onSnapshot(
      instQ,
      (snap) => {
        const rows: InstallmentRow[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<InstallmentRow, "id">),
        }));
        setInstallments(rows);
        setLoading(false);
      },
      (err) => {
        setError(err?.message ?? "Failed to listen installments");
        setLoading(false);
      }
    );

    // ✅ Real-time: customers map
    const custQ = query(collection(db, "users", uid, "customers"), orderBy("createdAt", "desc"));
    const unsubCust = onSnapshot(custQ, (snap) => {
      const cMap: Record<string, CustomerMini> = {};
      snap.docs.forEach((d) => {
        const data = d.data() as any;
        cMap[d.id] = { name: data?.name ?? "Customer", phone: data?.phone ?? "" };
      });
      setCustomersMap(cMap);
    });

    // ✅ Real-time: plans map
    const plansQ = query(collectionGroup(db, "plans"), where("ownerId", "==", uid));
    const unsubPlans = onSnapshot(plansQ, (snap) => {
      const pMap: Record<string, string> = {};
      snap.docs.forEach((d) => {
        const data = d.data() as any;
        pMap[d.id] = data?.name ?? "Plan";
      });
      setPlansMap(pMap);
    });

    return () => {
      unsubInst();
      unsubCust();
      unsubPlans();
    };
  }, [uid]);

  const filtered = useMemo(() => {
    const today = new Date();
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endToday = new Date(start);
    endToday.setDate(start.getDate() + 1);
    const endNext7 = new Date(start);
    endNext7.setDate(start.getDate() + 7);

    const q = qDebounced.trim().toLowerCase();
    return installments.filter((inst) => {
      const due = inst.dueDate?.toDate();
      if (!due) return false;

      if (q) {
        const c = customersMap[inst.customerId];
        const planName = plansMap[inst.planId] ?? "";
        const hay = `${c?.name ?? ""} ${c?.phone ?? ""} ${planName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (tab === "all") return true;
      if (tab === "overdue") return due < start;
      if (tab === "today") return due >= start && due < endToday;
      if (tab === "next7") return due >= start && due <= endNext7;

      return true;
    });
  }, [installments, tab, qDebounced, customersMap, plansMap]);

  async function markPaid(inst: InstallmentRow) {
    if (!uid) return;
    if (!canWrite) return toast.error("Read-only access", "Viewer");

    try {
      setBusyId(inst.id);

      const ref = doc(
        db,
        "users",
        uid,
        "customers",
        inst.customerId,
        "plans",
        inst.planId,
        "installments",
        inst.id
      );

      await markInstallmentPaidSafe(ref, uid);
      toast.success("Marked paid ✅", "Done");
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to mark paid", "Error");
    } finally {
      setBusyId(null);
    }
  }

  function getReminderType() {
    if (tab === "overdue") return "overdue";
    if (tab === "today") return "today";
    if (tab === "next7") return "next7";
    return "pending";
  }

  function openWhatsApp(inst: InstallmentRow) {
    const c = customersMap[inst.customerId];
    const phone = c?.phone ?? "";
    if (!phone) return toast.error("Phone missing", "Missing");

    const msg = buildReminderMessage({
      type: getReminderType() as any,
      customerName: c?.name ?? "Customer",
      planName: plansMap[inst.planId] ?? "Plan",
      amount: inst.amount,
      dueYMD: toYMD(inst.dueDate),
    });

    window.open(buildWhatsAppUrl(phone, msg), "_blank");
  }

  function copyMessage(inst: InstallmentRow) {
    const c = customersMap[inst.customerId];

    const msg = buildReminderMessage({
      type: getReminderType() as any,
      customerName: c?.name ?? "Customer",
      planName: plansMap[inst.planId] ?? "Plan",
      amount: inst.amount,
      dueYMD: toYMD(inst.dueDate),
    });

    navigator.clipboard.writeText(msg);
    toast.success("Copied ✅", "Done");
  }

  async function markAllPaid() {
    if (!uid || filtered.length === 0) return;
    if (!canWrite) return toast.error("Read-only access", "Viewer");

    const ok = await confirm({
      title: "Mark all as paid?",
      message: `Mark ALL (${filtered.length}) installments as paid.`,
      confirmText: "Mark all",
      danger: true,
    });
    if (!ok) return;

    try {
      setBusyId("BULK");

      for (const inst of filtered) {
        const ref = doc(db, "users", uid, "customers", inst.customerId, "plans", inst.planId, "installments", inst.id);
        await markInstallmentPaidSafe(ref, uid);
      }

      toast.success("Bulk marked paid ✅", "Done");
    } catch (e: any) {
      toast.error(e?.message ?? "Bulk failed", "Error");
    } finally {
      setBusyId(null);
    }
  }

  function whatsAppAll() {
    const type = getReminderType();
    filtered.forEach((inst, i) => {
      setTimeout(() => openWhatsApp(inst), i * 800);
    });
  }

  function copyAllMessages() {
    const type = getReminderType();

    const text = filtered
      .map((inst) => {
        const c = customersMap[inst.customerId];
        return buildReminderMessage({
          type: type as any,
          customerName: c?.name ?? "Customer",
          planName: plansMap[inst.planId] ?? "Plan",
          amount: inst.amount,
          dueYMD: toYMD(inst.dueDate),
        });
      })
      .join("\n\n---\n\n");

    navigator.clipboard.writeText(text);
    toast.success("All copied ✅", "Done");
  }

  if (authLoading) return <div style={{ padding: 16 }}>Loading...</div>;
  if (!uid) return <div style={{ padding: 16 }}>Login first</div>;
  if (loading) return <div style={{ padding: 16 }}>Loading...</div>;

  return (
    <div style={{ padding: 16, maxWidth: 980 }}>
      <h1>Due</h1>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {["overdue", "today", "next7", "all"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t as Tab)}
            style={{
              padding: 8,
              border: "1px solid #111",
              borderRadius: 8,
              opacity: tab === t ? 1 : 0.5,
            }}
          >
            {t}
          </button>
        ))}

        <button onClick={() => toast.success("Realtime is ON ✅", "Info")}>Refresh</button>
        <Link href="/dashboard"><button>Dashboard</button></Link>
      </div>

      <div style={{ marginTop: 10 }}>
        <input
          placeholder="Search (name / phone / plan)"
          value={qText}
          onChange={(e) => setQText(e.target.value)}
          style={{ width: "100%", maxWidth: 420, padding: 10, borderRadius: 10 }}
        />
      </div>

      <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
        <button onClick={markAllPaid} disabled={!canWrite}>
          Mark All Paid
        </button>
        <button onClick={whatsAppAll}>WhatsApp All</button>
        <button onClick={copyAllMessages}>Copy All</button>
      </div>

      {error && <p style={{ color: "red" }}>{error}</p>}

      <div style={{ marginTop: 16 }}>
        {filtered.length === 0 ? (
          <div>No installments</div>
        ) : (
          filtered.map((inst) => {
            const c = customersMap[inst.customerId];
            return (
              <div key={inst.id} style={{ borderBottom: "1px solid #eee", padding: 10 }}>
                <b>{inst.amount}</b> • {toYMD(inst.dueDate)}
                <div>{c?.name}</div>
                <button disabled={busyId === inst.id} onClick={() => markPaid(inst)}>
                  {busyId === inst.id ? "Saving…" : "Mark Paid"}
                </button>
                <button onClick={() => openWhatsApp(inst)}>WhatsApp</button>
                <button onClick={() => copyMessage(inst)}>Copy</button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}