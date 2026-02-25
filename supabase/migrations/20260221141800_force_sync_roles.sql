-- ملف مزامنة فورية لتفعيل صلاحيات المسؤولين والموظفين الموجودين حالياً
DO $$ 
BEGIN 
    -- 1. المسؤولين
    PERFORM public.setup_user_by_email('khaled.mansour@pib.ps', 'admin'::public.app_role, 'خالد منصور');
    PERFORM public.setup_user_by_email('ahmad@pib.ps', 'manager'::public.app_role, 'أحمد محمد');

    -- 2. فريق خدمة العملاء (الموظفين)
    PERFORM public.setup_user_by_email('sara.khalil@pib.ps', 'employee'::public.app_role, 'سارة خليل');
    PERFORM public.setup_user_by_email('ahmad.yousef@pib.ps', 'employee'::public.app_role, 'أحمد يوسف');
    PERFORM public.setup_user_by_email('lina.omar@pib.ps', 'employee'::public.app_role, 'لينا عمر');
    PERFORM public.setup_user_by_email('mahmoud.hassan@pib.ps', 'employee'::public.app_role, 'محمود حسن');
    PERFORM public.setup_user_by_email('nour.aldin@pib.ps', 'employee'::public.app_role, 'نور الدين');
    PERFORM public.setup_user_by_email('hiba.salem@pib.ps', 'employee'::public.app_role, 'هبة سالم');

    -- تحديث قسم خالد ليكون مميزاً
    UPDATE public.profiles SET department = 'إدارة النظام' WHERE LOWER(email) = LOWER('khaled.mansour@pib.ps');
END $$;
