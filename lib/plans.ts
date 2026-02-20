// lib/plans.ts
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  orderBy,
  where,
  limit,
  deleteDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";
import type { Plan, Installment } from "./types";

export function plansCol(uid: string, customerId: string) {
  return collection(db, "users", uid, "customers", customerId, "plans");
}

export function planDoc(uid: string, customerId: string, planId: string) {
  return doc(db, "users", uid, "customers", customerId, "plans", planId);
}

export function installmentsCol(uid: string, customerId: string, planId: string) {
  return collection(db, "users", uid, "customers", customerId, "plans", planId, "installments");
}

export async function listPlans(uid: string, customerId: string): Promise<Plan[]> {
  const q = query(plansCol(uid, customerId), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Plan, "id">) }));
}

export async function getPlan(uid: string, customerId: string, planId: string): Promise<Plan | null> {
  const snap = await getDoc(planDoc(uid, customerId, planId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<Plan, "id">) };
}

export async function listInstallmentsForPlan(
  uid: string,
  customerId: string,
  planId: string
): Promise<Installment[]> {
  const q = query(installmentsCol(uid, customerId, planId), orderBy("dueDate", "asc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Installment, "id">) }));
}

/**
 * Delete plan + cascade delete installments
 * Important: batch limit is 500 writes -> we delete installments in chunks
 */
export async function deletePlanCascade(uid: string, customerId: string, planId: string) {
  // delete installments in pages of 450 (safe under 500 with plan delete later)
  const instRef = installmentsCol(uid, customerId, planId);

  while (true) {
    const q = query(instRef, limit(450));
    const snap = await getDocs(q);
    if (snap.empty) break;

    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }

  // finally delete the plan doc
  await deleteDoc(planDoc(uid, customerId, planId));
}