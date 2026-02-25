
-- إصلاح شامل وعميق لجدول المحادثات والرسائل لضمان التوافق التام
DO $$ 
BEGIN 
    -- 1. التأكد من وجود جدول المحادثات بالمواصفات الصحيحة
    IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'conversations') THEN
        CREATE TABLE public.conversations (
            id TEXT NOT NULL DEFAULT gen_random_uuid()::text PRIMARY KEY,
            user_id UUID NOT NULL,
            customer_name TEXT,
            customer_phone TEXT,
            channel TEXT NOT NULL DEFAULT 'whatsapp',
            status TEXT NOT NULL DEFAULT 'open',
            sentiment TEXT DEFAULT 'neutral',
            category TEXT,
            overall_score NUMERIC,
            summary TEXT,
            strengths TEXT[],
            improvements TEXT[],
            metadata JSONB DEFAULT '{}'::jsonb,
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
        );
    ELSE
        -- التأكد من وجود الأعمدة الأساسية وضبط القيم الافتراضية
        BEGIN ALTER TABLE public.conversations ALTER COLUMN id SET DEFAULT gen_random_uuid()::text; EXCEPTION WHEN OTHERS THEN END;
        BEGIN ALTER TABLE public.conversations ALTER COLUMN customer_name DROP NOT NULL; EXCEPTION WHEN OTHERS THEN END;
        BEGIN ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS user_id UUID; EXCEPTION WHEN OTHERS THEN END;
        BEGIN ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'open'; EXCEPTION WHEN OTHERS THEN END;
        BEGIN ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS customer_name TEXT; EXCEPTION WHEN OTHERS THEN END;
        BEGIN ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS customer_phone TEXT; EXCEPTION WHEN OTHERS THEN END;
        BEGIN ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS channel TEXT NOT NULL DEFAULT 'whatsapp'; EXCEPTION WHEN OTHERS THEN END;
        BEGIN ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS category TEXT; EXCEPTION WHEN OTHERS THEN END;
        BEGIN ALTER TABLE public.conversations ADD COLUMN overall_score NUMERIC; EXCEPTION WHEN OTHERS THEN END;
        BEGIN ALTER TABLE public.conversations ADD COLUMN summary TEXT; EXCEPTION WHEN OTHERS THEN END;
        BEGIN ALTER TABLE public.conversations ADD COLUMN strengths TEXT[]; EXCEPTION WHEN OTHERS THEN END;
        BEGIN ALTER TABLE public.conversations ADD COLUMN improvements TEXT[]; EXCEPTION WHEN OTHERS THEN END;
        BEGIN ALTER TABLE public.conversations ADD COLUMN metadata JSONB DEFAULT '{}'::jsonb; EXCEPTION WHEN OTHERS THEN END;
    END IF;

    -- إعادة تحميل الكاش (اختياري، يظهر لـ PostgREST أن الجدول تغير)
    NOTIFY pgrst, 'reload schema';

    -- 2. التأكد من وجود جدول الرسائل وربطه بالمحادثات
    IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'conversation_messages') THEN
        CREATE TABLE public.conversation_messages (
            id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
            conversation_id TEXT NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
            content TEXT NOT NULL,
            sender_type TEXT NOT NULL DEFAULT 'employee',
            sender_name TEXT NOT NULL,
            sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
        );
    END IF;

END $$;
