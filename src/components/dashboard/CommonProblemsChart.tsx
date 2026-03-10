import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

const problemsData = [
  { name: "مشاكل التطبيق", count: 145, color: "hsl(0, 75%, 55%)" },
  { name: "تأخر التحويلات", count: 112, color: "hsl(25, 85%, 55%)" },
  { name: "استفسارات الرصيد", count: 98, color: "hsl(45, 85%, 55%)" },
  { name: "إعادة تعيين كلمة المرور", count: 87, color: "hsl(200, 65%, 50%)" },
  { name: "مشاكل البطاقة", count: 76, color: "hsl(280, 65%, 55%)" },
  { name: "رسوم غير متوقعة", count: 65, color: "hsl(145, 65%, 42%)" },
  { name: "تحديث البيانات", count: 54, color: "hsl(180, 55%, 45%)" },
];

export function CommonProblemsChart() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">أكثر المشاكل شيوعاً</CardTitle>
        <p className="text-sm text-muted-foreground">
          توزيع المشاكل الأكثر تكراراً خلال الشهر الحالي
        </p>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          <ResponsiveContainer className="notranslate" width="100%" height="100%">
            <BarChart
              data={problemsData}
              layout="vertical"
              margin={{ top: 5, right: 30, left: 80, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" horizontal={false} />
              <XAxis
                type="number"
                tick={{ fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                className="fill-muted-foreground"
              />
              <YAxis
                dataKey="name"
                type="category"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                className="fill-muted-foreground"
                width={75}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  direction: "rtl",
                }}
                formatter={(value: number) => [`${value} حالة`, "العدد"]}
              />
              <Bar
                dataKey="count"
                radius={[0, 4, 4, 0]}
                onClick={(data) => {
                  sessionStorage.setItem('pendingFilterType', 'category');
                  sessionStorage.setItem('pendingFilterValue', data.name);
                  window.dispatchEvent(new CustomEvent('navigate', { detail: { tab: 'conversations' } }));
                }}
                className="cursor-pointer"
              >
                {problemsData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
