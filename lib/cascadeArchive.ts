import {
  collection,
  doc,
  getDocs,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

type CascadeResult = { updated: number };

export async function cascadeArchiveCustomer(uid: string, customerId: string, archive: boolean) {
  const batch = writeBatch(db);
  let updated = 0;

  // customer
  batch.update(doc(db, "users", uid, "customers", customerId), {
    isArchived: archive,
    updatedAt: serverTimestamp(),
  });
  updated++;

  // plans under customer
  const plansSnap = await getDocs(collection(db, "users", uid, "customers", customerId, "plans"));
  for (const p of plansSnap.docs) {
    batch.update(p.ref, { isArchived: archive, updatedAt: serverTimestamp() });
    updated++;

    // installments under plan
    const instSnap = await getDocs(
      collection(db, "users", uid, "customers", customerId, "plans", p.id, "installments")
    );
    for (const inst of instSnap.docs) {
      batch.update(inst.ref, { isArchived: archive, updatedAt: serverTimestamp() });
      updated++;
    }
  }

  await batch.commit();
  return { updated } satisfies CascadeResult;
}

export async function cascadeArchivePlan(
  uid: string,
  customerId: string,
  planId: string,
  archive: boolean
) {
  const batch = writeBatch(db);
  let updated = 0;

  // plan
  batch.update(doc(db, "users", uid, "customers", customerId, "plans", planId), {
    isArchived: archive,
    updatedAt: serverTimestamp(),
  });
  updated++;

  // installments
  const instSnap = await getDocs(
    collection(db, "users", uid, "customers", customerId, "plans", planId, "installments")
  );
  for (const inst of instSnap.docs) {
    batch.update(inst.ref, { isArchived: archive, updatedAt: serverTimestamp() });
    updated++;
  }

  await batch.commit();
  return { updated } satisfies CascadeResult;
}