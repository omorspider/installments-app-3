import { doc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

export async function importBackup(uid: string, data: any) {
  const { customers = [], plans = [], installments = [] } = data;

  for (const c of customers) {
    const { id, ...rest } = c;
    await setDoc(doc(db, "users", uid, "customers", id), rest);
  }

  for (const p of plans) {
    const { id, customerId, ...rest } = p;
    await setDoc(
      doc(db, "users", uid, "customers", customerId, "plans", id),
      rest
    );
  }

  for (const i of installments) {
    const { id, customerId, planId, ...rest } = i;
    await setDoc(
      doc(
        db,
        "users",
        uid,
        "customers",
        customerId,
        "plans",
        planId,
        "installments",
        id
      ),
      rest
    );
  }
}