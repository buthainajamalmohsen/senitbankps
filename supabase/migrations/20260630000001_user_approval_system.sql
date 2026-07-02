-- نظام الموافقة على المستخدمين الجدد
-- كل مستخدم جديد يبدأ بـ status='pending' ويحتاج موافقة الأدمن

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'active', 'rejected')),
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- المستخدمون الحاليون يصبحون active فوراً (لا يتأثرون بالنظام الجديد)
UPDATE public.profiles SET status = 'active' WHERE status = 'pending';

-- RLS: السماح للأدمن بتحديث status في profiles
-- (السياسات القراءة موجودة من قبل)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename  = 'profiles'
      AND policyname = 'Admin can update any profile status'
  ) THEN
    CREATE POLICY "Admin can update any profile status"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE user_id = auth.uid() AND role = 'admin'
      )
    );
  END IF;
END $$;