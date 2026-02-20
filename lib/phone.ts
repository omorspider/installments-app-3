// lib/phone.ts
export function normalizePhone(phoneRaw: string) {
  const p = (phoneRaw || "").trim();

  // يشيل مسافات وشرطات
  const cleaned = p.replace(/[^\d+]/g, "");

  // لو 00 -> +
  if (cleaned.startsWith("00")) return "+" + cleaned.slice(2);

  // لو مصري محلي 01xxxxxxxxx -> +20...
  if (cleaned.startsWith("01") && cleaned.length === 11) return "+20" + cleaned;

  // لو مفيش + خالص، سيبه زي ما هو (بس الأفضل +)
  return cleaned;
}