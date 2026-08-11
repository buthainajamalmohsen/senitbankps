-- توحيد نظام تقييم أداء الموظف: جدول evaluations يصير سجل مراجعة رسمية دورية
-- محسوبة من معادلة موزونة حتمية (CSAT + تقييم مشرف + تقييم AI + SLA + نسبة حل)،
-- مش تخمين LLM حر ولا بيانات تجريبية عشوائية.

-- conversation_id: كانت الكتابة القديمة (whatsappController.js) تحاول تخزّنه بدون
-- ما يكون معرّف بأي migration سابقة — عمود كامن ناقص.
-- ملاحظة: conversations.id من نوع TEXT وليس UUID رغم أن قيمه بصيغة UUID (نفس ملاحظة
-- migration 20260727130000_add_notification_conversation_id.sql) — لازم نطابقه بنفس النوع.
ALTER TABLE public.evaluations ADD COLUMN IF NOT EXISTS conversation_id TEXT REFERENCES public.conversations(id);

-- فترة المراجعة (بدل ما تبقى مربوطة فقط بلحظة الإنشاء created_at)
ALTER TABLE public.evaluations ADD COLUMN IF NOT EXISTS period_start DATE;
ALTER TABLE public.evaluations ADD COLUMN IF NOT EXISTS period_end DATE;

-- تفصيل مكوّنات السكور المحسوب (شفافية وقابلية تدقيق أمام أي مراجعة)
ALTER TABLE public.evaluations ADD COLUMN IF NOT EXISTS score_breakdown JSONB;

-- فهرس لتسريع تجميع محادثات موظف بفترة زمنية (يُستخدم بكثافة من employeePerformanceService)
CREATE INDEX IF NOT EXISTS idx_conversations_user_id_created_at ON public.conversations(user_id, created_at);

-- أوزان معادلة التقييم الافتراضية — قابلة للتعديل من لوحة الإعدادات لاحقاً بنفس نمط sla_settings
INSERT INTO public.system_settings (key, value, description)
VALUES (
    'employee_evaluation_weights',
    '{"csat":0.35,"agent_rating":0.25,"ai_rating":0.15,"sla_compliance":0.15,"resolution_rate":0.10,"min_conversations":5}',
    'أوزان معادلة تقييم أداء الموظف (تجمع csat/agent_rating/ai_rating/sla_compliance/resolution_rate = 1.0) وأدنى عدد محادثات لاعتبار السكور موثوقاً'
)
ON CONFLICT (key) DO NOTHING;
