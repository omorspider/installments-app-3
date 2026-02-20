// lib/customers.ts
import {
  collection,
  addDoc,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  orderBy,
  query,
  serverTimestamp,
  limit,
} from "firebase/firestore";
import { db } from "./firebase"; // عدّل المسار حسب مشروعك
import type { Customer } from "./types";

export function customersCol(uid: string) {
  return collection(db, "users", uid, "customers");
}

export async function listCustomers(uid: string): Promise<Customer[]> {
  const q = query(customersCol(uid), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<Customer, "id">),
  }));
}

export async function createCustomer(uid: string, data: { name: string; phone: string }) {
  const ref = await addDoc(customersCol(uid), {
    name: data.name.trim(),
    phone: data.phone.trim(),
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getCustomer(uid: string, customerId: string): Promise<Customer | null> {
  const ref = doc(db, "users", uid, "customers", customerId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<Customer, "id">) };
}

export async function updateCustomer(
  uid: string,
  customerId: string,
  data: { name: string; phone: string }
) {
  const ref = doc(db, "users", uid, "customers", customerId);
  await updateDoc(ref, {
    name: data.name.trim(),
    phone: data.phone.trim(),
  });
}

/**
 * يمنع حذف العميل لو عنده Plans.
 * بنعمل check سريع على subcollection: users/{uid}/customers/{customerId}/plans
 */
export async function customerHasPlans(uid: string, customerId: string): Promise<boolean> {
  const plansRef = collection(db, "users", uid, "customers", customerId, "plans");
  const q = query(plansRef, limit(1));
  const snap = await getDocs(q);
  return !snap.empty;
}

export async function deleteCustomer(uid: string, customerId: string) {
  const ref = doc(db, "users", uid, "customers", customerId);
  await deleteDoc(ref);
}
