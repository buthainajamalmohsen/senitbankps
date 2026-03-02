
-- تفعيل الوصول للمحادثات والرسائل لجميع المستخدمين المسجلين
-- هذا يضمن ظهور البيانات في لوحة التحكم

ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_messages ENABLE ROW LEVEL SECURITY;

-- السماح بالقراءة للجميع (أو للمسجلين)
DROP POLICY IF EXISTS "Allow select for authenticated users" ON public.conversations;
CREATE POLICY "Allow select for authenticated users" 
ON public.conversations FOR SELECT 
TO authenticated 
USING (true);

DROP POLICY IF EXISTS "Allow select for authenticated users" ON public.conversation_messages;
CREATE POLICY "Allow select for authenticated users" 
ON public.conversation_messages FOR SELECT 
TO authenticated 
USING (true);

-- السماح بالإدخال أيضاً (لاستقبال الرسائل)
DROP POLICY IF EXISTS "Allow insert for everyone" ON public.conversations;
CREATE POLICY "Allow insert for everyone" 
ON public.conversations FOR INSERT 
WITH CHECK (true);

DROP POLICY IF EXISTS "Allow insert for everyone" ON public.conversation_messages;
CREATE POLICY "Allow insert for everyone" 
ON public.conversation_messages FOR INSERT 
WITH CHECK (true);

-- السماح بالتحديث (لتغيير الحالة أو المسؤول)
DROP POLICY IF EXISTS "Allow update for authenticated users" ON public.conversations;
CREATE POLICY "Allow update for authenticated users" 
ON public.conversations FOR UPDATE 
TO authenticated 
USING (true);
