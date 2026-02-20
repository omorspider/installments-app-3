import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

export async function logError(uid: string, where: string, err: any, extra?: any) {
  try {
    const msg = (err?.message || String(err || "")).toString();
    await addDoc(collection(db, "users", uid, "errors"), {
      where,
      message: msg,
      raw: String(err),
      extra: extra ?? null,
      createdAt: serverTimestamp(),
    });
  } catch {
    // don't crash the app if logging fails
  }
}