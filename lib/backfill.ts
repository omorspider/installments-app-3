import {
  collection,
  collectionGroup,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

// Backfill plans missing ownerId
export async function backfillPlansOwnerId(uid: string) {
  // نجيب كل خطط المستخدم من المسار المباشر (مش collectionGroup)
  const customersSnap = await getDocs(collection(db, "users", uid, "customers"));

  let updated = 0;

  for (const c of customersSnap.docs) {
    const plansSnap = await getDocs(collection(db, "users", uid, "customers", c.id, "plans"));
    for (const p of plansSnap.docs) {
      const data = p.data() as any;
      if (data.ownerId !== uid) {
        await updateDoc(p.ref, { ownerId: uid, updatedAt: serverTimestamp() });
        updated++;
      }
    }
  }

  return { updated };
}

// Backfill installments missing ownerId/customerId/planId
export async function backfillInstallmentsKeys(uid: string) {
  const customersSnap = await getDocs(collection(db, "users", uid, "customers"));

  let updated = 0;

  for (const c of customersSnap.docs) {
    const plansSnap = await getDocs(collection(db, "users", uid, "customers", c.id, "plans"));

    for (const p of plansSnap.docs) {
      const instSnap = await getDocs(
        query(
          collection(db, "users", uid, "customers", c.id, "plans", p.id, "installments"),
          orderBy("dueDate", "asc"),
          limit(5000)
        )
      );

      for (const inst of instSnap.docs) {
        const data = inst.data() as any;

        const needs =
          data.ownerId !== uid || data.customerId !== c.id || data.planId !== p.id;

        if (needs) {
          await updateDoc(inst.ref, {
            ownerId: uid,
            customerId: c.id,
            planId: p.id,
            updatedAt: serverTimestamp(),
          });
          updated++;
        }
      }
    }
  }

  return { updated };
}