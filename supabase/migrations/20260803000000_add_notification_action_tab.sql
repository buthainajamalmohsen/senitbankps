-- إشعارات بلا محادثة (مثل طلب تسجيل جديد بانتظار موافقة الأدمن) ما إلها conversation_id
-- تنتقل عليه عند الضغط — نحتاج نحدد تبويب الوجهة صراحة (مثلاً "team") بدل الافتراض الثابت
-- لتبويب "المحادثات" في الواجهة.
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS action_tab TEXT;
