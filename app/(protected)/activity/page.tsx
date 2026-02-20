"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthUid } from "@/lib/useAuthUid";

export default function ActivityPage() {
  const { uid } = useAuthUid();
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    if (!uid) return;

    const load = async () => {
      const q = query(
        collection(db, "users", uid, "activity"),
        orderBy("createdAt", "desc")
      );
      const snap = await getDocs(q);
      setLogs(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    };

    load();
  }, [uid]);

  return (
    <div style={{ padding: 20 }}>
      <h1>Activity Log</h1>

      {logs.map((l) => (
        <div
          key={l.id}
          style={{
            border: "1px solid #eee",
            padding: 10,
            marginTop: 8,
            borderRadius: 8,
          }}
        >
          <div><b>Type:</b> {l.type}</div>
          <div><b>Entity:</b> {l.entity}</div>
          <div><b>ID:</b> {l.entityId}</div>
        </div>
      ))}
    </div>
  );
}