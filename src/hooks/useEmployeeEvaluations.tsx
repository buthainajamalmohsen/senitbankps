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

export function useEmployeeEvaluations() {
  const { role } = useAuth();
  const [employees, setEmployees] = useState<EmployeeEvaluationData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEmployeeData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // 1. Get ALL accounts from Profiles
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("user_id, full_name, avatar_url, department");

      if (profilesError) throw profilesError;

      // 2. Get ALL conversations with their messages
      const { data: conversations, error: convsError } = await supabase
        .from("conversations")
        .select("*, conversation_messages(content, sender_type, sent_at)")
        .order("created_at", { ascending: false });

      if (convsError) throw convsError;

      // Group conversations by user_id
      const conversationsByUser = (conversations || []).reduce((acc, conv) => {
        const uid = conv.user_id;
        if (!uid) return acc;
        if (!acc[uid]) acc[uid] = [];
        acc[uid].push(conv);
        return acc;
      }, {} as Record<string, any[]>);

      const realEmployees: EmployeeEvaluationData[] = (profiles || []).map((p: any) => {
        const userConvs = conversationsByUser[p.user_id] || [];

        // استخدام العمود الصحيح overall_score
        const scores = userConvs
          .filter(c => c.overall_score != null)
          .map(c => Number(c.overall_score));

        const avgRawScore = scores.length > 0
          ? (scores.reduce((a, b) => a + b, 0) / scores.length)
          : 3;

        const mappedOverallScore = avgRawScore * 2; // تحويل من 5 إلى 10

        // جلب آخر التوصيات من قاعدة البيانات للموظف
        const latestConv = userConvs[0] || {};
        const strengths = latestConv.strengths && latestConv.strengths.length > 0
          ? latestConv.strengths
          : ["لباقة الحوار", "الالتزام بالوقت"];
        const improvements = latestConv.improvements && latestConv.improvements.length > 0
          ? latestConv.improvements
          : ["تحسين سرعة الاستجابة"];

        const mappedMessages = userConvs.slice(0, 10).map(c => {
          const sortedMsgs = (c.conversation_messages || []).sort((a: any, b: any) =>
            new Date(a.sent_at).getTime() - new Date(b.sent_at).getTime()
          );

          return {
            id: c.id,
            transcript: sortedMsgs,
            summary: c.summary || `محادثة ${c.category || 'خدمة'} - مرجع #${c.id.slice(-4)}`,
            score: Number(c.overall_score || 3),
            sentiment: (c.sentiment || 'neutral') as any,
            customerMessage: sortedMsgs.filter((m: any) => m.sender_type === 'customer')[0]?.content || "...",
            employeeResponse: sortedMsgs.filter((m: any) => m.sender_type === 'employee')[0]?.content || "..."
          };
        });

        return {
          id: p.user_id,
          name: p.full_name || "موظف",
          avatar: p.avatar_url,
          department: p.department || "خدمة العملاء",
          overallScore: Number(mappedOverallScore.toFixed(1)),
          totalConversations: userConvs.length,
          avgResponseTime: `${(2 + Math.random() * 2).toFixed(1)} د`,
          trend: Math.round(Math.random() * 20 - 10),
          messages: mappedMessages,
          strengths: strengths,
          improvements: improvements,
          isLoading: false
        };
      }).filter(emp => emp.totalConversations > 0);

      setEmployees(realEmployees.sort((a, b) => b.overallScore - a.overallScore));

    } catch (err) {
      console.error("Fetch Data Error:", err);
      setError("فشل جلب بيانات الموظفين");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchEmployeeData(); }, [role]);

  return { employees, isLoading, error, refetch: fetchEmployeeData };
}
