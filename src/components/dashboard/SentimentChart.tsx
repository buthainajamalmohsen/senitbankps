import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const data = [
  { day: "السبت", positive: 65, neutral: 25, negative: 10 },
  { day: "الأحد", positive: 72, neutral: 20, negative: 8 },
  { day: "الإثنين", positive: 58, neutral: 28, negative: 14 },
  { day: "الثلاثاء", positive: 68, neutral: 22, negative: 10 },
  { day: "الأربعاء", positive: 75, neutral: 18, negative: 7 },
  { day: "الخميس", positive: 70, neutral: 21, negative: 9 },
  { day: "الجمعة", positive: 78, neutral: 16, negative: 6 },
];

export function SentimentChart() {
  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      <div className="px-5 py-4 border-b border-border bg-gradient-to-l from-primary/8 to-transparent">
        <h3 className="text-lg font-bold">اتجاهات المشاعر الأسبوعية</h3>
        <p className="text-sm text-muted-foreground">
          تحليل توزيع المشاعر خلال الأيام السبعة الماضية
        </p>
      </div>
      <div className="p-5">

      <div className="h-[280px] w-full">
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
              name="إيجابي"
              stroke="hsl(145, 65%, 42%)"
              fill="url(#positiveGradient)"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="neutral"
              name="محايد"
              stroke="hsl(45, 85%, 55%)"
              fill="url(#neutralGradient)"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="negative"
              name="سلبي"
              stroke="hsl(0, 75%, 55%)"
              fill="url(#negativeGradient)"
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
      </div>
    </div>
  );
}
