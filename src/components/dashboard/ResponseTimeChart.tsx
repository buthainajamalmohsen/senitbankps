import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { fetchRecentMessages, computeResponseGaps, average, hourLabel } from "@/lib/dashboardData";
import { ChartEmptyState } from "./ChartEmptyState";
import { useTranslation } from "react-i18next";

export function ResponseTimeChart() {
  const { t } = useTranslation();
  const [responseTimeData, setResponseTimeData] = useState<{ hour: string; avgTime: number; target: number }[]>([]);

  useEffect(() => {
    fetchRecentMessages()
      .then(messages => {
        // متوسط وقت أول استجابة حسب ساعة وصول رسالة العميل (آخر 30 يوماً)
        const gaps = computeResponseGaps(messages);
        const byHour = new Map<number, number[]>();
        for (const g of gaps) {
          const h = g.customerAt.getHours();
          const list = byHour.get(h);
          if (list) list.push(g.minutes);
          else byHour.set(h, [g.minutes]);
        }
        const rows: { hour: string; avgTime: number; target: number }[] = [];
        for (let h = 6; h <= 21; h++) {
          const avg = average(byHour.get(h) || []);
          if (avg === null) continue;
          rows.push({ hour: hourLabel(h), avgTime: Number(avg.toFixed(1)), target: 3 });
        }
        setResponseTimeData(rows);
      })
      .catch(err => console.error("ResponseTimeChart load error:", err));
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{t("charts.responseTimeTitle")}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {t("charts.responseTimeSubtitle")}
        </p>
      </CardHeader>
      <CardContent>
        <div className="h-[250px] w-full">
          {responseTimeData.length === 0 ? (
            <ChartEmptyState message={t("charts.emptyResponseTime")} />
          ) : (
          <ResponsiveContainer className="notranslate" width="100%" height="100%">
            <LineChart data={responseTimeData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="hour"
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
                domain={[0, "auto"]}
                tickFormatter={(value) => t("charts.minUnit", { value })}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  direction: "rtl",
                }}
                formatter={(value: number, name: string) => [
                  t("charts.minutesTooltip", { value }),
                  name === "avgTime" ? t("charts.actualLabel") : t("charts.targetLabel"),
                ]}
              />
              <Line
                type="monotone"
                dataKey="avgTime"
                name="Actual"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={{ fill: "hsl(var(--primary))", strokeWidth: 2 }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="target"
                name="Target"
                stroke="hsl(145, 65%, 42%)"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
          )}
        </div>
        <div className="mt-4 flex items-center justify-center gap-6">
          <div className="flex items-center gap-2">
            <span className="h-0.5 w-6 bg-primary" />
            <span className="text-sm">{t("charts.actualResponseTimeLabel")}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-0.5 w-6 border-t-2 border-dashed border-positive" />
            <span className="text-sm">{t("charts.targetLabel")}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
