import { AlertTriangle, TrendingUp, TrendingDown, Clock, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface Alert {
  id: string;
  type: "critical" | "warning" | "info";
  title: string;
  description: string;
  time: string;
  isRead: boolean;
}

const alerts: Alert[] = [
  {
    id: "1",
    type: "critical",
    title: "ارتفاع المشاعر السلبية",
    description: "تم رصد زيادة بنسبة 15% في الشكاوى المتعلقة بالتحويلات المالية خلال الساعة الأخيرة",
    time: "منذ 5 دقائق",
    isRead: false,
  },
  {
    id: "2",
    type: "warning",
    title: "تأخر في وقت الاستجابة",
    description: "متوسط وقت الرد ارتفع إلى 4.2 دقيقة - أعلى من المعدل المستهدف (3 دقائق)",
    time: "منذ 15 دقيقة",
    isRead: false,
  },
  {
    id: "3",
    type: "info",
    title: "تحسن ملحوظ في رضا العملاء",
    description: "زيادة بنسبة 8% في التقييمات الإيجابية مقارنة بالأسبوع الماضي",
    time: "منذ ساعة",
    isRead: true,
  },
  {
    id: "4",
    type: "warning",
    title: "حالة تصعيد جديدة",
    description: "عميل يطلب التحدث مع المدير بخصوص مشكلة في الحساب",
    time: "منذ ساعتين",
    isRead: true,
  },
];

const alertStyles = {
  critical: {
    border: "border-negative/30",
    bg: "bg-negative/5",
    icon: AlertTriangle,
    iconColor: "text-negative",
  },
  warning: {
    border: "border-secondary/30",
    bg: "bg-secondary/5",
    icon: Clock,
    iconColor: "text-secondary-foreground",
  },
  info: {
    border: "border-positive/30",
    bg: "bg-positive/5",
    icon: TrendingUp,
    iconColor: "text-positive",
  },
};

export function SmartAlerts() {
  return (
    <div className="rounded-lg border border-border bg-card shadow-card">
      <div className="flex items-center justify-between border-b border-border p-5">
        <div>
          <h3 className="text-lg font-bold">التنبيهات الذكية</h3>
          <p className="text-sm text-muted-foreground">
            تنبيهات تلقائية للحالات الطارئة
          </p>
        </div>
        <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-negative px-2 text-xs font-bold text-negative-foreground">
          {alerts.filter((a) => !a.isRead).length}
        </span>
      </div>

      <div className="divide-y divide-border">
        {alerts.map((alert) => {
          const style = alertStyles[alert.type];
          const Icon = style.icon;

          return (
            <div
              key={alert.id}
              className={cn(
                "flex gap-4 p-4 transition-all hover:bg-accent/50",
                !alert.isRead && style.bg
              )}
            >
              <div
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                  style.bg,
                  style.border,
                  "border"
                )}
              >
                <Icon className={cn("h-5 w-5", style.iconColor)} />
              </div>
              <div className="flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h4 className={cn("font-bold", !alert.isRead && "text-foreground")}>
                    {alert.title}
                  </h4>
                  {!alert.isRead && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                  )}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{alert.description}</p>
                <p className="mt-2 text-xs text-muted-foreground">{alert.time}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
