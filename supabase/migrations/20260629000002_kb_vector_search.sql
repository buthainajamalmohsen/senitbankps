-- ════════════════════════════════════════════════════════════════
--  مرحلة A: البحث الدلالي (Vector Search) على قاعدة المعرفة
--  embeddings بـ 384 بُعد من نموذج paraphrase-multilingual-MiniLM-L12-v2
-- ════════════════════════════════════════════════════════════════

-- 1) تفعيل امتداد المتجهات
CREATE EXTENSION IF NOT EXISTS vector;

-- 2) عمود الـ embedding على قاعdة المعرفة
ALTER TABLE public.knowledge_base ADD COLUMN IF NOT EXISTS embedding vector(384);

-- 3) (لاحقاً عند تجاوز ~10 آلاف صف، يُنصح بفهرس HNSW لتسريع البحث):
--    CREATE INDEX idx_kb_embedding ON public.knowledge_base
--        USING hnsw (embedding vector_cosine_ops);
--    حالياً البحث المباشر (exact) أدق وسريع لحجم البيانات الحالي.

-- 4) دالة البحث الدلالي: تستقبل المتجه كنص '[..]' وتعيد أقرب المقاطع
CREATE OR REPLACE FUNCTION public.match_knowledge(
    query_embedding text,
    match_count int DEFAULT 6,
    filter_category text DEFAULT NULL
)
RETURNS TABLE (
    id uuid,
    title text,
    answer text,
    category text,
    source text,
    source_url text,
    similarity float
)
LANGUAGE sql STABLE
AS $$
    SELECT
        kb.id, kb.title, kb.answer, kb.category, kb.source, kb.source_url,
        1 - (kb.embedding <=> query_embedding::vector) AS similarity
    FROM public.knowledge_base kb
    WHERE kb.is_active = true
      AND kb.embedding IS NOT NULL
      AND (filter_category IS NULL OR kb.category = filter_category)
    ORDER BY kb.embedding <=> query_embedding::vector
    LIMIT match_count;
$$;
