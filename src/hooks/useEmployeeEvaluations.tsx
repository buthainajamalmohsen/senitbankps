import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface ChatMessage {
  content: string;
  sender_type: 'customer' | 'employee';
  sent_at: string;
}

interface MessageEvaluation {
  id: string;
  transcript: ChatMessage[];
  summary: string;
  score: number;
  sentiment: "positive" | "neutral" | "negative";
  customerMessage: string;
  employeeResponse: string;
}

interface EmployeeEvaluationData {
  id: string;
  name: string;
  avatar?: string;
  department: string;
  overallScore: number | null;
  totalConversations: number;
  avgResponseTime: string;
  trend: number | null;
  messages: MessageEvaluation[];
  isLoading?: boolean;
  aiSummary?: string;
  strengths?: string[];
  improvements?: string[];
}

export const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
// "all": بيانات هاي المنصة تراكمية من فترة طويلة — تضييقها لآخر شهر بيخلي أغلب الموظفين
// يبينوا بلا بيانات كافية رغم إنه عندهم محادثات حقيقية كتير. نفس الافتراضي بـEmployeePerformance.tsx.
export const DEFAULT_PERIOD = "all";

export async function authHeaders(): Promise<Record<string, string> | null> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;
  return {
    Authorization: `Bearer ${session.access_token}`,
    'ngrok-skip-browser-warning': 'true',
  };
}

function formatResponseTime(minutes: number | null): string {
  if (minutes === null) return "-";
  return `${minutes.toFixed(1)} min`;
}

/** يحوّل محادثات خام من الباك اند لشكل MessageEvaluation المعروض بكرت الموظف — يستخدمها
 * أيضاً EmployeeEvaluationCard لما يجلب ترانسكريبت موظف واحد بشكل كسول عند فتح الكرت. */
export function mapRecentConversations(recentConversations: any[]): MessageEvaluation[] {
  return recentConversations.map((c: any) => {
    const sortedMsgs = (c.conversation_messages || []).sort((a: any, b: any) =>
      new Date(a.sent_at).getTime() - new Date(b.sent_at).getTime()
    );
    // سكور المحادثة المعروض: تقييم مشرف حقيقي، وإلا تقييم AI، وإلا تقييم عميل — أول متاح فعلياً
    const realRating = c.agent_rating ?? c.ai_rating ?? c.metadata?.csat_score ?? null;

    return {
      id: c.id,
      transcript: sortedMsgs,
      summary: c.ai_rating_reason || `${c.category || 'خدمة عملاء'} — #${String(c.id).slice(-4)}`,
      score: realRating !== null ? realRating * 2 : 0, // 1-5 → 1-10 لعرض النجوم بنفس نمط الكرت
      sentiment: (c.metadata?.sentiment || 'neutral') as any,
      customerMessage: sortedMsgs.find((m: any) => m.sender_type === 'customer')?.content || "",
      employeeResponse: sortedMsgs.find((m: any) => m.sender_type !== 'customer')?.content || "",
    };
  });
}

export function useEmployeeEvaluations() {
  const { role } = useAuth();
  const [employees, setEmployees] = useState<EmployeeEvaluationData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEmployeeData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const headers = await authHeaders();
      if (!headers) { setIsLoading(false); return; }

      // لوحة كل الموظفين — نداء واحد بس. السكور/الاتجاه/تفصيل المعايير/وقت الاستجابة كلها
      // جاهزة من نفس هالاستدعاء (محسوبة أصلاً بالباك اند)؛ الترانسكريبت الكامل لمحادثات كل
      // موظف تقيل الحساب وما إله داعي إلا لما المدير يفتح كرت الموظف فعلياً — بيتجلب هناك
      // بشكل كسول (راجع EmployeeEvaluationCard) بدل ما نجلبه هون لكل الموظفين السبعة دفعة وحدة.
      const listRes = await fetch(`${API_BASE}/api/employees/performance?period=${DEFAULT_PERIOD}`, { headers });
      if (!listRes.ok) throw new Error(`Failed to fetch employees (${listRes.status})`);
      const { employees: scorecards } = await listRes.json();

      const mapped: EmployeeEvaluationData[] = (scorecards || []).map((s: any) => ({
        id: s.employeeId,
        name: s.name || "Employee",
        department: s.department || "خدمة العملاء",
        // 0-100 نفس مقياس صفحة "أداء الموظفين" — بدون هيك كان نفس الرقم يظهر 93% بصفحة
        // وبصيغة 9.3/10 بهاي الصفحة، فيبين وكأنه رقمين مختلفين رغم إنه نفس القيمة بالضبط.
        overallScore: s.reliable ? s.score : null,
        totalConversations: s.totalConversations || 0,
        avgResponseTime: formatResponseTime(s.avgResponseMinutes ?? null),
        trend: s.trend,
        messages: [], // يتعبّى كسولاً عند فتح الكرت — راجع EmployeeEvaluationCard
        // ما في نص AI وصفي بهاي المرحلة — يتولّد فقط لما المدير يطلب مراجعة رسمية (generateReview)
        aiSummary: undefined,
        strengths: undefined,
        improvements: undefined,
        isLoading: false,
      }));

      setEmployees(mapped);
    } catch (err: any) {
      console.error("Fetch Data Error:", err);
      setError("Failed to fetch staff data");
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * يولّد مراجعة أداء رسمية (draft بجدول evaluations) من السكور المحسوب حتمياً —
   * مش تخمين LLM حر. يحتاج على الأقل الحد الأدنى من المحادثات (افتراضياً 5) وإلا يرجع خطأ واضح.
   */
  const generateReview = async (employeeId: string) => {
    const employee = employees.find(e => e.id === employeeId);
    if (!employee) return;

    try {
      setEmployees(prev => prev.map(e => e.id === employeeId ? { ...e, isLoading: true } : e));

      const headers = await authHeaders();
      if (!headers) throw new Error("لا توجد جلسة نشطة");

      const response = await fetch(`${API_BASE}/api/employees/${employeeId}/reviews`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        // نفس الفترة المعروضة بالشاشة (DEFAULT_PERIOD) — بدون هذا كان الباك اند يفترض
        // آخر 30 يوم بس فيفشل التوليد لموظفين بياناتهم أقدم رغم ظهور سكورهم بالشاشة
        body: JSON.stringify({ period: DEFAULT_PERIOD }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'فشل توليد المراجعة');

      toast.success(`تم توليد مراجعة أداء رسمية لـ ${employee.name} (${result.review?.overall_score?.toFixed?.(1) ?? '-'}/10)`);
    } catch (err: any) {
      console.error("Review Generation Error:", err);
      toast.error(`فشل توليد المراجعة: ${err.message}`);
    } finally {
      setEmployees(prev => prev.map(e => e.id === employeeId ? { ...e, isLoading: false } : e));
    }
  };

  useEffect(() => { fetchEmployeeData(); }, [role]);

  return { employees, isLoading, error, refetch: fetchEmployeeData, evaluateWithAI: generateReview };
}
