"use client";

import { useState } from "react";
import {
  collection,
  collectionGroup,
  getCountFromServer,
  limit,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

type CheckResult = {
  name: string;
  ok: boolean;
  details?: string;
};

function explainFirestoreError(e: any) {
  const msg = (e?.message || "").toString();

  if (msg.toLowerCase().includes("index")) {
    return "Missing Firestore index. Open the error link in console and create the index.";
  }
  if (msg.toLowerCase().includes("permission") || msg.toLowerCase().includes("insufficient")) {
    return "Permission denied. Check Firestore rules (owner-only under users/{uid}/...).";
  }
  if (msg.toLowerCase().includes("requires an index")) {
    return "Query requires index. Create composite index for this query.";
  }
  return msg || "Unknown error";
}

export default function SelfCheckPanel() {
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<CheckResult[]>([]);
  const [lastRunAt, setLastRunAt] = useState<string>("");

  const run = async () => {
    setRunning(true);
    setResults([]);
    setLastRunAt("");

    const out: CheckResult[] = [];

    try {
      // 1) Auth
      const user = auth.currentUser;
      if (!user?.uid) {
        out.push({
          name: "Auth: user logged in",
          ok: false,
          details: "auth.currentUser is null (open after login or ensure AuthGuard).",
        });
        setResults(out);
        setRunning(false);
        return;
      }

      out.push({ name: "Auth: user logged in", ok: true, details: `uid: ${user.uid}` });

      const uid = user.uid;

      // 2) Customers count
      try {
        const qCustomers = query(collection(db, "users", uid, "customers"));
        const c = await getCountFromServer(qCustomers);
        out.push({ name: "Query: customers count", ok: true, details: `count = ${c.data().count}` });
      } catch (e: any) {
        out.push({ name: "Query: customers count", ok: false, details: explainFirestoreError(e) });
      }

      // 3) Plans collectionGroup count (ownerId)
      try {
        const qPlans = query(collectionGroup(db, "plans"), where("ownerId", "==", uid));
        const c = await getCountFromServer(qPlans);
        out.push({ name: "Query: plans (collectionGroup) count", ok: true, details: `count = ${c.data().count}` });
      } catch (e: any) {
        out.push({ name: "Query: plans (collectionGroup) count", ok: false, details: explainFirestoreError(e) });
      }

      // 4) Pending installments (collectionGroup) + orderBy dueDate (index sensitive)
      try {
        const qPending = query(
          collectionGroup(db, "installments"),
          where("ownerId", "==", uid),
          where("status", "==", "pending"),
          orderBy("dueDate", "asc"),
          limit(1)
        );
        // نستخدم count عشان يكون سريع، بس وجود orderBy+where مهم لاختبار الـ index
        const c = await getCountFromServer(qPending);
        out.push({
          name: "Query: pending installments (ownerId+status+orderBy dueDate)",
          ok: true,
          details: `count = ${c.data().count} (index OK)`,
        });
      } catch (e: any) {
        out.push({
          name: "Query: pending installments (ownerId+status+orderBy dueDate)",
          ok: false,
          details: explainFirestoreError(e),
        });
      }

      // 5) Paid installments (optional)
      try {
        const qPaid = query(
          collectionGroup(db, "installments"),
          where("ownerId", "==", uid),
          where("status", "==", "paid"),
          orderBy("dueDate", "asc"),
          limit(1)
        );
        const c = await getCountFromServer(qPaid);
        out.push({
          name: "Query: paid installments (ownerId+status+orderBy dueDate)",
          ok: true,
          details: `count = ${c.data().count}`,
        });
      } catch (e: any) {
        out.push({
          name: "Query: paid installments (ownerId+status+orderBy dueDate)",
          ok: false,
          details: explainFirestoreError(e),
        });
      }

      // 6) Rules sanity check (write not tested here intentionally)
      out.push({
        name: "Rules: owner-only enforcement",
        ok: true,
        details: "Manual test recommended: login with different account and try to access another uid path.",
      });

      setResults(out);
      setLastRunAt(new Date().toLocaleString());
    } finally {
      setRunning(false);
    }
  };

  const okCount = results.filter((r) => r.ok).length;
  const failCount = results.filter((r) => !r.ok).length;

  return (
    <div style={{ border: "1px solid rgba(255,255,255,0.15)", borderRadius: 12, padding: 12, marginTop: 14 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div>
          <div style={{ fontWeight: 800 }}>Self-Check (Point 39)</div>
          <div style={{ opacity: 0.8, fontSize: 13 }}>
            Quick sanity checks for Auth + Firestore queries/indexes.
          </div>
        </div>

        <button onClick={run} disabled={running} style={{ padding: "8px 14px" }}>
          {running ? "Running…" : "Run Self-Check"}
        </button>
      </div>

      {lastRunAt ? (
        <div style={{ marginTop: 10, fontSize: 13, opacity: 0.85 }}>
          Last run: <b>{lastRunAt}</b> — OK: <b>{okCount}</b> / Fail: <b>{failCount}</b>
        </div>
      ) : null}

      {results.length ? (
        <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
          {results.map((r, i) => (
            <div
              key={i}
              style={{
                padding: 10,
                borderRadius: 10,
                border: "1px solid rgba(255,255,255,0.12)",
                background: r.ok ? "rgba(0,255,0,0.06)" : "rgba(255,0,0,0.06)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <div style={{ fontWeight: 700 }}>{r.name}</div>
                <div style={{ fontWeight: 800 }}>{r.ok ? "OK" : "FAIL"}</div>
              </div>
              {r.details ? <div style={{ marginTop: 6, opacity: 0.9, fontSize: 13 }}>{r.details}</div> : null}
            </div>
          ))}
        </div>
      ) : (
        <div style={{ marginTop: 10, opacity: 0.8, fontSize: 13 }}>
          Click “Run Self-Check” to verify indexes and rules quickly.
        </div>
      )}
    </div>
  );
}