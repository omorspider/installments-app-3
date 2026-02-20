import { auth } from "@/lib/firebase";

export function getUidOrThrow() {
  const u = auth.currentUser;
  if (!u) throw new Error("Not logged in");
  return u.uid;
}