import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchRecentMessages, hourLabel } from "@/lib/dashboardData";
import { ChartEmptyState } from "./ChartEmptyState";
import { useTranslation } from "react-i18next";

// التلوين نسبةً إلى ساعة الذروة الفعلية
const getColorClass = (value: number, max: number) => {
  const ratio = max > 0 ? value / max : 0;
  if (ratio >= 0.8) return "bg-negative";
  if (ratio >= 0.6) return "bg-warning";
  if (ratio >= 0.4) return "bg-secondary";
  return "bg-positive/50";
};

export function PeakHoursChart() {
  const { t } = useTranslation();
  const [hoursData, setHoursData] = useState<{ hour: string; value: number }[]>([]);

  useEffect(() => {
    fetchRecentMessages()
      .then(messages => {
        // رسائل العملاء آخر 30 يوماً موزعة على ساعات اليوم (6 ص → 9 م)
        const counts = new Array(24).fill(0);
        for (const m of messages) {
          if (m.sender_type !== "customer") continue;
          counts[new Date(m.sent_at).getHours()]++;
        }
        const hours: { hour: string; value: number }[] = [];
        for (let h = 6; h <= 21; h++) {
          hours.push({ hour: hourLabel(h), value: counts[h] });
        }
        setHoursData(hours);
      })
      .catch(err => console.error("PeakHoursChart load error:", err));
  }, []);

  const maxValue = Math.max(1, ...hoursData.map((d) => d.value));
  const hasData = hoursData.some(d => d.value > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{t("charts.peakHoursTitle")}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {t("charts.peakHoursSubtitle")}
        </p>
      </CardHeader>
      <CardContent>
        {!hasData ? (
          <div className="h-[200px]">
            <ChartEmptyState message={t("charts.emptyPeakHours")} />
          </div>
        ) : (
        <div className="flex items-end justify-between gap-1 h-[200px]">
          {hoursData.map((item, index) => (
            <div key={index} className="flex flex-col items-center flex-1">
              <div
                className={`w-full rounded-t-sm transition-all ${getColorClass(item.value, maxValue)}`}
                style={{ height: `${(item.value / maxValue) * 160}px` }}
                title={t("charts.messagesTooltip", { hour: item.hour, count: item.value })}
              />
              <span className="mt-2 text-[10px] text-muted-foreground rotate-[-45deg] origin-top-left">
                {item.hour}
              </span>
            </div>
          ))}
        </div>
        )}
        <div className="mt-8 flex items-center justify-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-positive/50" />
            <span>{t("charts.loadLow")}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-secondary" />
            <span>{t("charts.loadMedium")}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-warning" />
            <span>{t("charts.loadHigh")}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-negative" />
            <span>{t("charts.loadPeak")}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
