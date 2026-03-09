import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

const data = [
  { name: "إيجابي", value: 68, color: "hsl(145, 65%, 42%)" },
  { name: "محايد", value: 22, color: "hsl(45, 85%, 55%)" },
  { name: "سلبي", value: 10, color: "hsl(0, 75%, 55%)" },
];

export function SentimentPieChart() {
  return (
    <div className="rounded-lg border border-border bg-card p-5 shadow-card">
      <div className="mb-4">
        <h3 className="text-lg font-bold">توزيع المشاعر</h3>
        <p className="text-sm text-muted-foreground">النسب المئوية لكل فئة</p>
      </div>

      <div className="h-[200px] w-full">
        <ResponsiveContainer className="notranslate" dir="ltr" width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={80}
              paddingAngle={4}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                direction: "rtl",
              }}
              formatter={(value: number) => [`${value}%`, ""]}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 space-y-2">
        {data.map((item) => (
          <div key={item.name} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-sm font-medium">{item.name}</span>
            </div>
            <span className="text-sm font-bold">{item.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
