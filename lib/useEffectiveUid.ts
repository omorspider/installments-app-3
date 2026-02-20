"use client";

import { useEffect, useMemo, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthUid } from "@/lib/useAuthUid";

export type StaffRole = "admin" | "viewer";
type StaffLink = { ownerUid: string; role?: StaffRole };

export function useEffectiveUid() {
  const { uid, authLoading } = useAuthUid();
  const [effectiveUid, setEffectiveUid] = useState<string | null>(null);
  const [role, setRole] = useState<"owner" | StaffRole>("owner");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;

    async function run() {
      if (authLoading) return;
      if (!uid) {
        if (!alive) return;
        setEffectiveUid(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        // staffLinks/{staffUid}
        const snap = await getDoc(doc(db, "staffLinks", uid));
        if (!alive) return;

        if (snap.exists()) {
          const data = snap.data() as StaffLink;
          setEffectiveUid(data.ownerUid || uid);
          setRole((data.role as StaffRole) || "viewer");
        } else {
          setEffectiveUid(uid);
          setRole("owner");
        }
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    }

    run();
    return () => {
      alive = false;
    };
  }, [uid, authLoading]);

  const canWrite = useMemo(() => role === "owner" || role === "admin", [role]);

  return { effectiveUid, role, canWrite, loading };
}