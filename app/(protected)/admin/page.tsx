"use client";

import { useState } from "react";
import Link from "next/link";
import { useEffectiveUid } from "@/lib/useEffectiveUid";
import { backfillPlansOwnerId, backfillInstallmentsKeys } from "@/lib/backfill";
import { exportFullBackupJSON } from "@/lib/backup";
import { useOnlineStatus } from "@/lib/useOnlineStatus";
import { APP_VERSION } from "@/lib/version";
import SelfCheckPanel from "@/components/SelfCheckPanel";

export default function AdminPage() {
  const { effectiveUid: uid, role, canWrite, loading: authLoading } = useEffectiveUid();
  const online = useOnlineStatus();

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (authLoading) return <div style={{ padding: 16 }}>Loading…</div>;
  if (!uid) return <div style={{ padding: 16 }}>Please login.</div>;

  if (role === "viewer") {
    return (
      <div style={{ padding: 16 }}>
        <h1 style={{ fontSize: 22, fontWeight: 900 }}>Admin</h1>
        <div style={{ marginTop: 8, opacity: 0.8 }}>
          You don’t have access. (Viewer)
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: 16, maxWidth: 980 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h1 style={{ fontSize: 22, fontWeight: 900 }}>Admin</h1>
        <div style={{ opacity: 0.8, fontSize: 13 }}>v{APP_VERSION}</div>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <Link href="/dashboard">
          <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}>Dashboard</button>
        </Link>
        <Link href="/due">
          <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}>Due</button>
        </Link>
        <Link href="/customers">
          <button style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}>Customers</button>
        </Link>
      </div>

      {!online && (
        <div style={{ marginTop: 12, padding: 10, borderRadius: 10, border: "1px solid #f5c2c7", background: "#fff0f2", color: "#b42318" }}>
          Offline — admin actions are disabled until back online.
        </div>
      )}

      {msg && <div style={{ marginTop: 12, color: "#111" }}>{msg}</div>}

      {/* ✅ Self-check */}
      <SelfCheckPanel />

      <div style={{ marginTop: 16, border: "1px solid #eee", borderRadius: 12, padding: 14 }}>
        <div style={{ fontWeight: 900 }}>Maintenance</div>
        <div style={{ opacity: 0.75, marginTop: 6, fontSize: 13 }}>
          Dev tools + backup. Keep Backfill DEV-only when deploying.
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
          {process.env.NODE_ENV === "development" && (
            <button
              disabled={!online || busy}
              onClick={async () => {
                setBusy(true);
                setMsg(null);
                try {
                  const a = await backfillPlansOwnerId(uid);
                  const b = await backfillInstallmentsKeys(uid);
                  setMsg(`Backfill done ✅ Plans updated: ${a.updated} — Installments updated: ${b.updated}`);
                } catch (e: any) {
                  setMsg(e?.message ?? "Backfill failed");
                } finally {
                  setBusy(false);
                }
              }}
              style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid crimson", background: "#fff0f0", color: "crimson", fontWeight: 800 }}
            >
              Run Backfill (DEV)
            </button>
          )}

          <button
            disabled={!online || busy}
            onClick={async () => {
              setBusy(true);
              setMsg(null);
              try {
                await exportFullBackupJSON(uid);
                setMsg("Backup exported ✅ (JSON downloaded)");
              } catch (e: any) {
                setMsg(e?.message ?? "Backup failed");
              } finally {
                setBusy(false);
              }
            }}
            style={{ padding: "10px 12px", borderRadius: 8, border: "1px solid #111" }}
          >
            Export Full Backup (JSON)
          </button>
        </div>
      </div>
    </div>
  );
}