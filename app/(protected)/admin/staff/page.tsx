"use client";

import { useState } from "react";
import { doc, setDoc, deleteDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useEffectiveUid } from "@/lib/useEffectiveUid";
import { useToast } from "@/components/ToastProvider";
import { useConfirm } from "@/components/ConfirmProvider";

export default function StaffPage() {
  const { effectiveUid: uid, role } = useEffectiveUid();
  const [staffUid, setStaffUid] = useState("");
  const [staffRole, setStaffRole] = useState<"admin" | "viewer">("viewer");
  const toast = useToast();
  const confirm = useConfirm();

  if (!uid) return null;

  if (role === "viewer") {
    return (
      <div style={{ padding: 16 }}>
        <h2>Staff Management</h2>
        <div style={{ opacity: 0.8, marginTop: 8 }}>No access (Viewer).</div>
      </div>
    );
  }

  return (
    <div style={{ padding: 16 }}>
      <h2>Staff Management</h2>

      <input
        placeholder="Staff UID"
        value={staffUid}
        onChange={(e) => setStaffUid(e.target.value)}
      />

      <select value={staffRole} onChange={(e) => setStaffRole(e.target.value as any)}>
        <option value="viewer">Viewer (read-only)</option>
        <option value="admin">Admin (write)</option>
      </select>

      <button
        onClick={async () => {
          if (!staffUid.trim()) return toast.error("Enter staff UID", "Missing");
          await setDoc(doc(db, "staffLinks", staffUid.trim()), {
            ownerUid: uid,
            role: staffRole,
          });
          toast.success("Staff saved ✅", "Done");
        }}
      >
        Save Staff
      </button>

      <button
        onClick={async () => {
          if (!staffUid.trim()) return toast.error("Enter staff UID", "Missing");
          const ok = await confirm({
            title: "Remove staff?",
            message: "This will remove access for this UID.",
            confirmText: "Remove",
            danger: true,
          });
          if (!ok) return;
          await deleteDoc(doc(db, "staffLinks", staffUid.trim()));
          toast.success("Staff removed", "Done");
        }}
      >
        Remove Staff
      </button>
    </div>
  );
}