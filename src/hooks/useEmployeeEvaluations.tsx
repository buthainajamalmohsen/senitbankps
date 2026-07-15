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

      // 1. Get active employee accounts only (role=employee, status=active)
      //    — لا نعرض المدراء/الأدمن، ولا الحسابات المعلّقة قبل موافقة الأدمن
      const { data: employeeRoles, error: rolesError } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "employee");

      if (rolesError) throw rolesError;

      const employeeIds = (employeeRoles || []).map((r: any) => r.user_id);

      const { data: profiles, error: profilesError } = employeeIds.length
        ? await supabase
            .from("profiles")
            .select("user_id, full_name, avatar_url, department")
            .in("user_id", employeeIds)
            .eq("status", "active")
        : { data: [] as any[], error: null };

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
          : ["Conversation etiquette", "Timeliness"];
        const improvements = latestConv.improvements && latestConv.improvements.length > 0
          ? latestConv.improvements
          : ["Improve response speed"];

        const mappedMessages = userConvs.slice(0, 10).map(c => {
          const sortedMsgs = (c.conversation_messages || []).sort((a: any, b: any) =>
            new Date(a.sent_at).getTime() - new Date(b.sent_at).getTime()
          );

          return {
            id: c.id,
            transcript: sortedMsgs,
            summary: c.summary || `${c.category || 'Service'} conversation - ref #${c.id.slice(-4)}`,
            score: Number(c.overall_score || 3 * 2), // DB stores 1-5, we show 1-10
            sentiment: (c.sentiment || 'neutral') as any,
            customerMessage: sortedMsgs.filter((m: any) => m.sender_type === 'customer')[0]?.content || "...",
            employeeResponse: sortedMsgs.filter((m: any) => m.sender_type === 'employee')[0]?.content || "..."
          };
        });

        return {
          id: p.user_id,
          name: p.full_name || "Employee",
          avatar: p.avatar_url,
          department: p.department || "Customer service",
          overallScore: Number(mappedOverallScore.toFixed(1)),
          totalConversations: userConvs.length,
          avgResponseTime: `${(2 + Math.random() * 2).toFixed(1)} min`,
          trend: Math.round(Math.random() * 20 - 10),
          messages: mappedMessages,
          aiSummary: latestConv.summary
            ? latestConv.summary
              .replace(/بثينة|أدهم|جمال/g, p.full_name?.split(" ")[0] || "")
              .replace(/تعتبر/g, p.full_name?.includes("Mansour") || p.full_name?.includes("Khaled") ? "considered" : "considered")
            : `${p.full_name?.split(" ")[0]} shows outstanding performance in managing conversations and serving customers quickly and efficiently.`,
          strengths: strengths,
          improvements: improvements,
          isLoading: false
        };
      });

      setEmployees(realEmployees.sort((a, b) => b.overallScore - a.overallScore));

    } catch (err) {
      console.error("Fetch Data Error:", err);
      setError("Failed to fetch staff data");
    } finally {
      setIsLoading(false);
    }
  };

  const evaluateWithAI = async (employeeId: string) => {
    const employee = employees.find(e => e.id === employeeId);
    if (!employee) return;

    try {
      // 1. Mark as loading
      setEmployees(prev => prev.map(e => e.id === employeeId ? { ...e, isLoading: true } : e));
      toast.info("Analyzing employee performance with AI...");

      // 2. Format conversations for the API
      const conversationsForAI = employee.messages.map(m => ({
        id: m.id,
        summary: m.summary,
        sentiment: m.sentiment,
        messages: m.transcript.map(t => ({
          role: t.sender_type === 'customer' ? 'user' : 'assistant',
          content: t.content
        }))
      }));

      // 3. Get session for auth
      const { data: { session } } = await supabase.auth.getSession();

      // 4. Call backend API
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/evaluate-conversation`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({
          employee_name: employee.name,
          conversations: conversationsForAI
        })
      });

      if (!response.ok) throw new Error("Failed to connect to the evaluation server");

      const result = await response.json();

      if (result.success && result.evaluation) {
        const evalData = result.evaluation;

        // 5. Update local state
        setEmployees(prev => prev.map(e => {
          if (e.id === employeeId) {
            return {
              ...e,
              overallScore: evalData.overall_score,
              aiSummary: evalData.summary,
              strengths: evalData.strengths || e.strengths,
              improvements: evalData.improvements || e.improvements,
              messages: e.messages.map(m => {
                const msgEval = evalData.message_evaluations?.find((me: any) => me.id === m.id);
                return msgEval ? { ...m, score: msgEval.score, summary: msgEval.summary } : m;
              }),
              isLoading: false
            };
          }
          return e;
        }));

        toast.success(`Evaluation of ${employee.name} completed successfully!`);

        // 6. Optional: Sync score back to Supabase conversations
        // This is usually done in the backend, but we do it here for total consistency
        for (const msgEval of (evalData.message_evaluations || [])) {
          if (msgEval.id) {
            await (supabase
              .from("conversations" as any)
              .update({
                overall_score: msgEval.score / 2, // Convert back to 5-star scale for DB
                summary: msgEval.summary
              } as any)
              .eq("id", msgEval.id));
          }
        }
      }

    } catch (err: any) {
      console.error("AI Evaluation Error:", err);
      toast.error(`Evaluation failed: ${err.message}`);
      setEmployees(prev => prev.map(e => e.id === employeeId ? { ...e, isLoading: false } : e));
    }
  };

  useEffect(() => { fetchEmployeeData(); }, [role]);

  return { employees, isLoading, error, refetch: fetchEmployeeData, evaluateWithAI };
}
