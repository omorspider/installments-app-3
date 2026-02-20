// lib/whatsappTemplates.ts

export type ReminderType = "overdue" | "today" | "next7" | "pending";

export function buildReminderMessage(args: {
  type: ReminderType;
  customerName: string;
  phone?: string;
  planName: string;
  amount: number;
  dueYMD: string; // "YYYY-MM-DD"
}) {
  const { type, customerName, planName, amount, dueYMD } = args;

  const money = Number(amount || 0).toLocaleString();

  if (type === "overdue") {
    return `أ/ ${customerName}، تنبيه: قسط خطة ${planName} بقيمة ${money} كان مستحق بتاريخ ${dueYMD} ولم يتم السداد بعد. لو حضرتك سددت بالفعل تجاهل الرسالة، ولو محتاج مساعدة قولي.`;
  }

  if (type === "today") {
    return `أ/ ${customerName}، تذكير: قسط خطة ${planName} بقيمة ${money} مستحق اليوم (${dueYMD}). لو حضرتك سددت بالفعل تجاهل الرسالة.`;
  }

  if (type === "next7") {
    return `أ/ ${customerName}، تذكير مبكر: قسط خطة ${planName} بقيمة ${money} مستحق بتاريخ ${dueYMD}.`;
  }

  // pending (عام)
  return `أ/ ${customerName}، تذكير بقسط خطة ${planName} بقيمة ${money} مستحق بتاريخ ${dueYMD}.`;
}