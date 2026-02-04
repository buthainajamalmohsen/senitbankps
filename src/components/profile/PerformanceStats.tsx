import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";

interface PerformanceData {
  totalConversations: number;
  avgSatisfaction: number | null;
  avgResponseTime: number | null;
  resolvedPercentage: number;
}

interface PerformanceStatsProps {
  userId: string;
}

export function PerformanceStats({ userId }: PerformanceStatsProps) {
  const [stats, setStats] = useState<PerformanceData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Get current month's start date
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

        // Fetch conversations for this user this month
        const { data: conversations, error } = await supabase
          .from("conversations")
          .select("satisfaction_score, response_time_minutes, status")
          .eq("user_id", userId)
          .gte("created_at", monthStart);

        if (error) throw error;

        if (!conversations || conversations.length === 0) {
          setStats({
            totalConversations: 0,
            avgSatisfaction: null,
            avgResponseTime: null,
            resolvedPercentage: 0,
          });
        } else {
          const total = conversations.length;
          
          // Calculate average satisfaction
          const scoresWithValue = conversations.filter(c => c.satisfaction_score !== null);
          const avgSatisfaction = scoresWithValue.length > 0
            ? scoresWithValue.reduce((sum, c) => sum + (c.satisfaction_score || 0), 0) / scoresWithValue.length
            : null;

          // Calculate average response time
          const timesWithValue = conversations.filter(c => c.response_time_minutes !== null);
          const avgResponseTime = timesWithValue.length > 0
            ? timesWithValue.reduce((sum, c) => sum + (c.response_time_minutes || 0), 0) / timesWithValue.length
            : null;

          // Calculate resolved percentage
          const resolved = conversations.filter(c => c.status === "resolved").length;
          const resolvedPercentage = (resolved / total) * 100;

          setStats({
            totalConversations: total,
            avgSatisfaction,
            avgResponseTime,
            resolvedPercentage,
          });
        }
      } catch (error) {
        console.error("Error fetching performance stats:", error);
        setStats({
          totalConversations: 0,
          avgSatisfaction: null,
          avgResponseTime: null,
          resolvedPercentage: 0,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [userId]);

  if (loading) {
    return (
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle>ملخص الأداء</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  const formatNumber = (value: number | null, suffix?: string) => {
    if (value === null) return "-";
    return `${value.toFixed(1)}${suffix || ""}`;
  };

  return (
    <Card className="md:col-span-2">
      <CardHeader>
        <CardTitle>ملخص الأداء - هذا الشهر</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-lg bg-muted/50 p-4 text-center">
            <p className="text-3xl font-bold text-primary">
              {stats?.totalConversations || 0}
            </p>
            <p className="text-sm text-muted-foreground">محادثة هذا الشهر</p>
          </div>
          <div className="rounded-lg bg-muted/50 p-4 text-center">
            <p className="text-3xl font-bold text-primary">
              {formatNumber(stats?.avgSatisfaction ?? null, "/5")}
            </p>
            <p className="text-sm text-muted-foreground">معدل الرضا</p>
          </div>
          <div className="rounded-lg bg-muted/50 p-4 text-center">
            <p className="text-3xl font-bold text-primary">
              {formatNumber(stats?.avgResponseTime ?? null, " د")}
            </p>
            <p className="text-sm text-muted-foreground">متوسط وقت الاستجابة</p>
          </div>
          <div className="rounded-lg bg-muted/50 p-4 text-center">
            <p className="text-3xl font-bold text-primary">
              {formatNumber(stats?.resolvedPercentage ?? null, "%")}
            </p>
            <p className="text-sm text-muted-foreground">نسبة الحل</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
