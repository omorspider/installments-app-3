// lib/date.ts
import { Timestamp } from "firebase/firestore";

export function toYMD(ts?: Timestamp | null) {
  if (!ts?.toDate) return "-";
  const d = ts.toDate();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}