-- الإشعارات كانت بلا أي ربط فعلي بالمحادثة (الواجهة كانت تحاول تستخرج رقم المحادثة من نص
-- العنوان بصيغة [CID:xxx] لكن الباك إند ما كان يكتبها أبداً) — الضغط على إشعار كان ينقل
-- لتبويب "المحادثات" العام بس بدون ما يفتح المحادثة المقصودة تحديداً.
-- conversations.id هو TEXT وليس UUID رغم أن قيمه بصيغة UUID، فلازم نطابقه بنفس النوع.
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS conversation_id TEXT REFERENCES public.conversations(id);
