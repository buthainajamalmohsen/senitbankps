import { useState } from "react";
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

type TimeRange = "day" | "week" | "month" | "sixMonths" | "year";

const generateData = (range: TimeRange) => {
  const dataMap = {
    day: [
      { label: "6 ص", positive: 45, neutral: 35, negative: 20 },
      { label: "9 ص", positive: 52, neutral: 30, negative: 18 },
      { label: "12 م", positive: 68, neutral: 22, negative: 10 },
      { label: "3 م", positive: 55, neutral: 28, negative: 17 },
      { label: "6 م", positive: 72, neutral: 20, negative: 8 },
      { label: "9 م", positive: 60, neutral: 25, negative: 15 },
    ],
    week: [
      { label: "السبت", positive: 65, neutral: 25, negative: 10 },
      { label: "الأحد", positive: 72, neutral: 20, negative: 8 },
      { label: "الإثنين", positive: 58, neutral: 28, negative: 14 },
      { label: "الثلاثاء", positive: 68, neutral: 22, negative: 10 },
      { label: "الأربعاء", positive: 75, neutral: 18, negative: 7 },
      { label: "الخميس", positive: 70, neutral: 21, negative: 9 },
      { label: "الجمعة", positive: 78, neutral: 16, negative: 6 },
    ],
    month: [
      { label: "الأسبوع 1", positive: 62, neutral: 26, negative: 12 },
      { label: "الأسبوع 2", positive: 68, neutral: 22, negative: 10 },
      { label: "الأسبوع 3", positive: 71, neutral: 20, negative: 9 },
      { label: "الأسبوع 4", positive: 75, neutral: 18, negative: 7 },
    ],
    sixMonths: [
      { label: "يناير", positive: 58, neutral: 28, negative: 14 },
      { label: "فبراير", positive: 62, neutral: 25, negative: 13 },
      { label: "مارس", positive: 67, neutral: 23, negative: 10 },
      { label: "أبريل", positive: 70, neutral: 21, negative: 9 },
      { label: "مايو", positive: 73, neutral: 19, negative: 8 },
      { label: "يونيو", positive: 76, neutral: 17, negative: 7 },
    ],
    year: [
      { label: "ق1", positive: 60, neutral: 27, negative: 13 },
      { label: "ق2", positive: 66, neutral: 24, negative: 10 },
      { label: "ق3", positive: 72, neutral: 20, negative: 8 },
      { label: "ق4", positive: 78, neutral: 16, negative: 6 },
    ],
  };
  return dataMap[range];
};

const timeLabels: Record<TimeRange, string> = {
  day: "اليوم",
  week: "أسبوع",
  month: "شهر",
  sixMonths: "6 أشهر",
  year: "سنة",
};

export function SentimentTimeFilter() {
  const [timeRange, setTimeRange] = useState<TimeRange>("week");
  const data = generateData(timeRange);

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-lg">توزيع المشاعر عبر الزمن</CardTitle>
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
          <ResponsiveContainer className="notranslate" dir="ltr" width="100%" height="100%">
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
                name="إيجابي"
                stroke="hsl(145, 65%, 42%)"
                fill="url(#positiveGradientTime)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="neutral"
                name="محايد"
                stroke="hsl(45, 85%, 55%)"
                fill="url(#neutralGradientTime)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="negative"
                name="سلبي"
                stroke="hsl(0, 75%, 55%)"
                fill="url(#negativeGradientTime)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 flex items-center justify-center gap-6">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-positive" />
            <span className="text-sm">إيجابي</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-secondary" />
            <span className="text-sm">محايد</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-negative" />
            <span className="text-sm">سلبي</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
