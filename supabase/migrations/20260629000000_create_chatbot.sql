-- ════════════════════════════════════════════════════════════════
--  المرحلة 1: الشات بوت المعرفي (RAG) + التحكم البشري
-- ════════════════════════════════════════════════════════════════

-- 1) قاعدة المعرفة: الأسئلة الشائعة وأجوبتها المعتمدة من البنك
CREATE TABLE IF NOT EXISTS public.knowledge_base (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title       TEXT NOT NULL,                 -- عنوان مختصر (مثلاً: "خطوات إعادة تعيين كلمة المرور")
    answer      TEXT NOT NULL,                 -- الجواب المعتمد الذي سيستخدمه البوت حرفياً كمرجع
    category    TEXT,                          -- مطابق لتصنيفات النظام (استفسارات الرصيد، مشاكل البطاقة ...)
    keywords    TEXT[] DEFAULT '{}',           -- كلمات مفتاحية للمطابقة السريعة (RAG)
    is_active   BOOLEAN NOT NULL DEFAULT true,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.knowledge_base ENABLE ROW LEVEL SECURITY;

-- كل مستخدم مسجّل يقدر يقرأ قاعدة المعرفة؛ المدراء/الآدمن يعدّلون
DO $$ BEGIN
    CREATE POLICY "Authenticated can read KB" ON public.knowledge_base
        FOR SELECT TO authenticated USING (true);
EXCEPTION WHEN duplicate_object THEN END $$;

DO $$ BEGIN
    CREATE POLICY "Managers manage KB" ON public.knowledge_base
        FOR ALL USING (has_role(auth.uid(), 'manager'::app_role) OR has_role(auth.uid(), 'admin'::app_role));
EXCEPTION WHEN duplicate_object THEN END $$;

-- 2) أعمدة التحكم بالبوت على مستوى كل محادثة
BEGIN; ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS bot_enabled BOOLEAN NOT NULL DEFAULT false; COMMIT;
BEGIN; ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS bot_escalated BOOLEAN NOT NULL DEFAULT false; COMMIT;

-- 3) إعداد عام لتفعيل البوت (يقدر المدير يطفيه للنظام كله)
INSERT INTO public.system_settings (key, value, description)
VALUES ('bot_settings', '{"enabled": true, "auto_handoff_on_negative": true}', 'إعدادات الشات بوت المعرفي')
ON CONFLICT (key) DO NOTHING;
