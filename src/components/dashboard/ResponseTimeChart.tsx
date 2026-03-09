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

const responseTimeData = [
  { hour: "8 ص", avgTime: 2.1, target: 3 },
  { hour: "9 ص", avgTime: 2.8, target: 3 },
  { hour: "10 ص", avgTime: 3.5, target: 3 },
  { hour: "11 ص", avgTime: 4.2, target: 3 },
  { hour: "12 م", avgTime: 5.1, target: 3 },
  { hour: "1 م", avgTime: 4.8, target: 3 },
  { hour: "2 م", avgTime: 3.9, target: 3 },
  { hour: "3 م", avgTime: 3.2, target: 3 },
  { hour: "4 م", avgTime: 2.9, target: 3 },
  { hour: "5 م", avgTime: 2.5, target: 3 },
];

export function ResponseTimeChart() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">متوسط وقت الاستجابة</CardTitle>
        <p className="text-sm text-muted-foreground">
          مقارنة وقت الاستجابة الفعلي مع الهدف المحدد (3 دقائق)
        </p>
      </CardHeader>
      <CardContent>
        <div className="h-[250px] w-full">
          <ResponsiveContainer className="notranslate" dir="ltr" width="100%" height="100%">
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
                domain={[0, 6]}
                tickFormatter={(value) => `${value} د`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  direction: "rtl",
                }}
                formatter={(value: number, name: string) => [
                  `${value} دقيقة`,
                  name === "avgTime" ? "الفعلي" : "الهدف",
                ]}
              />
              <Line
                type="monotone"
                dataKey="avgTime"
                name="الفعلي"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={{ fill: "hsl(var(--primary))", strokeWidth: 2 }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="target"
                name="الهدف"
                stroke="hsl(145, 65%, 42%)"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 flex items-center justify-center gap-6">
          <div className="flex items-center gap-2">
            <span className="h-0.5 w-6 bg-primary" />
            <span className="text-sm">وقت الاستجابة الفعلي</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-0.5 w-6 border-t-2 border-dashed border-positive" />
            <span className="text-sm">الهدف</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
