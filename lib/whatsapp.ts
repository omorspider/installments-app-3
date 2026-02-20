// lib/whatsapp.ts

/**
 * يحول رقم الهاتف لصيغة واتساب wa.me بدون + وبدون مسافات/شرطات
 * ملاحظة: الأفضل تخزن الرقم دولي من البداية (مثال: +2010xxxxxxx)
 */
export function normalizePhoneForWhatsApp(phoneRaw: string) {
  const cleaned = (phoneRaw || "")
    .trim()
    .replace(/[^\d+]/g, ""); // يخلي أرقام و + فقط

  // لو فيه + نشيله لwa.me
  if (cleaned.startsWith("+")) return cleaned.slice(1);

  // لو المستخدم كاتب 00 بدل + (مثال 0020...)
  if (cleaned.startsWith("00")) return cleaned.slice(2);

  // لو رقم مصري محلي (01xxxxxxxxx) وحابب تضيف كود تلقائي:
  // انت ممكن تلغي الجزء ده لو بتخزن دولي دايمًا.
  if (cleaned.startsWith("01") && cleaned.length === 11) return "20" + cleaned;

  // غير كده رجّع الرقم زي ما هو (يفضل يكون دولي)
  return cleaned;
}

export function buildWhatsAppUrl(phoneRaw: string, message: string) {
  const phone = normalizePhoneForWhatsApp(phoneRaw);
  const text = encodeURIComponent(message || "");
  return `https://wa.me/${phone}?text=${text}`;
}

/** رسالة جاهزة */
export function buildInstallmentMessage(args: {
  customerName: string;
  planName: string;
  amount: number;
  dueDateISO: string; // "YYYY-MM-DD"
}) {
  const { customerName, planName, amount, dueDateISO } = args;

  return `أ/ ${customerName}، تذكير بقسط خطة ${planName} بقيمة ${Number(amount).toLocaleString()} مستحق بتاريخ ${dueDateISO}.`;
}