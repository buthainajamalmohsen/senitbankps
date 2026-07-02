-- ════════════════════════════════════════════════════════════════
--  ربط قاعدة المعرفة بمحتوى موقع البنك (تحديث تلقائي)
-- ════════════════════════════════════════════════════════════════

-- مصدر المُدخل: 'manual' (مكتوب يدوياً ومعتمد) أو 'web' (مسحوب من الموقع تلقائياً)
BEGIN; ALTER TABLE public.knowledge_base ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'manual'; COMMIT;
-- رابط الصفحة التي جاء منها المحتوى (لمدخلات الموقع)
BEGIN; ALTER TABLE public.knowledge_base ADD COLUMN IF NOT EXISTS source_url TEXT; COMMIT;
-- بصمة المحتوى لمنع التكرار وكشف التغييرات
BEGIN; ALTER TABLE public.knowledge_base ADD COLUMN IF NOT EXISTS content_hash TEXT; COMMIT;

CREATE INDEX IF NOT EXISTS idx_kb_source ON public.knowledge_base (source);
