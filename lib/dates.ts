import { Timestamp } from "firebase/firestore";

export function inputDateToTimestamp(dateStr: string) {
  // dateStr: YYYY-MM-DD
  return Timestamp.fromDate(new Date(`${dateStr}T00:00:00`));
}