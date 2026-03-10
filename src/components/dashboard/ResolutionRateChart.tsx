import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { CheckCircle, Clock, XCircle, RotateCcw } from "lucide-react";

const resolutionData = [
  { name: "تم الحل من أول تواصل", value: 68, color: "hsl(145, 65%, 42%)", icon: CheckCircle },
  { name: "تم الحل بعد متابعة", value: 18, color: "hsl(200, 65%, 50%)", icon: RotateCcw },
  { name: "قيد المعالجة", value: 10, color: "hsl(45, 85%, 55%)", icon: Clock },
  { name: "لم يتم الحل", value: 4, color: "hsl(0, 75%, 55%)", icon: XCircle },
];

export function ResolutionRateChart() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">معدل حل المشاكل</CardTitle>
        <p className="text-sm text-muted-foreground">
          توزيع حالات حل المشاكل
        </p>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-6">
          <div className="h-[180px] w-[180px]">
            <ResponsiveContainer className="notranslate" width="100%" height="100%">
              <PieChart>
                <Pie
                  data={resolutionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                  onClick={(data) => {
                    let st = 'all';
                    if (data.name.includes("تم الحل")) st = 'resolved';
                    else if (data.name.includes("قيد المعالجة")) st = 'pending';
                    else if (data.name.includes("لم يتم الحل")) st = 'active';

                    sessionStorage.setItem('pendingFilterType', 'status');
                    sessionStorage.setItem('pendingFilterValue', st);
                    window.dispatchEvent(new CustomEvent('navigate', { detail: { tab: 'conversations' } }));
                  }}
                  className="cursor-pointer hover:opacity-80 transition-opacity"
                >
                  {resolutionData.map((entry, index) => (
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
          <div className="flex-1 space-y-3">
            {resolutionData.map((item, index) => {
              const Icon = item.icon;
              return (
                <div
                  key={index}
                  className="flex items-center justify-between cursor-pointer hover:bg-muted/50 p-1.5 rounded-lg transition-colors"
                  onClick={() => {
                    let st = 'all';
                    if (item.name.includes("تم الحل")) st = 'resolved';
                    else if (item.name.includes("قيد المعالجة")) st = 'pending';
                    else if (item.name.includes("لم يتم الحل")) st = 'active';

                    sessionStorage.setItem('pendingFilterType', 'status');
                    sessionStorage.setItem('pendingFilterValue', st);
                    window.dispatchEvent(new CustomEvent('navigate', { detail: { tab: 'conversations' } }));
                  }}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4" style={{ color: item.color }} />
                    <span className="text-sm">{item.name}</span>
                  </div>
                  <span className="font-semibold">{item.value}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
