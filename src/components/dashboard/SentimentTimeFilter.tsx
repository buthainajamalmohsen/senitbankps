import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { fetchConversations, sentimentOf, hourLabel, type ConvRow } from "@/lib/dashboardData";
import { ChartEmptyState } from "./ChartEmptyState";

type TimeRange = "day" | "week" | "month" | "sixMonths" | "year";

interface Point {
  label: string;
  positive: number;
  neutral: number;
  negative: number;
}

/** تجميع المحادثات الحقيقية في نقاط زمنية حسب الفترة المختارة */
function buildBuckets(range: TimeRange, convs: ConvRow[]): Point[] {
  const now = new Date();
  const points: { from: Date; to: Date; label: string }[] = [];

  const addPoint = (from: Date, to: Date, label: string) => points.push({ from, to, label });

  if (range === "day") {
    // اليوم الحالي بفترات 3 ساعات
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    for (let h = 0; h < 24; h += 3) {
      const from = new Date(start);
      from.setHours(h);
      const to = new Date(start);
      to.setHours(h + 3);
      addPoint(from, to, hourLabel(h));
    }
  } else if (range === "week") {
    for (let i = 6; i >= 0; i--) {
      const from = new Date(now);
      from.setHours(0, 0, 0, 0);
      from.setDate(from.getDate() - i);
      const to = new Date(from);
      to.setDate(to.getDate() + 1);
      addPoint(from, to, from.toLocaleDateString("en-US", { weekday: "long" }));
    }
  } else if (range === "month") {
    for (let i = 3; i >= 0; i--) {
      const to = new Date(now);
      to.setHours(23, 59, 59, 999);
      to.setDate(to.getDate() - i * 7);
      const from = new Date(to);
      from.setDate(from.getDate() - 7);
      addPoint(from, to, `Week ${4 - i}`);
    }
  } else if (range === "sixMonths") {
    for (let i = 5; i >= 0; i--) {
      const from = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const to = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      addPoint(from, to, from.toLocaleDateString("en-US", { month: "long" }));
    }
  } else {
    // سنة: آخر 4 أرباع
    for (let i = 3; i >= 0; i--) {
      const qStartMonth = Math.floor(now.getMonth() / 3) * 3 - i * 3;
      const from = new Date(now.getFullYear(), qStartMonth, 1);
      const to = new Date(now.getFullYear(), qStartMonth + 3, 1);
      addPoint(from, to, `Q${Math.floor(((qStartMonth % 12) + 12) % 12 / 3) + 1}`);
    }
  }

  return points.map(p => {
    const point: Point = { label: p.label, positive: 0, neutral: 0, negative: 0 };
    for (const c of convs) {
      const d = new Date(c.created_at);
      if (d >= p.from && d < p.to) point[sentimentOf(c)]++;
    }
    return point;
  });
}

const timeLabels: Record<TimeRange, string> = {
  day: "Today",
  week: "Week",
  month: "Month",
  sixMonths: "6 months",
  year: "Year",
};

export function SentimentTimeFilter() {
  const [timeRange, setTimeRange] = useState<TimeRange>("week");
  const [convs, setConvs] = useState<ConvRow[]>([]);

  useEffect(() => {
    fetchConversations()
      .then(setConvs)
      .catch(err => console.error("SentimentTimeFilter load error:", err));
  }, []);

  const data = buildBuckets(timeRange, convs);
  const hasData = data.some(d => d.positive + d.neutral + d.negative > 0);

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-lg">Sentiment distribution over time</CardTitle>
          <Tabs value={timeRange} onValueChange={(v) => setTimeRange(v as TimeRange)}>
            <TabsList className="h-8">
              {Object.entries(timeLabels).map(([key, label]) => (
                <TabsTrigger key={key} value={key} className="px-3 text-xs">
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[280px] w-full">
          {!hasData ? (
            <ChartEmptyState message="No conversations in this period" />
          ) : (
          <ResponsiveContainer className="notranslate" width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="positiveGradientTime" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(145, 65%, 42%)" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="hsl(145, 65%, 42%)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="neutralGradientTime" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(45, 85%, 55%)" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="hsl(45, 85%, 55%)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="negativeGradientTime" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(0, 75%, 55%)" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="hsl(0, 75%, 55%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="label"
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
                name="Positive"
                stroke="hsl(145, 65%, 42%)"
                fill="url(#positiveGradientTime)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="neutral"
                name="Neutral"
                stroke="hsl(45, 85%, 55%)"
                fill="url(#neutralGradientTime)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="negative"
                name="Negative"
                stroke="hsl(0, 75%, 55%)"
                fill="url(#negativeGradientTime)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
          )}
        </div>

        <div className="mt-4 flex items-center justify-center gap-6">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-positive" />
            <span className="text-sm">Positive</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-secondary" />
            <span className="text-sm">Neutral</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-negative" />
            <span className="text-sm">Negative</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
