import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";

function downloadJSON(filename: string, data: any) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function exportFullBackupJSON(uid: string) {
  const customersSnap = await getDocs(collection(db, "users", uid, "customers"));

  const customers: any[] = [];
  const plans: any[] = [];
  const installments: any[] = [];

  for (const c of customersSnap.docs) {
    const cData = c.data();
    customers.push({ id: c.id, ...cData });

    const plansSnap = await getDocs(collection(db, "users", uid, "customers", c.id, "plans"));
    for (const p of plansSnap.docs) {
      const pData = p.data();
      plans.push({ id: p.id, customerId: c.id, ...pData });

      const instSnap = await getDocs(
        collection(db, "users", uid, "customers", c.id, "plans", p.id, "installments")
      );
      for (const inst of instSnap.docs) {
        const iData = inst.data();
        installments.push({ id: inst.id, customerId: c.id, planId: p.id, ...iData });
      }
    }
  }

  const now = new Date();
  const ymd = now.toISOString().slice(0, 10);
  downloadJSON(`backup-${ymd}.json`, { exportedAt: now.toISOString(), uid, customers, plans, installments });
}