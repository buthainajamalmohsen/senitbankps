import { useState, useEffect } from "react";
import { AlertTriangle, TrendingUp, TrendingDown, Clock, RefreshCw, CheckCircle, Loader2, Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

interface Alert {
  id: string;
  type: "critical" | "warning" | "info";
  title: string;
  description: string;
  time: string;
  isRead: boolean;
}

const alertStyles = {
  critical: {
    border: "border-negative/30",
    bg: "bg-negative/5",
    icon: AlertTriangle,
    iconColor: "text-negative",
    badgeColor: "bg-negative/10 text-negative",
    label: "حرج",
  },
  warning: {
    border: "border-secondary/30",
    bg: "bg-secondary/5",
    icon: Clock,
    iconColor: "text-secondary-foreground",
    badgeColor: "bg-secondary/10 text-secondary-foreground",
    label: "تحذير",
  },
  info: {
    border: "border-positive/30",
    bg: "bg-positive/5",
    icon: TrendingUp,
    iconColor: "text-positive",
    badgeColor: "bg-positive/10 text-positive",
    label: "معلومة",
  },
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (mins < 1) return "الآن";
  if (mins < 60) return `منذ ${mins} دقيقة`;
  if (hours < 24) return `منذ ${hours} ساعة`;
  return `منذ ${days} يوم`;
}

export function SmartAlerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  const generateAlerts = async () => {
    setLoading(true);
    try {
      const generated: Alert[] = [];

      // جلب المحادثات آخر 24 ساعة
      const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { data: conversations } = await supabase
        .from("conversations" as any)
        .select("id, sentiment, status, response_time_minutes, created_at, customer_name, channel")
        .gte("created_at", since24h)
        .order("created_at", { ascending: false });

      const convs = (conversations || []) as any[];

      // ─── 1. حالات سلبية مفتوحة (حرجة) ───
      const negativeOpen = convs.filter(
        (c) => c.sentiment?.toLowerCase() === "negative" && c.status === "open"
      );
      if (negativeOpen.length > 0) {
        generated.push({
          id: "neg-open",
          type: "critical",
          title: `${negativeOpen.length} محادثة سلبية مفتوحة`,
          description: `هناك ${negativeOpen.length} محادثة بمشاعر سلبية لم يتم حلها بعد - تحتاج تدخلاً فورياً.`,
          time: timeAgo(negativeOpen[0].created_at),
          isRead: false,
        });
      }

      // ─── 2. نسبة المشاعر السلبية ───
      if (convs.length > 0) {
        const negCount = convs.filter((c) => c.sentiment?.toLowerCase() === "negative").length;
        const negPercent = Math.round((negCount / convs.length) * 100);
        if (negPercent >= 30) {
          generated.push({
            id: "neg-percent",
            type: "critical",
            title: "ارتفاع ملحوظ في المشاعر السلبية",
            description: `${negPercent}% من المحادثات اليوم تحمل مشاعر سلبية - أعلى من الحد المسموح (30%).`,
            time: "آخر 24 ساعة",
            isRead: false,
          });
        } else if (negPercent >= 20) {
          generated.push({
            id: "neg-percent-warn",
            type: "warning",
            title: "تزايد في نسبة الشكاوى",
            description: `${negPercent}% من المحادثات اليوم بمشاعر سلبية - يُنصح بالمراجعة.`,
            time: "آخر 24 ساعة",
            isRead: false,
          });
        }
      }

      // ─── 3. وقت الاستجابة المرتفع ───
      const withTime = convs.filter((c) => c.response_time_minutes > 0);
      if (withTime.length > 0) {
        const avgTime =
          withTime.reduce((acc: number, c: any) => acc + c.response_time_minutes, 0) /
          withTime.length;
        if (avgTime > 5) {
          generated.push({
            id: "response-time",
            type: "critical",
            title: "تجاوز وقت الاستجابة الحد المسموح",
            description: `متوسط وقت الرد اليوم ${avgTime.toFixed(1)} دقيقة - يتجاوز المعيار المحدد (5 دقائق).`,
            time: "آخر 24 ساعة",
            isRead: false,
          });
        } else if (avgTime > 3) {
          generated.push({
            id: "response-time-warn",
            type: "warning",
            title: "ارتفاع في متوسط وقت الاستجابة",
            description: `متوسط وقت الرد ${avgTime.toFixed(1)} دقيقة - أعلى من المعدل المستهدف (3 دقائق).`,
            time: "آخر 24 ساعة",
            isRead: false,
          });
        }
      }

      // ─── 4. معدل الإيجابيات ───
      if (convs.length > 0) {
        const posCount = convs.filter((c) => c.sentiment?.toLowerCase() === "positive").length;
        const posPercent = Math.round((posCount / convs.length) * 100);
        if (posPercent >= 60) {
          generated.push({
            id: "pos-high",
            type: "info",
            title: "تحسن ممتاز في رضا العملاء 🎉",
            description: `${posPercent}% من المحادثات اليوم إيجابية - أداء رائع من الفريق!`,
            time: "آخر 24 ساعة",
            isRead: true,
          });
        }
      }

      // ─── 5. كمية المحادثات الكلية ───
      const { count: totalCount } = await supabase
        .from("conversations" as any)
        .select("id", { count: "exact", head: true });

      if (typeof totalCount === "number" && totalCount > 0) {
        // مقارنة مع أمس
        const since48h = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
        const { data: yesterday } = await supabase
          .from("conversations" as any)
          .select("id")
          .gte("created_at", since48h)
          .lt("created_at", since24h);

        const todayCount = convs.length;
        const yesterdayCount = (yesterday || []).length;

        if (yesterdayCount > 0 && todayCount > yesterdayCount * 1.3) {
          generated.push({
            id: "volume-spike",
            type: "warning",
            title: "ارتفاع غير معتاد في عدد المحادثات",
            description: `حجم المحادثات اليوم (${todayCount}) أعلى بـ ${Math.round(((todayCount - yesterdayCount) / yesterdayCount) * 100)}% عن أمس (${yesterdayCount}).`,
            time: "آخر 24 ساعة",
            isRead: false,
          });
        }
      }

      // ─── 6. لا توجد بيانات ───
      if (generated.length === 0) {
        generated.push({
          id: "all-good",
          type: "info",
          title: "كل شيء على ما يرام ✅",
          description: "لا توجد تنبيهات حرجة حالياً. الفريق يؤدي بشكل ممتاز!",
          time: "الآن",
          isRead: true,
        });
      }

      setAlerts(generated);
    } catch (err) {
      console.error("SmartAlerts error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generateAlerts();

    // تحديث تلقائي كل 5 دقائق
    const interval = setInterval(generateAlerts, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkRead = (id: string) => {
    setReadIds((prev) => new Set([...prev, id]));
  };

  const handleMarkAllRead = () => {
    setReadIds(new Set(alerts.map((a) => a.id)));
  };

  const isRead = (alert: Alert) => alert.isRead || readIds.has(alert.id);
  const unreadCount = alerts.filter((a) => !isRead(a)).length;

  return (
    <div className="rounded-lg border border-border bg-card shadow-card">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border p-5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" />
            <div>
              <h3 className="text-lg font-bold">التنبيهات الذكية</h3>
              <p className="text-sm text-muted-foreground">مبنية على بيانات المحادثات الفعلية</p>
            </div>
          </div>
          {unreadCount > 0 && (
            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-negative px-2 text-xs font-bold text-negative-foreground">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" onClick={handleMarkAllRead} className="text-xs gap-1">
              <CheckCircle className="h-3 w-3" />
              تحديد الكل كمقروء
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={generateAlerts} disabled={loading} title="تحديث">
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>
        </div>
      </div>

      {/* Alerts List */}
      <div className="divide-y divide-border">
        {loading ? (
          <div className="flex items-center justify-center py-12 gap-3 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>جاري تحليل البيانات...</span>
          </div>
        ) : (
          alerts.map((alert) => {
            const style = alertStyles[alert.type];
            const Icon = style.icon;
            const read = isRead(alert);

            return (
              <div
                key={alert.id}
                className={cn(
                  "flex gap-4 p-4 transition-all hover:bg-accent/50 cursor-pointer",
                  !read && style.bg
                )}
                onClick={() => handleMarkRead(alert.id)}
              >
                {/* Icon */}
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border",
                    style.bg,
                    style.border
                  )}
                >
                  <Icon className={cn("h-5 w-5", style.iconColor)} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className={cn("font-bold text-sm", !read && "text-foreground")}>
                        {alert.title}
                      </h4>
                      <span className={cn("text-[10px] px-2 py-0.5 rounded-full font-bold", style.badgeColor)}>
                        {style.label}
                      </span>
                    </div>
                    {!read && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-primary mt-1" />
                    )}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{alert.description}</p>
                  <p className="mt-2 text-xs text-muted-foreground">{alert.time}</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      {!loading && alerts.length > 0 && (
        <div className="border-t border-border p-3 text-center">
          <p className="text-xs text-muted-foreground">
            يتم تحديث التنبيهات تلقائياً كل 5 دقائق بناءً على بيانات المحادثات
          </p>
        </div>
      )}
    </div>
  );
}
