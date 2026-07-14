import { useState, useEffect } from "react";
import { AlertTriangle, TrendingUp, Clock, RefreshCw, CheckCircle, Loader2, Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";

// نخزّن مفاتيح الترجمة (وليس النص) حتى تتبدّل اللغة فوراً دون إعادة توليد
interface TransRef {
  key: string;
  params?: Record<string, any>;
}

interface Alert {
  id: string;
  type: "critical" | "warning" | "info";
  title: TransRef;
  description: TransRef;
  time: TransRef;
  isRead: boolean;
}

const alertStyles = {
  critical: {
    border: "border-negative/30",
    bg: "bg-negative/5",
    icon: AlertTriangle,
    iconColor: "text-negative",
    badgeColor: "bg-negative/10 text-negative",
    labelKey: "smartAlerts.labelCritical",
  },
  warning: {
    border: "border-secondary/30",
    bg: "bg-secondary/5",
    icon: Clock,
    iconColor: "text-secondary-foreground",
    badgeColor: "bg-secondary/10 text-secondary-foreground",
    labelKey: "smartAlerts.labelWarning",
  },
  info: {
    border: "border-positive/30",
    bg: "bg-positive/5",
    icon: TrendingUp,
    iconColor: "text-positive",
    badgeColor: "bg-positive/10 text-positive",
    labelKey: "smartAlerts.labelInfo",
  },
};

function timeAgo(dateStr: string): TransRef {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (mins < 1) return { key: "smartAlerts.timeNow" };
  if (mins < 60) return { key: "smartAlerts.timeMinutesAgo", params: { count: mins } };
  if (hours < 24) return { key: "smartAlerts.timeHoursAgo", params: { count: hours } };
  return { key: "smartAlerts.timeDaysAgo", params: { count: days } };
}

export function SmartAlerts() {
  const { t } = useTranslation();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());

  const generateAlerts = async () => {
    setLoading(true);
    try {
      const generated: Alert[] = [];
      const last24h: TransRef = { key: "smartAlerts.last24h" };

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
          title: { key: "smartAlerts.negOpenTitle", params: { count: negativeOpen.length } },
          description: { key: "smartAlerts.negOpenDesc", params: { count: negativeOpen.length } },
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
            title: { key: "smartAlerts.negSpikeTitle" },
            description: { key: "smartAlerts.negSpikeDesc", params: { percent: negPercent } },
            time: last24h,
            isRead: false,
          });
        } else if (negPercent >= 20) {
          generated.push({
            id: "neg-percent-warn",
            type: "warning",
            title: { key: "smartAlerts.complaintRiseTitle" },
            description: { key: "smartAlerts.complaintRiseDesc", params: { percent: negPercent } },
            time: last24h,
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
            title: { key: "smartAlerts.responseExceededTitle" },
            description: { key: "smartAlerts.responseExceededDesc", params: { time: avgTime.toFixed(1) } },
            time: last24h,
            isRead: false,
          });
        } else if (avgTime > 3) {
          generated.push({
            id: "response-time-warn",
            type: "warning",
            title: { key: "smartAlerts.responseRiseTitle" },
            description: { key: "smartAlerts.responseRiseDesc", params: { time: avgTime.toFixed(1) } },
            time: last24h,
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
            title: { key: "smartAlerts.satisfactionTitle" },
            description: { key: "smartAlerts.satisfactionDesc", params: { percent: posPercent } },
            time: last24h,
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
            title: { key: "smartAlerts.volumeSpikeTitle" },
            description: {
              key: "smartAlerts.volumeSpikeDesc",
              params: {
                today: todayCount,
                yesterday: yesterdayCount,
                percent: Math.round(((todayCount - yesterdayCount) / yesterdayCount) * 100),
              },
            },
            time: last24h,
            isRead: false,
          });
        }
      }

      // ─── 6. لا توجد بيانات ───
      if (generated.length === 0) {
        generated.push({
          id: "all-good",
          type: "info",
          title: { key: "smartAlerts.allGoodTitle" },
          description: { key: "smartAlerts.allGoodDesc" },
          time: { key: "smartAlerts.timeNow" },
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
              <h3 className="text-lg font-bold">{t("smartAlerts.title")}</h3>
              <p className="text-sm text-muted-foreground">{t("smartAlerts.subtitle")}</p>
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
              {t("smartAlerts.markAllRead")}
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={generateAlerts} disabled={loading} title={t("smartAlerts.refresh")}>
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>
        </div>
      </div>

      {/* Alerts List */}
      <div className="divide-y divide-border">
        {loading ? (
          <div className="flex items-center justify-center py-12 gap-3 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>{t("smartAlerts.analyzing")}</span>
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
                        {t(alert.title.key, alert.title.params)}
                      </h4>
                      <span className={cn("text-[10px] px-2 py-0.5 rounded-full font-bold", style.badgeColor)}>
                        {t(style.labelKey)}
                      </span>
                    </div>
                    {!read && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-primary mt-1" />
                    )}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{t(alert.description.key, alert.description.params)}</p>
                  <p className="mt-2 text-xs text-muted-foreground">{t(alert.time.key, alert.time.params)}</p>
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
            {t("smartAlerts.autoRefresh")}
          </p>
        </div>
      )}
    </div>
  );
}
