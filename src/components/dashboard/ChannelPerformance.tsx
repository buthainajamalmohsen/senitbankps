import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const data = [
  {
    channel: "واتساب",
    messages: 142,
    satisfaction: 87,
    responseTime: 2.5,
  },
  {
    channel: "ماسنجر",
    messages: 98,
    satisfaction: 82,
    responseTime: 3.1,
  },
  {
    channel: "المحادثة",
    messages: 35,
    satisfaction: 91,
    responseTime: 1.8,
  },
];

export function ChannelPerformance() {
  return (
    <div className="rounded-lg border border-border bg-card p-5 shadow-card">
      <div className="mb-4">
        <h3 className="text-lg font-bold">أداء القنوات</h3>
        <p className="text-sm text-muted-foreground">
          مقارنة حجم الرسائل بين القنوات المختلفة
        </p>
      </div>

      <div className="h-[200px] w-full">
        <ResponsiveContainer className="notranslate" dir="ltr" width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 0, left: 20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 12 }} tickLine={false} axisLine={false} />
            <YAxis
              type="category"
              dataKey="channel"
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={60}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                direction: "rtl",
              }}
              formatter={(value: number) => [value, "رسالة"]}
            />
            <Bar
              dataKey="messages"
              fill="hsl(158, 64%, 35%)"
              radius={[0, 4, 4, 0]}
              barSize={24}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-4 border-t border-border pt-4">
        {data.map((item) => (
          <div key={item.channel} className="text-center">
            <p className="text-xs text-muted-foreground">{item.channel}</p>
            <p className="text-lg font-bold text-positive">{item.satisfaction}%</p>
            <p className="text-xs text-muted-foreground">رضا العملاء</p>
          </div>
        ))}
      </div>
    </div>
  );
}
