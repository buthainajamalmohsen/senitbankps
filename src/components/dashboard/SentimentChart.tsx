import { useState, useEffect } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { fetchConversations, sentimentOf } from "@/lib/dashboardData";
import { ChartEmptyState } from "./ChartEmptyState";
import { useTranslation } from "react-i18next";

/** توزيع مشاعر المحادثات الحقيقية على أيام الأسبوع الأخيرة */
function buildWeekData(convs: Awaited<ReturnType<typeof fetchConversations>>, locale: string) {
  const days: { key: string; day: string; positive: number; neutral: number; negative: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    days.push({
      key: d.toDateString(),
      day: d.toLocaleDateString(locale, { weekday: "long" }),
      positive: 0,
      neutral: 0,
      negative: 0,
    });
  }
  const byKey = new Map(days.map(d => [d.key, d]));
  for (const c of convs) {
    const bucket = byKey.get(new Date(c.created_at).toDateString());
    if (bucket) bucket[sentimentOf(c)]++;
  }
  return days;
}

export function SentimentChart() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === "ar" ? "ar" : "en-US";
  const [data, setData] = useState<ReturnType<typeof buildWeekData>>([]);

  useEffect(() => {
    fetchConversations()
      .then(convs => setData(buildWeekData(convs, locale)))
      .catch(err => console.error("SentimentChart load error:", err));
  }, [locale]);

  const hasData = data.some(d => d.positive + d.neutral + d.negative > 0);

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <div className="px-5 py-4 border-b border-border bg-gradient-to-l from-primary/8 to-transparent">
        <h3 className="text-lg font-bold">{t("charts.weeklyTrends")}</h3>
        <p className="text-sm text-muted-foreground">
          {t("charts.weeklySubtitle")}
        </p>
      </div>
      <div className="p-5">

      <div className="h-[280px] w-full">
        {!hasData ? (
          <ChartEmptyState message={t("charts.emptyWeek")} />
        ) : (
        <ResponsiveContainer className="notranslate" width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="positiveGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(145, 65%, 42%)" stopOpacity={0.4} />
                <stop offset="95%" stopColor="hsl(145, 65%, 42%)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="neutralGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(45, 85%, 55%)" stopOpacity={0.4} />
                <stop offset="95%" stopColor="hsl(45, 85%, 55%)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="negativeGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(0, 75%, 55%)" stopOpacity={0.4} />
                <stop offset="95%" stopColor="hsl(0, 75%, 55%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
            <XAxis
              dataKey="day"
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              className="fill-muted-foreground"
            />
            <YAxis
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              className="fill-muted-foreground"
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                direction: "rtl",
              }}
              labelStyle={{ color: "hsl(var(--foreground))", fontWeight: 600 }}
            />
            <Area
              type="monotone"
              dataKey="positive"
              name={t("charts.positive")}
              stroke="hsl(145, 65%, 42%)"
              fill="url(#positiveGradient)"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="neutral"
              name={t("charts.neutral")}
              stroke="hsl(45, 85%, 55%)"
              fill="url(#neutralGradient)"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="negative"
              name={t("charts.negative")}
              stroke="hsl(0, 75%, 55%)"
              fill="url(#negativeGradient)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
        )}
      </div>

      <div className="mt-4 flex items-center justify-center gap-6">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-positive" />
          <span className="text-sm">{t("charts.positive")}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-secondary" />
          <span className="text-sm">{t("charts.neutral")}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-negative" />
          <span className="text-sm">{t("charts.negative")}</span>
        </div>
      </div>
      </div>
    </div>
  );
}
