-- إضافة أعمدة جديدة لجدول المحادثات (هذا الجدول موجود بالتأكيد لأنه الأساسي)
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS overall_score NUMERIC;
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS summary TEXT;
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS strengths TEXT[];
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS improvements TEXT[];

-- التحقق من وجود جدول الرسائل قبل إضافة أعمدة له لتجنب الخطأ
DO $$ 
BEGIN 
    IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'conversation_messages') THEN
        ALTER TABLE public.conversation_messages ADD COLUMN IF NOT EXISTS message_score NUMERIC;
        ALTER TABLE public.conversation_messages ADD COLUMN IF NOT EXISTS message_summary TEXT;
    END IF;
END $$;
