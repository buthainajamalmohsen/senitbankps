import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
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

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

export function PerformanceStats({ userId }: PerformanceStatsProps) {
  const { t } = useTranslation();
  const [stats, setStats] = useState<PerformanceData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // مصدر الحقيقة الوحيد: نفس سكور employeePerformanceService (CSAT حقيقي، وقت استجابة
        // فعلي من timestamps الرسائل، نسبة حل حقيقية) — بدون أي Math.random
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error("No active session");

        // "all": بيانات المنصة تراكمية من فترة طويلة — راجع نفس التعليق بـEmployeePerformance.tsx
        const response = await fetch(`${API_BASE}/api/employees/${userId}/performance?period=all`, {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            'ngrok-skip-browser-warning': 'true',
          },
        });
        if (!response.ok) throw new Error(`API ${response.status}`);

        const { scorecard } = await response.json();

        setStats({
          totalConversations: scorecard.totalConversations || 0,
          avgSatisfaction: scorecard.breakdown?.csat ?? null,
          avgResponseTime: scorecard.avgResponseMinutes ?? null,
          resolvedPercentage: scorecard.breakdown?.resolutionRate ?? 0,
        });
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
          <CardTitle>{t("myProfile.stats.title")}</CardTitle>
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
        <CardTitle>{t("myProfile.stats.titleThisMonth")}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-lg bg-muted/50 p-4 text-center">
            <p className="text-3xl font-bold text-primary">
              {stats?.totalConversations || 0}
            </p>
            <p className="text-sm text-muted-foreground">{t("myProfile.stats.conversations")}</p>
          </div>
          <div className="rounded-lg bg-muted/50 p-4 text-center">
            <p className="text-3xl font-bold text-primary">
              {formatNumber(stats?.avgSatisfaction ?? null, "/5")}
            </p>
            <p className="text-sm text-muted-foreground">{t("myProfile.stats.satisfaction")}</p>
          </div>
          <div className="rounded-lg bg-muted/50 p-4 text-center">
            <p className="text-3xl font-bold text-primary">
              {formatNumber(stats?.avgResponseTime ?? null, " min")}
            </p>
            <p className="text-sm text-muted-foreground">{t("myProfile.stats.avgResponse")}</p>
          </div>
          <div className="rounded-lg bg-muted/50 p-4 text-center">
            <p className="text-3xl font-bold text-primary">
              {formatNumber(stats?.resolvedPercentage ?? null, "%")}
            </p>
            <p className="text-sm text-muted-foreground">{t("myProfile.stats.resolutionRate")}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
