import {
  DocumentReference,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

// ✅ Point 45 + Point 33 — Centralized, safe actions

export async function markInstallmentPaidSafe(
  instRef: DocumentReference,
  effectiveUid: string
) {
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(instRef);
    if (!snap.exists()) throw new Error("Not found");

    const data = snap.data() as any;
    if (data.ownerId && data.ownerId !== effectiveUid) throw new Error("Access denied");
    if (data.status === "paid") return;

    tx.update(instRef, {
      status: "paid",
      paidAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });
}

export async function deleteInstallmentSafe(
  instRef: DocumentReference,
  effectiveUid: string
) {
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(instRef);
    if (!snap.exists()) return;

    const data = snap.data() as any;
    if (data.ownerId && data.ownerId !== effectiveUid) throw new Error("Access denied");

    tx.delete(instRef);
  });
}
