import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Trophy, Medal, Award } from "lucide-react";
import { cn } from "@/lib/utils";

const employeeData = [
  { name: "سارة خليل", score: 94, messages: 156, responseTime: 1.8 },
  { name: "أحمد ياسين", score: 89, messages: 142, responseTime: 2.1 },
  { name: "ليلى حسن", score: 86, messages: 128, responseTime: 2.3 },
  { name: "محمد عمر", score: 82, messages: 118, responseTime: 2.5 },
  { name: "نور الدين", score: 78, messages: 98, responseTime: 2.8 },
];

const getRankIcon = (index: number) => {
  switch (index) {
    case 0:
      return <Trophy className="h-5 w-5 text-secondary" />;
    case 1:
      return <Medal className="h-5 w-5 text-muted-foreground" />;
    case 2:
      return <Award className="h-5 w-5 text-[hsl(25,70%,50%)]" />;
    default:
      return (
        <span className="flex h-5 w-5 items-center justify-center text-sm font-bold text-muted-foreground">
          {index + 1}
        </span>
      );
  }
};

export function EmployeePerformance() {
  return (
    <div className="rounded-lg border border-border bg-card shadow-card">
      <div className="border-b border-border p-5">
        <h3 className="text-lg font-bold">أداء الموظفين</h3>
        <p className="text-sm text-muted-foreground">
          ترتيب الموظفين حسب جودة الخدمة
        </p>
      </div>

      {/* Chart */}
      <div className="p-5">
        <div className="h-[200px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={employeeData} layout="vertical" margin={{ left: 60 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} />
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  direction: "rtl",
                }}
                formatter={(value: number) => [`${value}%`, "التقييم"]}
              />
              <Bar
                dataKey="score"
                radius={[0, 4, 4, 0]}
                barSize={20}
                fill="hsl(158, 64%, 35%)"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Leaderboard */}
      <div className="border-t border-border p-5">
        <h4 className="mb-4 font-bold">لوحة المتصدرين</h4>
        <div className="space-y-3">
          {employeeData.map((employee, index) => (
            <div
              key={employee.name}
              className={cn(
                "flex items-center justify-between rounded-lg border p-3 transition-all",
                index === 0
                  ? "border-secondary/30 bg-secondary/5"
                  : "border-border bg-background hover:bg-accent"
              )}
            >
              <div className="flex items-center gap-3">
                {getRankIcon(index)}
                <div>
                  <p className="font-medium">{employee.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {employee.messages} رسالة • {employee.responseTime} دقيقة متوسط الرد
                  </p>
                </div>
              </div>
              <div className="text-left">
                <p className="text-lg font-bold text-positive">{employee.score}%</p>
                <p className="text-xs text-muted-foreground">التقييم</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
