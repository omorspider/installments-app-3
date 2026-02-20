import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

export async function logActivity(
  uid: string,
  payload: {
    type: string;
    entity: string;
    entityId: string;
    customerId?: string;
    planId?: string;
  }
) {
  await addDoc(collection(db, "users", uid, "activity"), {
    ...payload,
    createdAt: serverTimestamp(),
  });
}