// Arabic category values are produced by the ML classifier and stored in the
// database as-is. This map renders an English label for display only — the
// underlying value stays Arabic so classification, filtering and sorting keep working.
export const CATEGORY_LABELS: Record<string, string> = {
  "مشاكل التطبيق": "App Issues",
  "تأخر التحويلات": "Transfer Delays",
  "استفسارات الرصيد": "Balance Inquiries",
  "إعادة تعيين كلمة المرور": "Password Reset",
  "مشاكل البطاقة": "Card Issues",
  "رسوم غير متوقعة": "Unexpected Fees",
  "تحديث البيانات": "Data Update",
  "ATM": "ATM",
  "خدمات إلكترونية": "E-Services",
  "طلبات": "Requests",
  "شكاوى": "Complaints",
  "احتيال": "Fraud",
  "استفسارات عامة": "General Inquiries",
  "عبث": "Spam / Abuse",
  "شركات": "Companies",
  "خدمة": "Service",
};

/** English display label for a stored (Arabic) category value. */
export function catLabel(cat?: string | null): string {
  if (!cat) return "Uncategorized";
  return CATEGORY_LABELS[cat] ?? cat;
}
