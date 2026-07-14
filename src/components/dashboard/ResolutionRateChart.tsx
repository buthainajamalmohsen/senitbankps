import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { CheckCircle, Clock, XCircle } from "lucide-react";
import { fetchConversations } from "@/lib/dashboardData";
import { ChartEmptyState } from "./ChartEmptyState";
import { useTranslation } from "react-i18next";

interface Slice {
  name: string;
  value: number; // نسبة مئوية حقيقية
  count: number;
  color: string;
  icon: typeof CheckCircle;
  filter: string; // قيمة فلتر صفحة المحادثات
}

export function ResolutionRateChart() {
  const { t } = useTranslation();
  const [resolutionData, setResolutionData] = useState<Slice[]>([]);

  useEffect(() => {
    fetchConversations()
      .then(convs => {
        const total = convs.length;
        if (total === 0) {
          setResolutionData([]);
          return;
        }
        const resolved = convs.filter(c => c.status === "resolved").length;
        const open = convs.filter(c => c.status === "open").length;
        const other = total - resolved - open; // مغلقة أو حالات أخرى

        const pct = (n: number) => Math.round((n / total) * 100);
        setResolutionData(
          [
            { name: t("charts.resolved"), value: pct(resolved), count: resolved, color: "hsl(145, 65%, 42%)", icon: CheckCircle, filter: "resolved" },
            { name: t("charts.processing"), value: pct(open), count: open, color: "hsl(45, 85%, 55%)", icon: Clock, filter: "active" },
            { name: t("charts.closedNoResolution"), value: pct(other), count: other, color: "hsl(0, 75%, 55%)", icon: XCircle, filter: "all" },
          ].filter(s => s.count > 0)
        );
      })
      .catch(err => console.error("ResolutionRateChart load error:", err));
  }, [t]);

  const navigateWithFilter = (filter: string) => {
    sessionStorage.setItem("pendingFilterType", "status");
    sessionStorage.setItem("pendingFilterValue", filter);
    window.dispatchEvent(new CustomEvent("navigate", { detail: { tab: "conversations" } }));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{t("charts.resolutionTitle")}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {t("charts.resolutionSubtitle")}
        </p>
      </CardHeader>
      <CardContent>
        {resolutionData.length === 0 ? (
          <div className="h-[180px]">
            <ChartEmptyState message={t("charts.emptyNoConvs")} />
          </div>
        ) : (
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
                  onClick={(data) => navigateWithFilter((data as any).filter)}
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
                  formatter={(value: number, _name, entry: any) =>
                    [t("charts.resolutionTooltip", { value, count: entry?.payload?.count ?? 0 }), ""]}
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
                  onClick={() => navigateWithFilter(item.filter)}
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
        )}
      </CardContent>
    </Card>
  );
}
