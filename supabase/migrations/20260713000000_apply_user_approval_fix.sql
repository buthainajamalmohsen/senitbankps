-- إصلاح تطبيق نظام الموافقة على المستخدمين الجدد
-- (الميجريشن السابق 20260630000001 لم يُطبَّق على قاعدة البيانات الفعلية،
--  فكان المستخدم الجديد يظهر مباشرة ضمن أعضاء الفريق بدون موافقة)

-- 1) التأكد من وجود عمود status (كل مستخدم جديد يبدأ pending) + سبب الرفض
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'active', 'rejected')),
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- 2) تفعيل كل المستخدمين الموجودين حالياً حتى لا يختفوا من لوحة الفريق
--    (إضافة العمود تملأ الصفوف القديمة بالقيمة الافتراضية 'pending')
UPDATE public.profiles SET status = 'active' WHERE status = 'pending';

-- 3) إعادة التسجيلات الجديدة التي لم تتم مراجعتها بعد إلى حالة الانتظار
--    عدّلي/احذفي هذا السطر حسب الحاجة — الغرض إظهارها بصفحة "طلبات التسجيل"
UPDATE public.profiles SET status = 'pending' WHERE email = 'mohsen.hm@pib.ps';

-- 4) RLS: السماح للأدمن بتحديث status لأي مستخدم (موافقة/رفض من الواجهة مباشرة)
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
