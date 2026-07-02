-- ════════════════════════════════════════════════════════════════
--  مرحلة B: ذاكرة العميل عبر الجلسات (Long-term Memory)
--  مرتبطة برقم العميل، فتبقى رغم تقسيم المحادثات لجلسات 10 دقائق
-- ════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.customer_memory (
    customer_phone     TEXT PRIMARY KEY,
    customer_name      TEXT,
    summary            TEXT,                       -- ملخص متجدّد لتاريخ تعامل العميل
    key_facts          TEXT[] DEFAULT '{}',        -- حقائق مهمة (تفضيلات، مشاكل متكررة)
    language           TEXT DEFAULT 'ar',
    last_category      TEXT,
    interaction_count  INT DEFAULT 0,
    updated_at         TIMESTAMP WITH TIME ZONE DEFAULT now(),
    created_at         TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.customer_memory ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    CREATE POLICY "Authenticated can read customer memory" ON public.customer_memory
        FOR SELECT TO authenticated USING (true);
EXCEPTION WHEN duplicate_object THEN END $$;

DO $$ BEGIN
    CREATE POLICY "Managers manage customer memory" ON public.customer_memory
        FOR ALL USING (has_role(auth.uid(), 'manager'::app_role) OR has_role(auth.uid(), 'admin'::app_role));
EXCEPTION WHEN duplicate_object THEN END $$;
