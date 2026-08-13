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
import { Trophy, Medal, Award, Loader2, TrendingUp, TrendingDown, MessageSquare, Smile, Clock, CheckCircle2, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmployeeDetailDrawer } from "./EmployeeDetailDrawer";

type Period = "week" | "month" | "quarter" | "all";

interface Breakdown {
  csat: number | null;
  agentRating: number | null;
  aiRating: number | null;
  slaCompliance: number | null;
  resolutionRate: number | null;
}

interface EmployeeRow {
  id: string;
  name: string;
  score: number | null;
  messages: number;
  trend: number | null;
  breakdown: Breakdown | null;
}

interface TeamSummary {
  totalConversations: number;
  employeeCount: number;
  csat: number | null;
  avgResponseMinutes: number | null;
  resolutionRate: number | null;
}

const BREAKDOWN_KEYS: (keyof Breakdown)[] = ["csat", "agentRating", "aiRating", "slaCompliance", "resolutionRate"];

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

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

function formatMinutes(m: number | null) {
  if (m === null) return null;
  return m < 1 ? "<1" : m.toFixed(1);
}

export function EmployeePerformance() {
  const { t } = useTranslation();
  const [data, setData] = useState<EmployeeRow[]>([]);
  const [summary, setSummary] = useState<TeamSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<{ id: string; name: string } | null>(null);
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

      const headers = {
        'Authorization': `Bearer ${session.access_token}`,
        'ngrok-skip-browser-warning': 'true',
      };

      const [listRes, summaryRes] = await Promise.all([
        fetch(`${API_BASE}/api/employees/performance?period=${p}`, { headers }),
        fetch(`${API_BASE}/api/employees/performance/summary?period=${p}`, { headers }),
      ]);
      if (!listRes.ok) throw new Error(`API ${listRes.status}`);

      const { employees } = await listRes.json();
      const mapped: EmployeeRow[] = (employees || []).map((e: any) => ({
        id: e.employeeId,
        name: e.name || t('perf.unknownEmployee'),
        score: e.reliable ? e.score : null, // null = بيانات غير كافية، مش صفر مضلل
        messages: e.totalConversations || 0,
        trend: e.reliable ? e.trend : null,
        breakdown: e.reliable ? e.breakdown : null,
      }));
      setData(mapped);

      if (summaryRes.ok) {
        const { summary: s } = await summaryRes.json();
        setSummary(s);
      }
    } catch (err) {
      console.error("Performance Load Error:", err);
    } finally {
      setLoading(false);
    }
  };

  // تنزيل جدول اللوحة الحالية CSV — نفس أسلوب handleExportCSV بـManagerPeriodicReports.tsx
  const handleExportCsv = () => {
    if (data.length === 0) return;

    let csv = "﻿"; // BOM لدعم العربي بإكسل
    csv += "Employee,Score(%),Conversations,Trend(%),CSAT(/5),SupervisorRating(/5),AIRating(/5),SLACompliance(%),ResolutionRate(%)\n";

    const cell = (v: number | null, digits = 1) => (v === null || v === undefined ? "" : v.toFixed(digits));
    data.forEach((e) => {
      csv += [
        `"${e.name.replace(/"/g, '""')}"`,
        cell(e.score, 0),
        e.messages,
        cell(e.trend, 0),
        cell(e.breakdown?.csat ?? null),
        cell(e.breakdown?.agentRating ?? null),
        cell(e.breakdown?.aiRating ?? null),
        cell(e.breakdown?.slaCompliance ?? null, 0),
        cell(e.breakdown?.resolutionRate ?? null, 0),
      ].join(",") + "\n";
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `SentiBank_EmployeePerformance_${period}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCsv} disabled={data.length === 0} className="gap-2">
            <Download className="h-4 w-4" />
            {t("perf.downloadCsv")}
          </Button>
          <Select value={period} onValueChange={(v) => setPeriod(v as Period)}>
            <SelectTrigger className="w-[140px]">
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
      </div>

      {/* حقائق مجمّعة لكامل الفريق — أرقام حقيقية مجمّعة من كل محادثات الموظفين الفعّالين
          بالفترة المحددة (مش متوسط لمتوسطات الموظفين)، راجع computeTeamSummary */}
      {summary && (
        <div className="grid grid-cols-2 gap-3 border-b border-border p-5 sm:grid-cols-4">
          <div className="rounded-lg border border-border bg-background p-3 text-center">
            <MessageSquare className="mx-auto mb-1 h-4 w-4 text-primary" />
            <p className="text-lg font-bold">{summary.totalConversations}</p>
            <p className="text-[11px] text-muted-foreground">{t("perf.facts.totalConversations")}</p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3 text-center">
            <Smile className="mx-auto mb-1 h-4 w-4 text-primary" />
            <p className="text-lg font-bold">{summary.csat !== null ? `${summary.csat.toFixed(1)}/5` : t("perf.facts.noData")}</p>
            <p className="text-[11px] text-muted-foreground">{t("perf.facts.avgCsat")}</p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3 text-center">
            <Clock className="mx-auto mb-1 h-4 w-4 text-primary" />
            <p className="text-lg font-bold">
              {summary.avgResponseMinutes !== null ? `${formatMinutes(summary.avgResponseMinutes)} min` : t("perf.facts.noData")}
            </p>
            <p className="text-[11px] text-muted-foreground">{t("perf.facts.avgResponseTime")}</p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3 text-center">
            <CheckCircle2 className="mx-auto mb-1 h-4 w-4 text-primary" />
            <p className="text-lg font-bold">{summary.resolutionRate !== null ? `${Math.round(summary.resolutionRate)}%` : t("perf.facts.noData")}</p>
            <p className="text-[11px] text-muted-foreground">{t("perf.facts.resolutionRate")}</p>
          </div>
        </div>
      )}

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
                cursor="pointer"
                onClick={(bar: any) => setSelected({ id: bar.id, name: bar.name })}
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
              role="button"
              tabIndex={0}
              onClick={() => setSelected({ id: employee.id, name: employee.name })}
              onKeyDown={(e) => e.key === "Enter" && setSelected({ id: employee.id, name: employee.name })}
              className={cn(
                "space-y-2 rounded-lg border p-3 transition-all cursor-pointer",
                index === 0
                  ? "border-secondary/30 bg-secondary/5"
                  : "border-border bg-background hover:bg-accent"
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {getRankIcon(index)}
                  <div>
                    <p className="font-medium text-right">{employee.name}</p>
                    <p className="text-xs text-muted-foreground text-right">
                      {employee.messages ? t('perf.ratingsCount', { count: employee.messages }) : t('perf.aggregating')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {employee.trend !== null && (
                    <span
                      className={cn(
                        "flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold",
                        employee.trend >= 0 ? "bg-positive/10 text-positive" : "bg-negative/10 text-negative"
                      )}
                    >
                      {employee.trend >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                      {employee.trend >= 0 ? "+" : ""}{employee.trend}%
                    </span>
                  )}
                  <div className="text-left">
                    <p className={cn("text-lg font-bold", employee.score === null ? "text-muted-foreground" : "text-positive")}>
                      {employee.score === null ? t("perf.insufficientData") : `${employee.score}%`}
                    </p>
                    <p className="text-xs text-muted-foreground">{t("perf.avgPerformance")}</p>
                  </div>
                </div>
              </div>

              {employee.breakdown && (
                <div className="flex flex-wrap gap-1.5">
                  {BREAKDOWN_KEYS.map((key) => {
                    const value = employee.breakdown![key];
                    if (value === null || value === undefined) return null;
                    const display = key === "csat" || key === "agentRating" || key === "aiRating"
                      ? `${value.toFixed(1)}/5`
                      : `${Math.round(value)}%`;
                    return (
                      <span key={key} className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                        {t(`eval.reviews.breakdown.${key}`)}: {display}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <EmployeeDetailDrawer
        employeeId={selected?.id ?? null}
        employeeName={selected?.name ?? ""}
        open={!!selected}
        onOpenChange={(o) => !o && setSelected(null)}
      />
    </div>
  );
}
