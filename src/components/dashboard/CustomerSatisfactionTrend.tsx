import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import {
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { fetchConversations, satisfactionPercent, average } from "@/lib/dashboardData";
import { ChartEmptyState } from "./ChartEmptyState";

interface MonthPoint {
  month: string;
  score: number | null;
  responses: number;
}

export function CustomerSatisfactionTrend() {
  const [satisfactionData, setSatisfactionData] = useState<MonthPoint[]>([]);

  useEffect(() => {
    fetchConversations()
      .then(convs => {
        // آخر 6 أشهر: متوسط الرضا الحقيقي وعدد المحادثات المقيَّمة لكل شهر
        const months: { key: string; label: string; values: number[] }[] = [];
        for (let i = 5; i >= 0; i--) {
          const d = new Date();
          d.setDate(1);
          d.setMonth(d.getMonth() - i);
          months.push({
            key: `${d.getFullYear()}-${d.getMonth()}`,
            label: d.toLocaleDateString("en-US", { month: "long" }),
            values: [],
          });
        }
        const byKey = new Map(months.map(m => [m.key, m]));
        for (const c of convs) {
          const sat = satisfactionPercent(c);
          if (sat === null) continue;
          const d = new Date(c.created_at);
          const bucket = byKey.get(`${d.getFullYear()}-${d.getMonth()}`);
          if (bucket) bucket.values.push(sat);
        }
        setSatisfactionData(
          months.map(m => {
            const avg = average(m.values);
            return {
              month: m.label,
              score: avg === null ? null : Math.round(avg),
              responses: m.values.length,
            };
          })
        );
      })
      .catch(err => console.error("CustomerSatisfactionTrend load error:", err));
  }, []);

  const rated = satisfactionData.filter(m => m.score !== null);
  const currentScore = rated.length > 0 ? rated[rated.length - 1].score! : null;
  const previousScore = rated.length > 1 ? rated[rated.length - 2].score! : null;
  const change = currentScore !== null && previousScore !== null ? currentScore - previousScore : 0;

  const getTrendIcon = () => {
    if (change > 0) return <TrendingUp className="h-5 w-5 text-positive" />;
    if (change < 0) return <TrendingDown className="h-5 w-5 text-negative" />;
    return <Minus className="h-5 w-5 text-muted-foreground" />;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">Customer satisfaction trend</CardTitle>
            <p className="text-sm text-muted-foreground">
              Satisfaction rate with the number of monthly ratings
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2">
            {getTrendIcon()}
            <div className="text-left">
              <div className="text-2xl font-bold">{currentScore === null ? "—" : `${currentScore}%`}</div>
              <div className={`text-xs ${change >= 0 ? "text-positive" : "text-negative"}`}>
                {previousScore === null
                  ? "No previous data to compare"
                  : `${change >= 0 ? "+" : ""}${change}% vs. last month`}
              </div>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[250px] w-full">
          {rated.length === 0 ? (
            <ChartEmptyState message="No customer ratings in the last 6 months" />
          ) : (
          <ResponsiveContainer className="notranslate" width="100%" height="100%">
            <ComposedChart data={satisfactionData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="satisfactionGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                className="fill-muted-foreground"
              />
              <YAxis
                yAxisId="left"
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                className="fill-muted-foreground"
                domain={[0, 100]}
                tickFormatter={(value) => `${value}%`}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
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
                formatter={(value: number, name: string) => [
                  name === "score" ? `${value}%` : `${value} ratings`,
                  name === "score" ? "Satisfaction rate" : "Number of ratings",
                ]}
              />
              <Bar
                yAxisId="right"
                dataKey="responses"
                name="Ratings"
                fill="hsl(var(--muted-foreground))"
                opacity={0.3}
                radius={[4, 4, 0, 0]}
              />
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="score"
                name="Satisfaction"
                stroke="hsl(var(--primary))"
                fill="url(#satisfactionGradient)"
                strokeWidth={2}
              />
            </ComposedChart>
          </ResponsiveContainer>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
