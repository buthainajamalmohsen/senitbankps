-- تقييم المحادثة من 3 أطراف: العميل (CSAT، موجود مسبقاً بـmetadata.csat_score)،
-- الموظف/المشرف (خانة مشتركة واحدة يقدر أي منهما يملأها أو يعدّلها)، والـAI (تلقائي عند إغلاق المحادثة).
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS agent_rating SMALLINT CHECK (agent_rating BETWEEN 1 AND 5);
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS agent_rating_comment TEXT;
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS agent_rated_by UUID REFERENCES auth.users(id);
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS agent_rated_at TIMESTAMPTZ;

ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS ai_rating SMALLINT CHECK (ai_rating BETWEEN 1 AND 5);
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS ai_rating_reason TEXT;
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS ai_rated_at TIMESTAMPTZ;
