import { useState, useEffect } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { fetchConversations, sentimentOf } from "@/lib/dashboardData";
import { ChartEmptyState } from "./ChartEmptyState";
import { useTranslation } from "react-i18next";

// Color map for when real data arrives without a color property
const SENTIMENT_COLORS: Record<string, string> = {
  "Positive": "hsl(145, 65%, 42%)",
  "positive": "hsl(145, 65%, 42%)",
  "Neutral": "hsl(45, 85%, 55%)",
  "neutral": "hsl(45, 85%, 55%)",
  "Negative": "hsl(0, 75%, 55%)",
  "negative": "hsl(0, 75%, 55%)",
};

const FALLBACK_COLORS = [
  "hsl(145, 65%, 42%)",
  "hsl(45, 85%, 55%)",
  "hsl(0, 75%, 55%)",
  "hsl(210, 70%, 55%)",
  "hsl(280, 60%, 55%)",
];

function getColor(entry: any, index: number): string {
  if (entry.color) return entry.color;
  const name = (entry.name || "").toLowerCase();
  if (SENTIMENT_COLORS[entry.name]) return SENTIMENT_COLORS[entry.name];
  if (SENTIMENT_COLORS[name]) return SENTIMENT_COLORS[name];
  return FALLBACK_COLORS[index % FALLBACK_COLORS.length];
}

interface SentimentPieChartProps {
  data?: any[];
}

export function SentimentPieChart({ data }: SentimentPieChartProps) {
  const { t } = useTranslation();
  // عند عدم تمرير بيانات من الأب، يجلب المكوّن التوزيع الحقيقي بنفسه
  const [fetched, setFetched] = useState<any[]>([]);

  useEffect(() => {
    if (data) return;
    fetchConversations()
      .then(convs => {
        const counts = { positive: 0, neutral: 0, negative: 0 };
        for (const c of convs) counts[sentimentOf(c)]++;
        setFetched([
          { name: "Positive", nameKey: "charts.positive", value: counts.positive, color: "hsl(145, 65%, 42%)" },
          { name: "Neutral", nameKey: "charts.neutral", value: counts.neutral, color: "hsl(45, 85%, 55%)" },
          { name: "Negative", nameKey: "charts.negative", value: counts.negative, color: "hsl(0, 75%, 55%)" },
        ]);
      })
      .catch(err => console.error("SentimentPieChart load error:", err));
  }, [data]);

  const displayData = data ?? fetched;
  const currentTotal = displayData.reduce((sum, entry) => sum + (entry.value || 0), 0);
  // اسم معروض حسب اللغة (مع الحفاظ على المفتاح الداخلي للألوان)
  const labelOf = (item: any) => (item.nameKey ? t(item.nameKey) : item.name);

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <div className="px-5 py-4 border-b border-border bg-gradient-to-l from-secondary/10 to-transparent text-right">
        <h3 className="text-lg font-bold">{t("charts.sentimentDistribution")}</h3>
        <p className="text-sm text-muted-foreground">{t("charts.perCategory")}</p>
      </div>

      <div className="p-5">
      <div className="h-[200px] w-full">
        {currentTotal === 0 ? (
          <ChartEmptyState message={t("charts.emptyCategorized")} />
        ) : (
        <ResponsiveContainer className="notranslate" width="100%" height="100%">
          <PieChart>
            <Pie
              data={displayData}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={80}
              paddingAngle={4}
              dataKey="value"
            >
              {displayData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getColor(entry, index)} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                direction: "rtl",
              }}
              formatter={(value: number) => {
                const perc = currentTotal > 0 ? Math.round((value / currentTotal) * 100) : 0;
                return [t("charts.conversationsTooltip", { value, perc }), ""];
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        )}
      </div>

      <div className="mt-4 space-y-2">
        {displayData.map((item, index) => (
          <div key={item.name} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: getColor(item, index) }}
              />
              <span className="text-sm font-medium">{labelOf(item)}</span>
            </div>
            <span className="text-sm font-bold">
              {currentTotal > 0 ? Math.round(((item.value || 0) / currentTotal) * 100) : 0}%
            </span>
          </div>
        ))}
      </div>
      </div>
    </div>
  );
}
