import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const hoursData = [
  { hour: "6 ص", value: 12 },
  { hour: "7 ص", value: 18 },
  { hour: "8 ص", value: 35 },
  { hour: "9 ص", value: 65 },
  { hour: "10 ص", value: 88 },
  { hour: "11 ص", value: 95 },
  { hour: "12 م", value: 72 },
  { hour: "1 م", value: 58 },
  { hour: "2 م", value: 78 },
  { hour: "3 م", value: 85 },
  { hour: "4 م", value: 68 },
  { hour: "5 م", value: 45 },
  { hour: "6 م", value: 32 },
  { hour: "7 م", value: 25 },
  { hour: "8 م", value: 18 },
  { hour: "9 م", value: 12 },
];

const getColorClass = (value: number) => {
  if (value >= 80) return "bg-negative";
  if (value >= 60) return "bg-warning";
  if (value >= 40) return "bg-secondary";
  return "bg-positive/50";
};

export function PeakHoursChart() {
  const maxValue = Math.max(...hoursData.map((d) => d.value));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">ساعات الذروة</CardTitle>
        <p className="text-sm text-muted-foreground">
          توزيع حجم المحادثات خلال ساعات اليوم
        </p>
      </CardHeader>
      <CardContent>
        <div className="flex items-end justify-between gap-1 h-[200px]">
          {hoursData.map((item, index) => (
            <div key={index} className="flex flex-col items-center flex-1">
              <div
                className={`w-full rounded-t-sm transition-all ${getColorClass(item.value)}`}
                style={{ height: `${(item.value / maxValue) * 160}px` }}
                title={`${item.hour}: ${item.value} محادثة`}
              />
              <span className="mt-2 text-[10px] text-muted-foreground rotate-[-45deg] origin-top-left">
                {item.hour}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-8 flex items-center justify-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-positive/50" />
            <span>منخفض</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-secondary" />
            <span>متوسط</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-warning" />
            <span>مرتفع</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-negative" />
            <span>ذروة</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
