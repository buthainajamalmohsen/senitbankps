import { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Trophy, Medal, Award, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "react-i18next";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Period = "week" | "month" | "quarter" | "all";

const getRankIcon = (index: number) => {
  switch (index) {
    case 0:
      return <Trophy className="h-5 w-5 text-secondary" />;
    case 1:
      return <Medal className="h-5 w-5 text-muted-foreground" />;
    case 2:
      return <Award className="h-5 w-5 text-[hsl(25,70%,50%)]" />;
    default:
      return (
        <span className="flex h-5 w-5 items-center justify-center text-sm font-bold text-muted-foreground">
          {index + 1}
        </span>
      );
  }
};

export function EmployeePerformance() {
  const { t } = useTranslation();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  // افتراضياً "كل الفترات": بيانات هاي المنصة تراكمية من فترة طويلة، وتضييق النافذة لآخر
  // شهر بيخلي أغلب الموظفين يبينوا "بيانات غير كافية" رغم إنه عندهم عشرات المحادثات فعلياً
  const [period, setPeriod] = useState<Period>("all");

  useEffect(() => {
    fetchPerformance(period);
  }, [period]);

  const fetchPerformance = async (p: Period) => {
    setLoading(true);
    try {
      // مصدر الحقيقة الوحيد: سكور موزون حتمي (CSAT + تقييم مشرف + تقييم AI + SLA + نسبة حل)
      // محسوب من محادثات الموظف الحقيقية على الباك اند — راجع employeePerformanceService.js
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setLoading(false); return; }

      const url = `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/employees/performance?period=${p}`;
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'ngrok-skip-browser-warning': 'true',
        },
      });
      if (!response.ok) throw new Error(`API ${response.status}`);

      const { employees } = await response.json();

      const mapped = (employees || []).map((e: any) => ({
        name: e.name || t('perf.unknownEmployee'),
        score: e.reliable ? e.score : null, // null = بيانات غير كافية، مش صفر مضلل
        messages: e.totalConversations || 0,
      }));

      setData(mapped);
    } catch (err) {
      console.error("Performance Load Error:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[300px] items-center justify-center rounded-lg border border-border bg-card">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card shadow-card">
      <div className="flex items-start justify-between gap-3 border-b border-border p-5">
        <div>
          <h3 className="text-lg font-bold text-right">{t("perf.title")}</h3>
          <p className="text-sm text-muted-foreground text-right">
            {t("perf.subtitle")}
          </p>
        </div>
        <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
          <SelectTrigger className="w-[140px] shrink-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="week">{t("perf.period.week")}</SelectItem>
            <SelectItem value="month">{t("perf.period.month")}</SelectItem>
            <SelectItem value="quarter">{t("perf.period.quarter")}</SelectItem>
            <SelectItem value="all">{t("perf.period.all")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="p-5">
        {/* recharts ما بيدعم RTL أصلاً — بدون dir="ltr" هون، الشجرة الأب RTL (dir على html)
            بتخلي نص تسميات YAxis ينرسم بنفس منطقة الأعمدة فتنغطي بالـBar. */}
        <div className="h-[250px] w-full" dir="ltr">
          <ResponsiveContainer className="notranslate" width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ left: 10, right: 20, top: 5, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} />
              <YAxis
                type="category"
                dataKey="name"
                width={130}
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  direction: "rtl",
                }}
                formatter={(value: number | null) => [value === null ? t("perf.insufficientData") : `${value}%`, t("perf.ratingLabel")]}
              />
              <Bar
                dataKey="score"
                radius={[0, 4, 4, 0]}
                barSize={20}
                fill="hsl(var(--primary))"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="border-t border-border p-5">
        <h4 className="mb-4 font-bold text-right">{t("perf.leaderboard")}</h4>
        <div className="space-y-3">
          {data.length === 0 && <p className="text-center text-muted-foreground">{t("perf.noEvals")}</p>}
          {data.map((employee, index) => (
            <div
              key={employee.name}
              className={cn(
                "flex items-center justify-between rounded-lg border p-3 transition-all",
                index === 0
                  ? "border-secondary/30 bg-secondary/5"
                  : "border-border bg-background hover:bg-accent"
              )}
            >
              <div className="flex items-center gap-3">
                {getRankIcon(index)}
                <div>
                  <p className="font-medium text-right">{employee.name}</p>
                  <p className="text-xs text-muted-foreground text-right">
                    {employee.messages ? t('perf.ratingsCount', { count: employee.messages }) : t('perf.aggregating')}
                  </p>
                </div>
              </div>
              <div className="text-left">
                <p className={cn("text-lg font-bold", employee.score === null ? "text-muted-foreground" : "text-positive")}>
                  {employee.score === null ? t("perf.insufficientData") : `${employee.score}%`}
                </p>
                <p className="text-xs text-muted-foreground">{t("perf.avgPerformance")}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
