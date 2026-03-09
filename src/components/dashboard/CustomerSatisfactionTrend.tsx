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

const satisfactionData = [
  { month: "يناير", score: 78, responses: 320 },
  { month: "فبراير", score: 80, responses: 345 },
  { month: "مارس", score: 82, responses: 380 },
  { month: "أبريل", score: 79, responses: 355 },
  { month: "مايو", score: 85, responses: 410 },
  { month: "يونيو", score: 87, responses: 445 },
];

const currentScore = 87;
const previousScore = 85;
const change = currentScore - previousScore;

export function CustomerSatisfactionTrend() {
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
            <CardTitle className="text-lg">اتجاه رضا العملاء</CardTitle>
            <p className="text-sm text-muted-foreground">
              معدل الرضا مع عدد التقييمات الشهرية
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2">
            {getTrendIcon()}
            <div className="text-left">
              <div className="text-2xl font-bold">{currentScore}%</div>
              <div className={`text-xs ${change >= 0 ? "text-positive" : "text-negative"}`}>
                {change >= 0 ? "+" : ""}{change}% عن الشهر السابق
              </div>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[250px] w-full">
          <ResponsiveContainer className="notranslate" dir="ltr" width="100%" height="100%">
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
                domain={[70, 100]}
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
                  name === "score" ? `${value}%` : `${value} تقييم`,
                  name === "score" ? "معدل الرضا" : "عدد التقييمات",
                ]}
              />
              <Bar
                yAxisId="right"
                dataKey="responses"
                name="التقييمات"
                fill="hsl(var(--muted-foreground))"
                opacity={0.3}
                radius={[4, 4, 0, 0]}
              />
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="score"
                name="الرضا"
                stroke="hsl(var(--primary))"
                fill="url(#satisfactionGradient)"
                strokeWidth={2}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
