-- نظام ربط الأدوار والملفات الشخصية المطور (ذكي وغير حساس لحالة الأحرف)
CREATE OR REPLACE FUNCTION public.setup_user_by_email(target_email TEXT, target_role public.app_role, target_name TEXT)
RETURNS VOID AS $$
DECLARE
    actual_user_id UUID;
BEGIN
    -- 1. البحث عن الـ ID الفعلي والجديد للمستخدم من نظام التحقق (بشكل غير حساس للأحرف)
    SELECT id INTO actual_user_id FROM auth.users WHERE LOWER(email) = LOWER(target_email);
    
    IF actual_user_id IS NOT NULL THEN
        -- 2. التأكد من تعيين الدور للمستخدم الصحيح
        -- نقوم بحذف أي أدوار قديمة مرتبطة بإيميله أو الـ ID القديم لضمان النظافة
        DELETE FROM public.user_roles WHERE user_id = actual_user_id;
        
        INSERT INTO public.user_roles (user_id, role)
        VALUES (actual_user_id, target_role);

        -- 3. تحديث الملف الشخصي وربطه بالـ ID الجديد الصحيح
        -- إذا كان هناك ملف قديم بنفس الإيميل ولكن بـ ID مختلف، سنحدثه
        IF EXISTS (SELECT 1 FROM public.profiles WHERE LOWER(email) = LOWER(target_email)) THEN
            UPDATE public.profiles 
            SET user_id = actual_user_id, 
                full_name = target_name, 
                department = 'خدمة العملاء'
            WHERE LOWER(email) = LOWER(target_email);
        ELSE
            -- إذا لم يوجد ملف، ننشئ واحداً جديداً
            INSERT INTO public.profiles (user_id, full_name, email, department)
            VALUES (actual_user_id, target_name, target_email, 'خدمة العملاء');
        END IF;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- تطبيق الإعدادات فوراً على جميع الموظفين
DO $$ 
BEGIN 
    -- المسؤول (خالد منصور) والمدير (أحمد محمد)
    PERFORM public.setup_user_by_email('khaled.mansour@pib.ps', 'admin'::public.app_role, 'خالد منصور');
    PERFORM public.setup_user_by_email('ahmad@pib.ps', 'manager'::public.app_role, 'أحمد محمد');
    
    -- بقية الموظفين
    PERFORM public.setup_user_by_email('nada.khalil@pib.ps', 'employee'::public.app_role, 'ندى خليل');
    PERFORM public.setup_user_by_email('sara.khalil@pib.ps', 'employee'::public.app_role, 'سارة خليل');
    PERFORM public.setup_user_by_email('ahmad.yaseen@pib.ps', 'employee'::public.app_role, 'أحمد ياسين');
    PERFORM public.setup_user_by_email('laila.hassan@pib.ps', 'employee'::public.app_role, 'ليلى حسن');
    PERFORM public.setup_user_by_email('mohammad.omar@pib.ps', 'employee'::public.app_role, 'محمد عمر');
    PERFORM public.setup_user_by_email('nour.aldeen@pib.ps', 'employee'::public.app_role, 'نور الدين');
    PERFORM public.setup_user_by_email('ahmad.yousef@pib.ps', 'employee'::public.app_role, 'أحمد يوسف');
    PERFORM public.setup_user_by_email('lina.omar@pib.ps', 'employee'::public.app_role, 'لينا عمر');
    PERFORM public.setup_user_by_email('mahmoud.hassan@pib.ps', 'employee'::public.app_role, 'محمود حسن');
    PERFORM public.setup_user_by_email('hiba.salem@pib.ps', 'employee'::public.app_role, 'هبة سالم');
END $$;
