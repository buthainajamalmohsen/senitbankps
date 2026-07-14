import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { fetchConversations } from "@/lib/dashboardData";
import { ChartEmptyState } from "./ChartEmptyState";
import { useTranslation } from "react-i18next";

const PALETTE = [
  "hsl(0, 75%, 55%)",
  "hsl(25, 85%, 55%)",
  "hsl(45, 85%, 55%)",
  "hsl(200, 65%, 50%)",
  "hsl(280, 65%, 55%)",
  "hsl(145, 65%, 42%)",
  "hsl(180, 55%, 45%)",
];

export function CommonProblemsChart() {
  const { t } = useTranslation();
  const [problemsData, setProblemsData] = useState<{ name: string; count: number; color: string }[]>([]);

  useEffect(() => {
    fetchConversations()
      .then(convs => {
        // تصنيفات الشهر الحالي فقط
        const monthStart = new Date();
        monthStart.setDate(1);
        monthStart.setHours(0, 0, 0, 0);

        const counts: Record<string, number> = {};
        for (const c of convs) {
          if (!c.category) continue;
          if (new Date(c.created_at) < monthStart) continue;
          counts[c.category] = (counts[c.category] || 0) + 1;
        }

        setProblemsData(
          Object.entries(counts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 7)
            .map(([name, count], i) => ({ name, count, color: PALETTE[i % PALETTE.length] }))
        );
      })
      .catch(err => console.error("CommonProblemsChart load error:", err));
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{t("charts.problemsTitle")}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {t("charts.problemsSubtitle")}
        </p>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          {problemsData.length === 0 ? (
            <ChartEmptyState message={t("charts.emptyProblems")} />
          ) : (
          <ResponsiveContainer className="notranslate" width="100%" height="100%">
            <BarChart
              data={problemsData}
              layout="vertical"
              margin={{ top: 5, right: 30, left: 80, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} />
              <XAxis
                type="number"
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                className="fill-muted-foreground"
              />
              <YAxis
                dataKey="name"
                type="category"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                className="fill-muted-foreground"
                width={75}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  direction: "rtl",
                }}
                formatter={(value: number) => [t("charts.casesCount", { value }), t("charts.countLabel")]}
              />
              <Bar
                dataKey="count"
                radius={[0, 4, 4, 0]}
                onClick={(data) => {
                  sessionStorage.setItem('pendingFilterType', 'category');
                  sessionStorage.setItem('pendingFilterValue', data.name);
                  window.dispatchEvent(new CustomEvent('navigate', { detail: { tab: 'conversations' } }));
                }}
                className="cursor-pointer"
              >
                {problemsData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
