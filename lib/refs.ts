import { doc, collection } from "firebase/firestore";
import { db } from "@/lib/firebase";

export const refs = {
  customerDoc: (uid: string, customerId: string) =>
    doc(db, "users", uid, "customers", customerId),

  planDoc: (uid: string, customerId: string, planId: string) =>
    doc(db, "users", uid, "customers", customerId, "plans", planId),

  installmentDoc: (uid: string, customerId: string, planId: string, instId: string) =>
    doc(db, "users", uid, "customers", customerId, "plans", planId, "installments", instId),

  installmentsCol: (uid: string, customerId: string, planId: string) =>
    collection(db, "users", uid, "customers", customerId, "plans", planId, "installments"),
};