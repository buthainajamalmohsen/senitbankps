import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface MessageEvaluation {
  id: string;
  customerMessage: string;
  employeeResponse: string;
  summary: string;
  score: number;
  sentiment: "positive" | "neutral" | "negative";
}

interface EmployeeEvaluationData {
  id: string;
  name: string;
  avatar?: string;
  department: string;
  overallScore: number;
  totalConversations: number;
  avgResponseTime: string;
  trend: number;
  messages: MessageEvaluation[];
  isLoading?: boolean;
  aiSummary?: string;
  strengths?: string[];
  improvements?: string[];
}

interface ConversationData {
  id: string;
  user_id: string;
  customer_name: string;
  channel: string;
  sentiment: string | null;
  satisfaction_score: number | null;
  response_time_minutes: number | null;
  status: string;
  created_at: string;
  conversation_messages: {
    content: string;
    sender_type: string;
  }[];
}

interface ProfileData {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  department: string | null;
}

export function useEmployeeEvaluations() {
  const { role, hasPermission } = useAuth();
  const [employees, setEmployees] = useState<EmployeeEvaluationData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEmployeeData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Check if user has permission to view all profiles
      if (!hasPermission(["admin", "manager"])) {
        setError("ليس لديك صلاحية لعرض تقييمات الموظفين");
        setIsLoading(false);
        return;
      }

      // Fetch all profiles (managers and admins can see all)
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("user_id, full_name, avatar_url, department");

      if (profilesError) throw profilesError;

      // Fetch all conversations
      const { data: conversations, error: convsError } = await supabase
        .from("conversations")
        .select("*, conversation_messages(content, sender_type)")
        .order("created_at", { ascending: false });

      if (convsError) throw convsError;

      // Group conversations by user_id
      const conversationsByUser = (conversations || []).reduce((acc, conv) => {
        if (!acc[conv.user_id]) acc[conv.user_id] = [];
        acc[conv.user_id].push(conv as any); // Cast to any to avoid strict type checks on the raw response until we map it
        return acc;
      }, {} as Record<string, ConversationData[]>);

      // Build employee data
      const employeesData: EmployeeEvaluationData[] = (profiles || []).map((profile: ProfileData) => {
        const userConvs = conversationsByUser[profile.user_id] || [];
        const totalConvs = userConvs.length;

        // Calculate average response time
        const responseTimes = userConvs
          .filter(c => c.response_time_minutes !== null)
          .map(c => c.response_time_minutes as number);
        const avgResponseTime = responseTimes.length > 0
          ? (responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length).toFixed(1)
          : "0";

        // Calculate average satisfaction
        const satisfactionScores = userConvs
          .filter(c => c.satisfaction_score !== null)
          .map(c => c.satisfaction_score as number);
        const avgSatisfaction = satisfactionScores.length > 0
          ? satisfactionScores.reduce((a, b) => a + b, 0) / satisfactionScores.length
          : 0;

        // Convert 5-point scale to 10-point scale
        const overallScore = avgSatisfaction > 0 ? avgSatisfaction * 2 : 0;

        // Calculate trend (compare last 7 days vs previous 7 days)
        const now = new Date();
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

        const recentConvs = userConvs.filter(c => new Date(c.created_at) >= weekAgo);
        const olderConvs = userConvs.filter(c => new Date(c.created_at) >= twoWeeksAgo && new Date(c.created_at) < weekAgo);

        const recentAvg = recentConvs.length > 0
          ? recentConvs.filter(c => c.satisfaction_score).reduce((a, c) => a + (c.satisfaction_score || 0), 0) / recentConvs.filter(c => c.satisfaction_score).length || 0
          : 0;
        const olderAvg = olderConvs.length > 0
          ? olderConvs.filter(c => c.satisfaction_score).reduce((a, c) => a + (c.satisfaction_score || 0), 0) / olderConvs.filter(c => c.satisfaction_score).length || 0
          : 0;

        const trend = olderAvg > 0 ? Math.round(((recentAvg - olderAvg) / olderAvg) * 100) : 0;

        // Create message evaluations from real conversations
        const messages: MessageEvaluation[] = userConvs.slice(0, 5).map((conv, idx) => {
          // Find the first customer message
          const customerMsg = conv.conversation_messages?.find(m => m.sender_type === 'customer' || m.sender_type === 'user')?.content
            || `محادثة مع ${conv.customer_name}`;

          return {
            id: conv.id,
            customerMessage: customerMsg,
            employeeResponse: `${conv.status === 'resolved' ? 'تم حل المشكلة' : conv.status === 'open' ? 'قيد المعالجة' : 'معلقة'}`,
            summary: `محادثة ${conv.sentiment === 'positive' ? 'إيجابية' : conv.sentiment === 'negative' ? 'سلبية' : 'محايدة'} - درجة الرضا: ${conv.satisfaction_score || 'غير مقيمة'}`,
            score: conv.satisfaction_score ? conv.satisfaction_score * 2 : 5,
            sentiment: (conv.sentiment as "positive" | "neutral" | "negative") || "neutral",
          };
        });

        return {
          id: profile.user_id,
          name: profile.full_name,
          avatar: profile.avatar_url || undefined,
          department: profile.department || "خدمة العملاء",
          overallScore: Number(overallScore.toFixed(1)),
          totalConversations: totalConvs,
          avgResponseTime: `${avgResponseTime} د`,
          trend,
          messages,
          isLoading: false,
        };
      });

      // Sort by overall score descending
      employeesData.sort((a, b) => b.overallScore - a.overallScore);

      setEmployees(employeesData);
    } catch (err) {
      console.error("Error fetching employee data:", err);
      setError("حدث خطأ في تحميل البيانات");
      toast.error("حدث خطأ في تحميل بيانات الموظفين");
    } finally {
      setIsLoading(false);
    }
  };

  const evaluateEmployeeWithAI = async (employeeId: string) => {
    const employee = employees.find(e => e.id === employeeId);
    if (!employee) return;

    // Mark as loading
    setEmployees(prev => prev.map(e =>
      e.id === employeeId ? { ...e, isLoading: true } : e
    ));

    try {
      // Fetch conversations for this employee
      const { data: conversations, error } = await supabase
        .from("conversations")
        .select("*")
        .eq("user_id", employeeId)
        .order("created_at", { ascending: false })
        .limit(10);

      if (error) throw error;

      if (!conversations || conversations.length === 0) {
        toast.info("لا توجد محادثات كافية لتقييم هذا الموظف");
        setEmployees(prev => prev.map(e =>
          e.id === employeeId ? { ...e, isLoading: false } : e
        ));
        return;
      }

      // Call AI evaluation backend API
      const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";
      const response = await fetch(`${API_URL}/api/evaluate-conversation`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          conversations,
          employee_name: employee.name
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to evaluate');
      }

      const result = await response.json();

      if (result?.evaluation) {
        const evaluation = result.evaluation;

        // Update employee with AI evaluation
        setEmployees(prev => prev.map(e => {
          if (e.id !== employeeId) return e;

          return {
            ...e,
            isLoading: false,
            overallScore: evaluation.overall_score || e.overallScore,
            aiSummary: evaluation.summary,
            strengths: evaluation.strengths,
            improvements: evaluation.improvements,
            messages: evaluation.message_evaluations?.map((me: { index: number; score: number; summary: string; sentiment: string }, idx: number) => ({
              id: conversations[me.index]?.id || `ai-${idx}`,
              customerMessage: `محادثة مع ${conversations[me.index]?.customer_name || 'عميل'}`,
              employeeResponse: conversations[me.index]?.status === 'resolved' ? 'تم الحل' : 'قيد المعالجة',
              summary: me.summary,
              score: me.score,
              sentiment: me.sentiment as "positive" | "neutral" | "negative",
            })) || e.messages,
          };
        }));

        toast.success("تم تحديث التقييم بنجاح");
      }
    } catch (err) {
      console.error("AI evaluation error:", err);
      toast.error("حدث خطأ في التقييم بالذكاء الاصطناعي");
      setEmployees(prev => prev.map(e =>
        e.id === employeeId ? { ...e, isLoading: false } : e
      ));
    }
  };

  useEffect(() => {
    fetchEmployeeData();
  }, [role]);

  return {
    employees,
    isLoading,
    error,
    refetch: fetchEmployeeData,
    evaluateWithAI: evaluateEmployeeWithAI,
  };
}
